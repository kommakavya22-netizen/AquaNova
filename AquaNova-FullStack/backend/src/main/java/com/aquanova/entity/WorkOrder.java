package com.aquanova.entity;

import com.aquanova.enums.WorkOrderStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "work_orders", indexes = {
        @Index(name = "idx_wo_report", columnList = "reportId"),
        @Index(name = "idx_wo_tech", columnList = "technicianId"),
        @Index(name = "idx_wo_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkOrder {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 64)
    private String reportId;

    @Column(nullable = false, length = 64)
    private String technicianId;

    @Column(nullable = false, length = 150)
    private String technicianName;

    @Column(nullable = false, length = 64)
    private String assignedById;

    @Column(nullable = false, length = 150)
    private String assignedByName;

    @Column(nullable = false)
    @Builder.Default
    private Instant assignedAt = Instant.now();

    @Column(nullable = false, length = 20)
    private String targetCompletionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private WorkOrderStatus status = WorkOrderStatus.ASSIGNED;

    @Column(nullable = false)
    @Builder.Default
    private int progressPercent = 0;

    @Column(columnDefinition = "TEXT")
    private String inspectionNotes;

    @Column(columnDefinition = "TEXT")
    private String repairNotes;

    @Column(columnDefinition = "TEXT")
    private String materialsUsed;

    @Column(columnDefinition = "TEXT")
    private String resolutionNotes;

    private Instant completionTimestamp;

    @Column(columnDefinition = "TEXT")
    private String beforePhotoUrl;

    @Column(columnDefinition = "TEXT")
    private String afterPhotoUrl;

    private Instant acceptedAt;
    private Instant startedAt;
    private Instant completedAt;

    @OneToMany(mappedBy = "workOrder", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("assignedAt ASC")
    @Builder.Default
    private List<AssignmentRecord> assignmentHistory = new ArrayList<>();

    public void addAssignmentRecord(AssignmentRecord record) {
        record.setWorkOrder(this);
        this.assignmentHistory.add(record);
    }
}
