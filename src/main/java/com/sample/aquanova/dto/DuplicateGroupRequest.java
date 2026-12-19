package com.sample.aquanova.dto;

import jakarta.validation.constraints.NotNull;

public class DuplicateGroupRequest {

    @NotNull(message = "Main issue ID is required")
    private Long canonicalIssueId;

    @NotNull(message = "Duplicate issue ID is required")
    private Long duplicateIssueId;

    public DuplicateGroupRequest() {
    }

    public Long getCanonicalIssueId() {
        return canonicalIssueId;
    }

    public void setCanonicalIssueId(Long canonicalIssueId) {
        this.canonicalIssueId = canonicalIssueId;
    }

    public Long getDuplicateIssueId() {
        return duplicateIssueId;
    }

    public void setDuplicateIssueId(Long duplicateIssueId) {
        this.duplicateIssueId = duplicateIssueId;
    }
}