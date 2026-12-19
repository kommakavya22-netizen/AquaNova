package com.sample.aquanova.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@JsonIgnoreProperties(value = {
        "severity", "priorityScore", "priorityLevel", "emergency",
        "locationImpact", "priorityReason", "inferredSeverity",
        "categoryScore", "descriptionSeverityScore",
        "locationSensitivityScore", "timeElapsedScore",
        "confirmedDuplicateScore", "confirmedDuplicateCount"
})
public class IssueRequest {

    @NotBlank
    private String title;

    private String description;

    @NotBlank
    private String category;

    @NotNull
    private Double latitude;

    @NotNull
    private Double longitude;

    @NotBlank
    @Size(max = 255)
    private String address;

    @Size(max = 255)
    private String landmark;

    public IssueRequest() {}

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() { return category; }
    public void setCategory(String category) {
        this.category = category;
    }

    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getAddress() { return address; }
    public void setAddress(String address) {
        this.address = address;
    }

    public String getLandmark() { return landmark; }
    public void setLandmark(String landmark) {
        this.landmark = landmark;
    }
}