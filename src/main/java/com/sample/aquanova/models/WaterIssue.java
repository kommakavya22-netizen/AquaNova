package com.sample.aquanova.models;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "water_issues")
public class WaterIssue {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String description;

    private String category;

    private String severity;

    private Double latitude;

    private Double longitude;

    private String address;

    private String landmark;

    private Integer priorityScore = 0;

    private String priorityLevel = "LOW";

    private String locationImpact = "LOW";

    private Boolean emergency = false;

    @Column(length = 1000)
    private String priorityReason;

    private Integer categoryScore = 0;

    private Integer descriptionSeverityScore = 0;

    private Integer locationSensitivityScore = 0;

    private Integer timeElapsedScore = 0;

    private Integer confirmedDuplicateScore = 0;

    private Integer confirmedDuplicateCount = 0;

    private LocalDateTime priorityCalculatedAt;

    private String inferredSeverity = "INSUFFICIENT";

    private String locationSensitivity = "UNKNOWN";

    private Boolean locationSensitivityEstimated = true;

    private String status = "OPEN";

    private LocalDateTime reportedAt = LocalDateTime.now();

    @ManyToOne
    @JoinColumn(name = "reporter_id")
    private User reporter;

    @ManyToOne
    @JoinColumn(name = "canonical_issue_id")
    private WaterIssue canonicalIssue;

    public WaterIssue() {
    }

    @PrePersist
    public void prePersist() {

        if (reportedAt == null) {
            reportedAt = LocalDateTime.now();
        }

        if (locationImpact == null) {
            locationImpact = "LOW";
        }

        if (emergency == null) {
            emergency = false;
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getSeverity() {
        return severity;
    }

    public void setSeverity(String severity) {
        this.severity = severity;
    }

    public Double getLatitude() {
        return latitude;
    }

    public void setLatitude(Double latitude) {
        this.latitude = latitude;
    }

    public Double getLongitude() {
        return longitude;
    }

    public void setLongitude(Double longitude) {
        this.longitude = longitude;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getLandmark() {
        return landmark;
    }

    public void setLandmark(String landmark) {
        this.landmark = landmark;
    }

    public Integer getPriorityScore() {
        return priorityScore;
    }

    public void setPriorityScore(Integer priorityScore) {
        this.priorityScore = priorityScore;
    }

    public String getPriorityLevel() {
        return priorityLevel;
    }

    public void setPriorityLevel(String priorityLevel) {
        this.priorityLevel = priorityLevel;
    }

    public String getLocationImpact() {
        return locationImpact;
    }

    public void setLocationImpact(String locationImpact) {
        this.locationImpact = locationImpact;
    }

    public Boolean getEmergency() {
        return emergency;
    }

    public void setEmergency(Boolean emergency) {
        this.emergency = emergency;
    }

    public String getPriorityReason() {
        return priorityReason;
    }

    public void setPriorityReason(String priorityReason) {
        this.priorityReason = priorityReason;
    }

    public Integer getCategoryScore() {
        return categoryScore;
    }

    public void setCategoryScore(Integer categoryScore) {
        this.categoryScore = categoryScore;
    }

    public Integer getDescriptionSeverityScore() {
        return descriptionSeverityScore;
    }

    public void setDescriptionSeverityScore(
            Integer descriptionSeverityScore) {
        this.descriptionSeverityScore = descriptionSeverityScore;
    }

    public Integer getLocationSensitivityScore() {
        return locationSensitivityScore;
    }

    public void setLocationSensitivityScore(
            Integer locationSensitivityScore) {
        this.locationSensitivityScore = locationSensitivityScore;
    }

    public Integer getTimeElapsedScore() {
        return timeElapsedScore;
    }

    public void setTimeElapsedScore(Integer timeElapsedScore) {
        this.timeElapsedScore = timeElapsedScore;
    }

    public Integer getConfirmedDuplicateScore() {
        return confirmedDuplicateScore;
    }

    public void setConfirmedDuplicateScore(
            Integer confirmedDuplicateScore) {
        this.confirmedDuplicateScore = confirmedDuplicateScore;
    }

    public Integer getConfirmedDuplicateCount() {
        return confirmedDuplicateCount;
    }

    public void setConfirmedDuplicateCount(
            Integer confirmedDuplicateCount) {
        this.confirmedDuplicateCount = confirmedDuplicateCount;
    }

    public LocalDateTime getPriorityCalculatedAt() {
        return priorityCalculatedAt;
    }

    public void setPriorityCalculatedAt(
            LocalDateTime priorityCalculatedAt) {
        this.priorityCalculatedAt = priorityCalculatedAt;
    }

    public String getInferredSeverity() {
        return inferredSeverity;
    }

    public void setInferredSeverity(String inferredSeverity) {
        this.inferredSeverity = inferredSeverity;
    }

    public String getLocationSensitivity() {
        return locationSensitivity;
    }

    public void setLocationSensitivity(String locationSensitivity) {
        this.locationSensitivity = locationSensitivity;
    }

    public Boolean getLocationSensitivityEstimated() {
        return locationSensitivityEstimated;
    }

    public void setLocationSensitivityEstimated(
            Boolean locationSensitivityEstimated) {
        this.locationSensitivityEstimated =
                locationSensitivityEstimated;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getReportedAt() {
        return reportedAt;
    }

    public void setReportedAt(LocalDateTime reportedAt) {
        this.reportedAt = reportedAt;
    }

    public User getReporter() {
        return reporter;
    }

    public void setReporter(User reporter) {
        this.reporter = reporter;
    }

    public WaterIssue getCanonicalIssue() {
        return canonicalIssue;
    }

    public void setCanonicalIssue(WaterIssue canonicalIssue) {
        this.canonicalIssue = canonicalIssue;
    }
}