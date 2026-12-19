package com.aquanova.service;

import com.aquanova.dto.response.NotificationResponse;
import com.aquanova.entity.UserAccount;
import com.aquanova.enums.NotificationLevel;

import java.util.List;

public interface NotificationService {
    void notify(String targetRole, String targetUserId, String reportId, String title, String message, NotificationLevel level);
    List<NotificationResponse> getRelevantNotifications(UserAccount user);
    NotificationResponse markAsRead(String id, UserAccount user);
    void markAllAsRead(UserAccount user);
}
