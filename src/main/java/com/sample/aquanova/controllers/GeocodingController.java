package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sample.aquanova.dto.GeocodingResult;
import com.sample.aquanova.dto.ReverseGeocodingResult;
import com.sample.aquanova.services.GeocodingService;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/geocoding")
@Validated
public class GeocodingController {

    private final GeocodingService geocodingService;

    public GeocodingController(GeocodingService geocodingService) {
        this.geocodingService = geocodingService;
    }

    @GetMapping("/search")
    public List<GeocodingResult> search(
            @RequestParam("q")
            @NotBlank
            @Size(min = 3, max = 200) String query) {

        return geocodingService.search(query);
    }

    @GetMapping("/reverse")
    public ReverseGeocodingResult reverse(
            @RequestParam double latitude,
            @RequestParam double longitude) {

        if (!Double.isFinite(latitude) || latitude < -90 || latitude > 90
                || !Double.isFinite(longitude)
                || longitude < -180 || longitude > 180) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Latitude and longitude are outside valid ranges.");
        }

        return geocodingService.reverse(latitude, longitude);
    }
}
