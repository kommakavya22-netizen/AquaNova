package com.sample.aquanova.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "issue_events")
public class IssueEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String eventType;

    @Column(length = 1500)
    private String description;

    private LocalDateTime createdAt;

    @ManyToOne
    @JoinColumn(name = "issue_id")
    private WaterIssue issue;

    @ManyToOne
    @JoinColumn(name = "performed_by")
    private User performedBy;

    @Column(length = 40)
    private String previousStatus;

    @Column(length = 40)
    private String newStatus;

    @ManyToOne
    @JoinColumn(name = "work_order_id")
    private WorkOrder workOrder;

    public IssueEvent() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) {
        this.eventType = eventType;
    }

    public String getDescription() { return description; }
    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public WaterIssue getIssue() { return issue; }
    public void setIssue(WaterIssue issue) {
        this.issue = issue;
    }

    public User getPerformedBy() { return performedBy; }
    public void setPerformedBy(User performedBy) {
        this.performedBy = performedBy;
    }

    public String getPreviousStatus() {
        return previousStatus;
    }

    public void setPreviousStatus(String previousStatus) {
        this.previousStatus = previousStatus;
    }

    public String getNewStatus() {
        return newStatus;
    }

    public void setNewStatus(String newStatus) {
        this.newStatus = newStatus;
    }

    public WorkOrder getWorkOrder() {
        return workOrder;
    }

    public void setWorkOrder(WorkOrder workOrder) {
        this.workOrder = workOrder;
    }
}