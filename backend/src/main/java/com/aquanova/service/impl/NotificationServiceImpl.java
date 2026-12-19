package com.aquanova.service.impl;

import com.aquanova.dto.response.NotificationResponse;
import com.aquanova.entity.NotificationItem;
import com.aquanova.entity.UserAccount;
import com.aquanova.enums.NotificationLevel;
import com.aquanova.exception.ResourceNotFoundException;
import com.aquanova.exception.UnauthorizedActionException;
import com.aquanova.repository.NotificationRepository;
import com.aquanova.service.NotificationService;
import com.aquanova.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional
    public void notify(
            String targetRole,
            String targetUserId,
            String reportId,
            String title,
            String message,
            NotificationLevel level
    ) {
        NotificationItem item = NotificationItem.builder()
                .id("notif-" + UUID.randomUUID().toString().substring(0, 8))
                .targetRole(targetRole)
                .targetUserId(targetUserId)
                .reportId(reportId)
                .title(title)
                .message(message)
                .createdAt(Instant.now())
                .readFlag(false)
                .level(level != null ? level : NotificationLevel.INFO)
                .build();
        notificationRepository.save(item);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NotificationResponse> getRelevantNotifications(UserAccount user) {
        return notificationRepository.findRelevantForUser(user.getRole().name(), user.getId())
                .stream()
                .map(dtoMapper::toNotificationResponse)
                .toList();
    }

    @Override
    @Transactional
    public NotificationResponse markAsRead(String id, UserAccount user) {
        NotificationItem item = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        boolean matchesRole = "ALL".equals(item.getTargetRole())
                || user.getRole().name().equals(item.getTargetRole());
        boolean matchesUser = item.getTargetUserId() == null
                || item.getTargetUserId().equals(user.getId());
        if (!matchesRole || !matchesUser) {
            throw new UnauthorizedActionException("Cannot modify notifications belonging to another user.");
        }
        item.setReadFlag(true);
        return dtoMapper.toNotificationResponse(notificationRepository.save(item));
    }

    @Override
    @Transactional
    public void markAllAsRead(UserAccount user) {
        List<NotificationItem> items = notificationRepository
                .findRelevantForUser(user.getRole().name(), user.getId());
        items.forEach(item -> item.setReadFlag(true));
        notificationRepository.saveAll(items);
    }
}
