package com.sample.aquanova.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

public record TechnicianEmploymentUpdateRequest(
        @Size(max = 150) String department,
        @Size(max = 80) String employeeId,
        @Size(max = 120) String designation,
        @PastOrPresent LocalDate joiningDate,
        @DecimalMin("0.0") @DecimalMax("80.0") Double experienceYears,
        @Size(max = 5000) String skills,
        @Size(max = 250) String serviceArea,
        @DecimalMin("-90.0") @DecimalMax("90.0")
                Double serviceAreaLatitude,
        @DecimalMin("-180.0") @DecimalMax("180.0")
                Double serviceAreaLongitude) {
}
