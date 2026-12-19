package com.sample.aquanova.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ProfileResponse(
        Long userId,
        String name,
        String email,
        String role,
        String phoneNumber,
        String alternatePhoneNumber,
        String address,
        String department,
        String employeeId,
        String designation,
        LocalDate joiningDate,
        Double experienceYears,
        String skills,
        String serviceArea,
        Double serviceAreaLatitude,
        Double serviceAreaLongitude,
        String availabilityStatus,
        Integer maxActiveAssignments,
        boolean locationConsent,
        Double currentLatitude,
        Double currentLongitude,
        Double gpsAccuracyMeters,
        LocalDateTime locationUpdatedAt) {
}
