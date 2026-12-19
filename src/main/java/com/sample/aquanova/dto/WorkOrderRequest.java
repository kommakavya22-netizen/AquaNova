package com.sample.aquanova.dto;

import jakarta.validation.constraints.NotNull;

public class WorkOrderRequest {

    @NotNull
    private Long issueId;

    @NotNull
    private Long technicianId;

    public WorkOrderRequest() {}

    public Long getIssueId() { return issueId; }
    public void setIssueId(Long issueId) {
        this.issueId = issueId;
    }

    public Long getTechnicianId() { return technicianId; }
    public void setTechnicianId(Long technicianId) {
        this.technicianId = technicianId;
    }
}