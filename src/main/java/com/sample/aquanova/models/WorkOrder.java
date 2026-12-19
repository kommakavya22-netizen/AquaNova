package com.sample.aquanova.models;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "work_orders")
public class WorkOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String status = "ASSIGNED";

    @Column(length = 1000)
    private String repairNotes;

    private LocalDateTime assignedAt = LocalDateTime.now();

    @Column(name = "attempt_number", nullable = false)
    private Integer attemptNumber = 1;

    private LocalDateTime startedAt;

    private LocalDateTime completedAt;

    private Double repairLatitude;

    private Double repairLongitude;

    private Double repairDistance;

    private Boolean locationVerified = false;

    private Double gpsAccuracyMeters;

    private LocalDateTime gpsVerifiedAt;

    private Boolean leakageStopped = false;

    private Boolean pipeChecked = false;

    @Column(length = 20)
    private String verificationDecision;

    @Column(length = 1000)
    private String verificationComments;

    private LocalDateTime verifiedAt;

    @Column(name = "priority_at_assignment", length = 20)
    private String priorityAtAssignment;

    @Column(name = "sla_duration_hours")
    private Integer slaDurationHours;

    @Column(name = "original_deadline_at")
    private LocalDateTime originalDeadlineAt;

    @Column(name = "deadline_at")
    private LocalDateTime deadlineAt;

    @Column(name = "repair_submitted_at")
    private LocalDateTime repairSubmittedAt;

    @Column(name = "overdue_at")
    private LocalDateTime overdueAt;

    @Column(name = "sla_status", length = 30)
    private String slaStatus = "NOT_CONFIGURED";

    @Column(name = "deadline_extension_count")
    private Integer deadlineExtensionCount = 0;

    @Column(name = "completed_within_deadline")
    private Boolean completedWithinDeadline;

    @ManyToOne
    @JoinColumn(name = "verified_by")
    private User verifiedBy;

    @ManyToOne
    @JoinColumn(name = "issue_id")
    private WaterIssue issue;

    @ManyToOne
    @JoinColumn(name = "technician_id")
    private User technician;

    @ManyToOne
    @JoinColumn(name = "coordinator_id")
    private User coordinator;

    public WorkOrder() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getRepairNotes() {
        return repairNotes;
    }

    public void setRepairNotes(String repairNotes) {
        this.repairNotes = repairNotes;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public Integer getAttemptNumber() {
        return attemptNumber;
    }

    public void setAttemptNumber(Integer attemptNumber) {
        this.attemptNumber = attemptNumber;
    }

    public void setStartedAt(LocalDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public Double getRepairLatitude() {
        return repairLatitude;
    }

    public void setRepairLatitude(Double repairLatitude) {
        this.repairLatitude = repairLatitude;
    }

    public Double getRepairLongitude() {
        return repairLongitude;
    }

    public void setRepairLongitude(Double repairLongitude) {
        this.repairLongitude = repairLongitude;
    }

    public Double getRepairDistance() {
        return repairDistance;
    }

    public void setRepairDistance(Double repairDistance) {
        this.repairDistance = repairDistance;
    }

    public Boolean getLocationVerified() {
        return locationVerified;
    }

    public void setLocationVerified(Boolean locationVerified) {
        this.locationVerified = locationVerified;
    }

    public Double getGpsAccuracyMeters() {
        return gpsAccuracyMeters;
    }

    public void setGpsAccuracyMeters(Double gpsAccuracyMeters) {
        this.gpsAccuracyMeters = gpsAccuracyMeters;
    }

    public LocalDateTime getGpsVerifiedAt() {
        return gpsVerifiedAt;
    }

    public void setGpsVerifiedAt(LocalDateTime gpsVerifiedAt) {
        this.gpsVerifiedAt = gpsVerifiedAt;
    }

    public Boolean getLeakageStopped() {
        return leakageStopped;
    }

    public void setLeakageStopped(Boolean leakageStopped) {
        this.leakageStopped = leakageStopped;
    }

    public Boolean getPipeChecked() {
        return pipeChecked;
    }

    public void setPipeChecked(Boolean pipeChecked) {
        this.pipeChecked = pipeChecked;
    }

    public String getVerificationDecision() {
        return verificationDecision;
    }

    public void setVerificationDecision(String verificationDecision) {
        this.verificationDecision = verificationDecision;
    }

    public String getVerificationComments() {
        return verificationComments;
    }

    public void setVerificationComments(String verificationComments) {
        this.verificationComments = verificationComments;
    }

    public LocalDateTime getVerifiedAt() {
        return verifiedAt;
    }

    public void setVerifiedAt(LocalDateTime verifiedAt) {
        this.verifiedAt = verifiedAt;
    }

    public User getVerifiedBy() {
        return verifiedBy;
    }

    public void setVerifiedBy(User verifiedBy) {
        this.verifiedBy = verifiedBy;
    }

    public WaterIssue getIssue() {
        return issue;
    }

    public void setIssue(WaterIssue issue) {
        this.issue = issue;
    }

    public User getTechnician() {
        return technician;
    }

    public void setTechnician(User technician) {
        this.technician = technician;
    }

    public User getCoordinator() {
        return coordinator;
    }

    public void setCoordinator(User coordinator) {
        this.coordinator = coordinator;
    }

    public String getPriorityAtAssignment() {
        return priorityAtAssignment;
    }

    public void setPriorityAtAssignment(String priorityAtAssignment) {
        this.priorityAtAssignment = priorityAtAssignment;
    }

    public Integer getSlaDurationHours() {
        return slaDurationHours;
    }

    public void setSlaDurationHours(Integer slaDurationHours) {
        this.slaDurationHours = slaDurationHours;
    }

    public LocalDateTime getOriginalDeadlineAt() {
        return originalDeadlineAt;
    }

    public void setOriginalDeadlineAt(LocalDateTime originalDeadlineAt) {
        this.originalDeadlineAt = originalDeadlineAt;
    }

    public LocalDateTime getDeadlineAt() {
        return deadlineAt;
    }

    public void setDeadlineAt(LocalDateTime deadlineAt) {
        this.deadlineAt = deadlineAt;
    }

    public LocalDateTime getRepairSubmittedAt() {
        return repairSubmittedAt;
    }

    public void setRepairSubmittedAt(LocalDateTime repairSubmittedAt) {
        this.repairSubmittedAt = repairSubmittedAt;
    }

    public LocalDateTime getOverdueAt() {
        return overdueAt;
    }

    public void setOverdueAt(LocalDateTime overdueAt) {
        this.overdueAt = overdueAt;
    }

    public String getSlaStatus() {
        return slaStatus;
    }

    public void setSlaStatus(String slaStatus) {
        this.slaStatus = slaStatus;
    }

    public Integer getDeadlineExtensionCount() {
        return deadlineExtensionCount;
    }

    public void setDeadlineExtensionCount(Integer deadlineExtensionCount) {
        this.deadlineExtensionCount = deadlineExtensionCount;
    }

    public Boolean getCompletedWithinDeadline() {
        return completedWithinDeadline;
    }

    public void setCompletedWithinDeadline(Boolean completedWithinDeadline) {
        this.completedWithinDeadline = completedWithinDeadline;
    }
}