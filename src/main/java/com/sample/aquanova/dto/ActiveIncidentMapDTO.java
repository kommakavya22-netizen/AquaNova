package com.sample.aquanova.dto;

import java.time.LocalDateTime;

public record ActiveIncidentMapDTO(
        Long id,
        String title,
        String category,
        String description,
        String address,
        String landmark,
        Double latitude,
        Double longitude,
        String priorityLevel,
        Integer priorityScore,
        String priorityReason,
        String inferredSeverity,
        Integer categoryScore,
        Integer descriptionSeverityScore,
        String locationSensitivity,
        Integer locationSensitivityScore,
        Boolean locationSensitivityEstimated,
        Integer timeElapsedScore,
        Integer confirmedDuplicateScore,
        Integer confirmedDuplicateCount,
        String status,
        LocalDateTime reportedAt,
        String technicianName) {}
