package com.aquanova.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "reopen_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReopenRequest {

    @Id
    @Column(length = 80)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private WaterIssue waterIssue;

    @Column(nullable = false)
    @Builder.Default
    private Instant requestedAt = Instant.now();

    @Column(nullable = false, length = 150)
    private String requestedBy;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;
}
