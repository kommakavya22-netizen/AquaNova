package com.aquanova.dto.request;

import com.aquanova.enums.TechnicianAvailability;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateTechnicianRequest {
    @NotBlank(message = "Technician full name is required")
    @Size(min = 2, max = 150)
    private String name;

    @NotBlank(message = "Email address is required")
    @Email(message = "Valid email address is required")
    private String email;

    @NotBlank(message = "Phone number is required")
    @Size(min = 7, max = 40)
    private String phone;

    @NotBlank(message = "Password is required")
    @Size(min = 6, max = 100, message = "Password must be at least 6 characters")
    private String password;

    @NotBlank(message = "Assigned area is required")
    private String assignedArea;

    @NotBlank(message = "Specialization is required")
    private String specialization;

    @NotNull(message = "Availability status is required")
    private TechnicianAvailability availabilityStatus;
}
