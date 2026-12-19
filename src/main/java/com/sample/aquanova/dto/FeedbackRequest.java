package com.sample.aquanova.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class FeedbackRequest {

    @NotNull
    @Min(1)
    @Max(5)
    private Integer rating;

    private String comments;

    @NotNull
    private Boolean issueResolved;

    public FeedbackRequest() {}

    public Integer getRating() { return rating; }
    public void setRating(Integer rating) {
        this.rating = rating;
    }

    public String getComments() { return comments; }
    public void setComments(String comments) {
        this.comments = comments;
    }

    public Boolean getIssueResolved() { return issueResolved; }
    public void setIssueResolved(Boolean issueResolved) {
        this.issueResolved = issueResolved;
    }
}