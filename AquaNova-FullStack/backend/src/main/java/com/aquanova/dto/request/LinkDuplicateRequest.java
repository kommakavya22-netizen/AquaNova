package com.aquanova.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LinkDuplicateRequest {
    @NotBlank(message = "Canonical report ID is required")
    private String canonicalReportId;
}
