package com.aquanova.dto.request;

import com.aquanova.enums.PriorityLevel;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdatePriorityRequest {
    @NotNull(message = "Final priority level is required")
    private PriorityLevel priority;

    private String reason;
}
