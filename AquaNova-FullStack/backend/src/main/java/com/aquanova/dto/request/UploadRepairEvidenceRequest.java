package com.aquanova.dto.request;

import com.aquanova.enums.EvidenceType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UploadRepairEvidenceRequest {
    @NotNull(message = "Evidence type (BEFORE_REPAIR or AFTER_REPAIR) is required")
    private EvidenceType evidenceType;

    @NotBlank(message = "Image URL is required")
    private String imageUrl;

    private String description;
}
