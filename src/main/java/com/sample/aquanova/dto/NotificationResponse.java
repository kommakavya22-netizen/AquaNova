package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import com.sample.aquanova.models.Notification;

public record NotificationResponse(
        Long id,
        String notificationType,
        String title,
        String message,
        Long relatedIssueId,
        Long relatedWorkOrderId,
        LocalDateTime createdAt,
        LocalDateTime readAt,
        String navigationTarget) {

    public static NotificationResponse from(Notification item) {
        return new NotificationResponse(
                item.getId(),
                item.getNotificationType(),
                item.getTitle(),
                item.getMessage(),
                item.getRelatedIssueId(),
                item.getRelatedWorkOrderId(),
                item.getCreatedAt(),
                item.getReadAt(),
                item.getNavigationTarget());
    }
}
