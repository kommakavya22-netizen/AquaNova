package com.sample.aquanova.services;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.sample.aquanova.dto.GeocodingResult;
import com.sample.aquanova.dto.ReverseGeocodingResult;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Service
public class GeocodingService {

    private static final Logger logger =
            LoggerFactory.getLogger(GeocodingService.class);
    private static final long REQUEST_INTERVAL_NANOS =
            Duration.ofSeconds(1).toNanos();
    private static final Duration CACHE_DURATION =
            Duration.ofHours(24);
    private static final int CACHE_CAPACITY = 256;

    private final JsonMapper jsonMapper;
    private final HttpClient httpClient;
    private final String baseUrl;
    private final String userAgent;
    private final Map<String, CachedResponse> cache =
            new LinkedHashMap<>(CACHE_CAPACITY, 0.75f, true) {
                @Override
                protected boolean removeEldestEntry(
                        Map.Entry<String, CachedResponse> eldest) {
                    return size() > CACHE_CAPACITY;
                }
            };
    private long lastRequestNanos;

    @Autowired
    public GeocodingService(
            @Value("${aquanova.geocoding.base-url:https://nominatim.openstreetmap.org}")
            String baseUrl,
            @Value("${aquanova.geocoding.user-agent:AquaNova/1.0}")
            String userAgent) {

        this(JsonMapper.builder().build(), HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build(), baseUrl, userAgent);
    }

    GeocodingService(
            JsonMapper jsonMapper,
            HttpClient httpClient,
            String baseUrl,
            String userAgent) {

        this.jsonMapper = jsonMapper;
        this.httpClient = httpClient;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.userAgent = userAgent;
    }

    public List<GeocodingResult> search(String query) {
        String normalized = query.trim()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
        String encodedQuery = URLEncoder.encode(
                query.trim(), StandardCharsets.UTF_8);
        URI uri = URI.create(baseUrl + "/search?format=jsonv2"
                + "&addressdetails=1&countrycodes=in&limit=5"
                + "&accept-language=en&q=" + encodedQuery);
        JsonNode response = fetchJson("search:" + normalized, uri);
        if (!response.isArray()) {
            throw unavailable("Address search returned an invalid response.");
        }

        List<GeocodingResult> results = new ArrayList<>();
        for (JsonNode item : response) {
            String displayName = item.path("display_name").asText("");
            Double latitude = coordinate(item.path("lat"));
            Double longitude = coordinate(item.path("lon"));
            if (displayName.isBlank() || latitude == null
                    || longitude == null) {
                continue;
            }
            if (latitude >= -90 && latitude <= 90
                    && longitude >= -180 && longitude <= 180) {
                results.add(new GeocodingResult(
                        displayName,
                        latitude,
                        longitude,
                        item.path("type").asText("")));
            }
        }
        return List.copyOf(results);
    }

    public ReverseGeocodingResult reverse(
            double latitude, double longitude) {

        String key = String.format(
                Locale.ROOT, "reverse:%.5f:%.5f", latitude, longitude);
        String query = "lat=" + latitude + "&lon=" + longitude
                + "&zoom=18&format=jsonv2&addressdetails=1";
        JsonNode response = fetchJson(
                key, URI.create(baseUrl + "/reverse?" + query));
        String displayName = response.path("display_name").asText("");
        if (displayName.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No address could be resolved for these coordinates.");
        }
        return new ReverseGeocodingResult(
                displayName, latitude, longitude);
    }

    private synchronized JsonNode fetchJson(String key, URI uri) {
        CachedResponse cached = cache.get(key);
        if (cached != null && cached.expiresAt().isAfter(Instant.now())) {
            return cached.body();
        }
        if (cached != null) {
            cache.remove(key);
        }

        try {
            long elapsed = System.nanoTime() - lastRequestNanos;
            long remaining = REQUEST_INTERVAL_NANOS - elapsed;
            if (lastRequestNanos != 0 && remaining > 0) {
                TimeUnit.NANOSECONDS.sleep(remaining);
            }
            lastRequestNanos = System.nanoTime();

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(12))
                    .header("Accept", "application/json")
                    .header("User-Agent", userAgent)
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(
                    request,
                    HttpResponse.BodyHandlers.ofString(
                            StandardCharsets.UTF_8));
            if (response.statusCode() < 200
                    || response.statusCode() >= 300) {
                logger.warn(
                        "Nominatim returned HTTP status {}",
                        response.statusCode());
                throw unavailable(
                        "Address search is temporarily unavailable.");
            }
            JsonNode body = jsonMapper.readTree(response.body());
            cache.put(key, new CachedResponse(
                    body, Instant.now().plus(CACHE_DURATION)));
            return body;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw unavailable(
                    "Address search was interrupted. Please try again.");
        } catch (IOException exception) {
            logger.warn(
                    "Nominatim request failed: {}",
                    exception.getClass().getSimpleName());
            throw unavailable(
                    "Address search is temporarily unavailable.");
        } catch (JacksonException exception) {
            logger.warn("Nominatim returned an invalid JSON response.");
            throw unavailable(
                    "Address search returned an invalid response.");
        }
    }

    private Double coordinate(JsonNode value) {
        if (!value.isValueNode()) {
            return null;
        }
        try {
            double coordinate = Double.parseDouble(value.asText());
            return Double.isFinite(coordinate) ? coordinate : null;
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private ResponseStatusException unavailable(String message) {
        return new ResponseStatusException(
                HttpStatus.BAD_GATEWAY, message);
    }

    private record CachedResponse(JsonNode body, Instant expiresAt) {}
}
