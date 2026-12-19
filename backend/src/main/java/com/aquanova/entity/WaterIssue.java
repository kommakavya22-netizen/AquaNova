package com.aquanova.entity;

import com.aquanova.enums.*;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "water_issues", indexes = {
        @Index(name = "idx_issues_status", columnList = "status"),
        @Index(name = "idx_issues_priority", columnList = "finalPriority"),
        @Index(name = "idx_issues_area", columnList = "area"),
        @Index(name = "idx_issues_reporter", columnList = "reporterId"),
        @Index(name = "idx_issues_tech", columnList = "assignedTechnicianId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WaterIssue {

    @Id
    @Column(length = 64)
    private String id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private IssueCategory category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 120)
    private String area;

    @Column(nullable = false, length = 255)
    private String address;

    @Column(nullable = false)
    private Double latitude;

    @Column(nullable = false)
    private Double longitude;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    @Builder.Default
    private AffectedFacility affectedFacility = AffectedFacility.NONE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private ReportedSeverity reportedSeverity = ReportedSeverity.MODERATE;

    @Column(nullable = false, length = 20)
    private String observedDate;

    @Column(nullable = false, length = 20)
    private String observedTime;

    @Column(columnDefinition = "TEXT")
    private String photoUrl;

    @Column(nullable = false, length = 64)
    private String reporterId;

    @Column(nullable = false, length = 150)
    private String reporterName;

    @Column(nullable = false, length = 180)
    private String reporterEmail;

    @Column(nullable = false, length = 40)
    private String reporterPhone;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant submittedAt = Instant.now();

    @Column(nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PriorityLevel suggestedPriority;

    @Column(nullable = false)
    private int suggestedPriorityScore;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "water_issue_priority_reasons", joinColumns = @JoinColumn(name = "issue_id"))
    @Column(name = "reason", length = 300)
    @OrderColumn(name = "sort_order")
    @Builder.Default
    private List<String> suggestedPriorityReasons = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PriorityLevel finalPriority;

    @Column(nullable = false)
    @Builder.Default
    private boolean priorityOverridden = false;

    @Column(columnDefinition = "TEXT")
    private String priorityOverrideReason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private IssueStatus status = IssueStatus.SUBMITTED;

    @Column(columnDefinition = "TEXT")
    private String coordinatorNotes;

    @Column(length = 64)
    private String assignedTechnicianId;

    @Column(length = 150)
    private String assignedTechnicianName;

    @Column(length = 64)
    private String workOrderId;

    @Column(nullable = false)
    @Builder.Default
    private boolean isDuplicate = false;

    @Column(length = 64)
    private String canonicalReportId;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "water_issue_linked_duplicates", joinColumns = @JoinColumn(name = "issue_id"))
    @Column(name = "duplicate_report_id", length = 64)
    @Builder.Default
    private List<String> linkedDuplicateIds = new ArrayList<>();

    @Column(nullable = false)
    @Builder.Default
    private int reopenCount = 0;

    @Embedded
    private CitizenFeedbackEmbeddable feedback;

    @OneToMany(mappedBy = "waterIssue", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("requestedAt ASC")
    @Builder.Default
    private List<ReopenRequest> reopenHistory = new ArrayList<>();

    @OneToMany(mappedBy = "waterIssue", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("timestamp ASC")
    @Builder.Default
    private List<ActivityHistoryEntry> activityHistory = new ArrayList<>();

    public void addActivity(ActivityHistoryEntry entry) {
        entry.setWaterIssue(this);
        this.activityHistory.add(entry);
    }

    public void addReopenRequest(ReopenRequest req) {
        req.setWaterIssue(this);
        this.reopenHistory.add(req);
    }
}
