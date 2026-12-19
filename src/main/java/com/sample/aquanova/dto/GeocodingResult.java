package com.sample.aquanova.dto;

public record GeocodingResult(
        String displayName,
        double latitude,
        double longitude,
        String type) {}
