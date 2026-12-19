package com.aquanova.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ReopenReportRequest {
    @NotBlank(message = "Reason for reopening is required")
    @Size(min = 8, message = "Reopen reason must be at least 8 characters")
    private String reason;
}
