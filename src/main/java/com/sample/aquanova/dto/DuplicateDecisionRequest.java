package com.sample.aquanova.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record DuplicateDecisionRequest(
        @NotBlank
        @Pattern(regexp = "CONFIRMED_DUPLICATE|KEPT_SEPARATE")
        String decisionStatus,
        Long canonicalIssueId,
        @NotBlank @Size(max = 1000) String decisionReason) {
}
