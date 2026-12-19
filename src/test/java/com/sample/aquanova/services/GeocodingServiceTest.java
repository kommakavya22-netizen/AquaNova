package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.sun.net.httpserver.HttpServer;

import tools.jackson.databind.json.JsonMapper;

class GeocodingServiceTest {

    private HttpServer server;
    private final AtomicInteger requestCount = new AtomicInteger();
    private String lastSearchQuery;
    private String lastUserAgent;
    private GeocodingService geocodingService;

    @BeforeEach
    void startStubProvider() throws IOException {
        server = HttpServer.create(new InetSocketAddress(
                "127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            requestCount.incrementAndGet();
            lastUserAgent = exchange.getRequestHeaders()
                    .getFirst("User-Agent");
            String path = exchange.getRequestURI().getPath();
            String response;
            if ("/search".equals(path)) {
                lastSearchQuery = exchange.getRequestURI().getRawQuery();
                response = "["
                        + "{\"display_name\":\"Kanuru, Vijayawada\","
                        + "\"lat\":\"16.51\",\"lon\":\"80.68\","
                        + "\"type\":\"suburb\"},"
                        + "{\"display_name\":\"Invalid result\","
                        + "\"lat\":\"999\",\"lon\":\"80.0\"}]";
            } else {
                response = "{\"display_name\":\"Kanuru, Vijayawada\"}";
            }
            byte[] body = response.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set(
                    "Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            try (var output = exchange.getResponseBody()) {
                output.write(body);
            }
        });
        server.start();

        geocodingService = new GeocodingService(
                JsonMapper.builder().build(),
                HttpClient.newBuilder()
                        .connectTimeout(Duration.ofSeconds(2))
                        .build(),
                "http://127.0.0.1:" + server.getAddress().getPort(),
                "AquaNova/Test");
    }

    @AfterEach
    void stopStubProvider() {
        server.stop(0);
    }

    @Test
    void searchesIndiaFiltersInvalidCoordinatesAndCachesQueries() {
        var firstResults =
                geocodingService.search("Kanuru, Vijayawada");
        var cachedResults =
                geocodingService.search(" kanuru,   vijayawada ");

        assertEquals(1, firstResults.size());
        assertEquals("Kanuru, Vijayawada",
                firstResults.get(0).displayName());
        assertEquals(16.51, firstResults.get(0).latitude());
        assertEquals(80.68, firstResults.get(0).longitude());
        assertEquals(firstResults, cachedResults);
        assertEquals(1, requestCount.get());
        assertTrue(lastSearchQuery.contains("countrycodes=in"));
        assertTrue(lastSearchQuery.contains("Kanuru%2C+Vijayawada"));
        assertEquals("AquaNova/Test", lastUserAgent);
    }

    @Test
    void reverseGeocodesTheSuppliedCoordinates() {
        var result = geocodingService.reverse(16.51, 80.68);

        assertEquals("Kanuru, Vijayawada", result.displayName());
        assertEquals(16.51, result.latitude());
        assertEquals(80.68, result.longitude());
        assertEquals(1, requestCount.get());
    }
}
