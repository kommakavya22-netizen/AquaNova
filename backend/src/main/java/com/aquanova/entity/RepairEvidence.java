package com.aquanova.entity;

import com.aquanova.enums.EvidenceType;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "repair_evidence", indexes = {
        @Index(name = "idx_evidence_wo", columnList = "workOrderId"),
        @Index(name = "idx_evidence_issue", columnList = "issueId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RepairEvidence {

    @Id
    @Column(length = 80)
    private String id;

    @Column(nullable = false, length = 64)
    private String workOrderId;

    @Column(nullable = false, length = 64)
    private String issueId;

    @Column(nullable = false, length = 64)
    private String technicianId;

    @Column(length = 150)
    private String technicianName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EvidenceType evidenceType;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String imageUrl;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    @Builder.Default
    private Instant uploadedAt = Instant.now();
}
