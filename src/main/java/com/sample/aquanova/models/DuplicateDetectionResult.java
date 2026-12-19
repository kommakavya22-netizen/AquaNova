package com.sample.aquanova.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "duplicate_detection_results")
public class DuplicateDetectionResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "source_issue_id", nullable = false)
    private WaterIssue sourceIssue;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "candidate_issue_id", nullable = false)
    private WaterIssue candidateIssue;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "canonical_issue_id")
    private WaterIssue canonicalIssue;

    @Column(name = "distance_m")
    private Double distanceMeters;

    @Column(name = "gps_score", nullable = false)
    private Double gpsScore;

    @Column(name = "address_score", nullable = false)
    private Double addressScore;

    @Column(name = "image_score")
    private Double imageScore;

    @Column(name = "combined_score", nullable = false)
    private Double combinedScore;

    @Column(name = "same_category", nullable = false)
    private Boolean sameCategory;

    @Column(name = "qualifies_as_candidate", nullable = false)
    private Boolean qualifiesAsCandidate;

    @Column(name = "compared_at", nullable = false)
    private LocalDateTime comparedAt;

    @Column(name = "decision_status", nullable = false, length = 30)
    private String decisionStatus;

    @Column(name = "decision_reason", length = 1000)
    private String decisionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "acknowledged_by")
    private User acknowledgedBy;

    @Column(name = "acknowledged_at")
    private LocalDateTime acknowledgedAt;

    public DuplicateDetectionResult() {
    }

    public Long getId() {
        return id;
    }

    public WaterIssue getSourceIssue() {
        return sourceIssue;
    }

    public void setSourceIssue(WaterIssue sourceIssue) {
        this.sourceIssue = sourceIssue;
    }

    public WaterIssue getCandidateIssue() {
        return candidateIssue;
    }

    public void setCandidateIssue(WaterIssue candidateIssue) {
        this.candidateIssue = candidateIssue;
    }

    public WaterIssue getCanonicalIssue() {
        return canonicalIssue;
    }

    public void setCanonicalIssue(WaterIssue canonicalIssue) {
        this.canonicalIssue = canonicalIssue;
    }

    public Double getDistanceMeters() {
        return distanceMeters;
    }

    public void setDistanceMeters(Double distanceMeters) {
        this.distanceMeters = distanceMeters;
    }

    public Double getGpsScore() {
        return gpsScore;
    }

    public void setGpsScore(Double gpsScore) {
        this.gpsScore = gpsScore;
    }

    public Double getAddressScore() {
        return addressScore;
    }

    public void setAddressScore(Double addressScore) {
        this.addressScore = addressScore;
    }

    public Double getImageScore() {
        return imageScore;
    }

    public void setImageScore(Double imageScore) {
        this.imageScore = imageScore;
    }

    public Double getCombinedScore() {
        return combinedScore;
    }

    public void setCombinedScore(Double combinedScore) {
        this.combinedScore = combinedScore;
    }

    public Boolean getSameCategory() {
        return sameCategory;
    }

    public void setSameCategory(Boolean sameCategory) {
        this.sameCategory = sameCategory;
    }

    public Boolean getQualifiesAsCandidate() {
        return qualifiesAsCandidate;
    }

    public void setQualifiesAsCandidate(Boolean qualifiesAsCandidate) {
        this.qualifiesAsCandidate = qualifiesAsCandidate;
    }

    public LocalDateTime getComparedAt() {
        return comparedAt;
    }

    public void setComparedAt(LocalDateTime comparedAt) {
        this.comparedAt = comparedAt;
    }

    public String getDecisionStatus() {
        return decisionStatus;
    }

    public void setDecisionStatus(String decisionStatus) {
        this.decisionStatus = decisionStatus;
    }

    public String getDecisionReason() {
        return decisionReason;
    }

    public void setDecisionReason(String decisionReason) {
        this.decisionReason = decisionReason;
    }

    public User getAcknowledgedBy() {
        return acknowledgedBy;
    }

    public void setAcknowledgedBy(User acknowledgedBy) {
        this.acknowledgedBy = acknowledgedBy;
    }

    public LocalDateTime getAcknowledgedAt() {
        return acknowledgedAt;
    }

    public void setAcknowledgedAt(LocalDateTime acknowledgedAt) {
        this.acknowledgedAt = acknowledgedAt;
    }
}
