package com.sample.aquanova.dto;

import java.time.LocalDateTime;

public record TechnicianWorkloadResponse(
        Long technicianId,
        String name,
        String email,
        String availabilityStatus,
        Integer maximumActiveAssignments,
        long activeAssignments,
        long totalAssignments,
        long verifiedRepairs,
        long failedVerifications,
        Double averageRepairMinutes,
        Double consentedLatitude,
        Double consentedLongitude,
        Double gpsAccuracyMeters,
        LocalDateTime locationUpdatedAt) {
}
