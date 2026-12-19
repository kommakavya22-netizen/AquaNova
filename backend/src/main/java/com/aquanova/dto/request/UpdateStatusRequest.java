package com.aquanova.dto.request;

import com.aquanova.enums.IssueStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateStatusRequest {
    @NotNull(message = "Status is required")
    private IssueStatus status;

    private String coordinatorNotes;
}
