package com.aquanova.dto.request;

import com.aquanova.enums.AffectedFacility;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.ReportedSeverity;
import jakarta.validation.constraints.*;
import lombok.Data;

@Data
public class CreateWaterIssueRequest {

    @NotNull(message = "Issue category is required")
    private IssueCategory category;

    @NotBlank(message = "Issue description is required")
    @Size(min = 12, max = 3000, message = "Description must be between 12 and 3000 characters")
    private String description;

    @NotBlank(message = "Municipal area is required")
    @Size(max = 120)
    private String area;

    @NotBlank(message = "Street address or landmark is required")
    @Size(max = 255)
    private String address;

    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90.0", message = "Latitude must be >= -90")
    @DecimalMax(value = "90.0", message = "Latitude must be <= 90")
    private Double latitude;

    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180.0", message = "Longitude must be >= -180")
    @DecimalMax(value = "180.0", message = "Longitude must be <= 180")
    private Double longitude;

    private AffectedFacility affectedFacility = AffectedFacility.NONE;

    private ReportedSeverity reportedSeverity = ReportedSeverity.MODERATE;

    @NotBlank(message = "Observed date is required")
    private String observedDate;

    @NotBlank(message = "Observed time is required")
    private String observedTime;

    private String photoUrl;
}
