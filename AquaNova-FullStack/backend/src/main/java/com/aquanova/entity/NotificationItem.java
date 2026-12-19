package com.aquanova.entity;

import com.aquanova.enums.NotificationLevel;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "notifications", indexes = {
        @Index(name = "idx_notif_role", columnList = "targetRole"),
        @Index(name = "idx_notif_user", columnList = "targetUserId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class NotificationItem {

    @Id
    @Column(length = 80)
    private String id;

    @Column(nullable = false, length = 30)
    private String targetRole;

    @Column(length = 64)
    private String targetUserId;

    @Column(length = 64)
    private String reportId;

    @Column(nullable = false, length = 250)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(nullable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private boolean readFlag = false;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private NotificationLevel level = NotificationLevel.INFO;
}
