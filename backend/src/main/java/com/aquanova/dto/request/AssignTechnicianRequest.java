package com.aquanova.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AssignTechnicianRequest {
    @NotBlank(message = "Technician ID is required")
    private String technicianId;

    @NotBlank(message = "Target completion date is required")
    private String targetCompletionDate;

    private String note;
}
