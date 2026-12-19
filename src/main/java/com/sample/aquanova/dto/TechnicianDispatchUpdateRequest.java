package com.sample.aquanova.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record TechnicianDispatchUpdateRequest(
        @NotBlank String availabilityStatus,
        @Min(1) Integer maxActiveAssignments,
        @NotNull Boolean locationConsent,
        @DecimalMin("-90.0") @DecimalMax("90.0") Double currentLatitude,
        @DecimalMin("-180.0") @DecimalMax("180.0") Double currentLongitude,
        @DecimalMin("0.0") Double gpsAccuracyMeters) {
}
