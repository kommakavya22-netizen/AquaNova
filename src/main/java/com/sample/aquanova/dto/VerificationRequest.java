package com.sample.aquanova.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class VerificationRequest {

    @NotNull
    private Boolean approved;

    @Size(max = 1000)
    private String comments;

    public VerificationRequest() {}

    public Boolean getApproved() { return approved; }
    public void setApproved(Boolean approved) {
        this.approved = approved;
    }

    public String getComments() { return comments; }
    public void setComments(String comments) {
        this.comments = comments;
    }
}