package com.aquanova.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "assignment_records")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignmentRecord {

    @Id
    @Column(length = 80)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "work_order_id", nullable = false)
    private WorkOrder workOrder;

    @Column(nullable = false, length = 64)
    private String technicianId;

    @Column(nullable = false, length = 150)
    private String technicianName;

    @Column(nullable = false, length = 150)
    private String assignedBy;

    @Column(nullable = false)
    @Builder.Default
    private Instant assignedAt = Instant.now();

    @Column(nullable = false, length = 20)
    private String targetCompletionDate;

    @Column(columnDefinition = "TEXT")
    private String note;
}
