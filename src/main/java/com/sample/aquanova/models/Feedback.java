package com.sample.aquanova.models;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "feedback")
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer rating;

    @Column(length = 1000)
    private String comments;

    private Boolean issueResolved;

    private LocalDateTime submittedAt;

    @ManyToOne
    @JoinColumn(name = "issue_id")
    private WaterIssue issue;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "work_order_id")
    private WorkOrder workOrder;

    public Feedback() {
        submittedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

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

    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) {
        this.submittedAt = submittedAt;
    }

    public WaterIssue getIssue() { return issue; }
    public void setIssue(WaterIssue issue) {
        this.issue = issue;
    }

    public User getUser() { return user; }
    public void setUser(User user) {
        this.user = user;
    }

    public WorkOrder getWorkOrder() { return workOrder; }
    public void setWorkOrder(WorkOrder workOrder) {
        this.workOrder = workOrder;
    }
}
