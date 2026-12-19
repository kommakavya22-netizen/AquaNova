package com.aquanova.entity;

import com.aquanova.enums.ActionType;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "issue_events", indexes = {
        @Index(name = "idx_events_issue", columnList = "report_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ActivityHistoryEntry {

    @Id
    @Column(length = 80)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private WaterIssue waterIssue;

    @Column(nullable = false)
    @Builder.Default
    private Instant timestamp = Instant.now();

    @Column(nullable = false, length = 64)
    private String actorId;

    @Column(nullable = false, length = 150)
    private String actorName;

    @Column(nullable = false, length = 30)
    private String actorRole;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ActionType actionType;

    @Column(nullable = false, length = 500)
    private String summary;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Column(length = 120)
    private String previousValue;

    @Column(length = 120)
    private String newValue;
}
