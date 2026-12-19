package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.NotificationResponse;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.Notification;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.NotificationRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final CurrentUserService currentUserService;

    public NotificationService(
            NotificationRepository notificationRepository,
            CurrentUserService currentUserService) {
        this.notificationRepository = notificationRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void create(
            User recipient,
            String type,
            String message,
            WaterIssue issue,
            WorkOrder workOrder) {
        create(recipient, type, type.replace('_', ' '),
                message, issue, workOrder, null);
    }

    @Transactional
    public void create(
            User recipient,
            String type,
            String title,
            String message,
            WaterIssue issue,
            WorkOrder workOrder,
            String idempotencyKey) {
        if (recipient == null) return;
        if (idempotencyKey != null
                && notificationRepository.existsByIdempotencyKey(
                        idempotencyKey)) {
            return;
        }
        Notification item = new Notification();
        item.setRecipient(recipient);
        item.setNotificationType(type);
        item.setTitle(title);
        item.setMessage(message);
        item.setNavigationTarget(issue == null
                ? "/"
                : "/citizen/reports");
        item.setIdempotencyKey(idempotencyKey);
        item.setRelatedIssueId(
                issue == null ? null : issue.getId());
        item.setRelatedWorkOrderId(
                workOrder == null ? null : workOrder.getId());
        item.setCreatedAt(LocalDateTime.now());
        notificationRepository.save(item);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMine() {
        Long recipientId = currentUserService.getCurrentUserId();
        return notificationRepository
                .findByRecipient_IdOrderByCreatedAtDesc(recipientId)
                .stream()
                .map(NotificationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        return notificationRepository.countByRecipient_IdAndReadAtIsNull(
                currentUserService.getCurrentUserId());
    }

    @Transactional
    public int markAllRead() {
        Long recipientId = currentUserService.getCurrentUserId();
        List<Notification> unread = notificationRepository
                .findByRecipient_IdAndReadAtIsNull(recipientId);
        LocalDateTime now = LocalDateTime.now();
        for (Notification item : unread) {
            item.setReadAt(now);
        }
        notificationRepository.saveAll(unread);
        return unread.size();
    }

    @Transactional
    public NotificationResponse markRead(Long notificationId) {
        Long recipientId = currentUserService.getCurrentUserId();
        Notification item = notificationRepository
                .findByIdAndRecipient_Id(notificationId, recipientId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Notification not found"));
        if (item.getReadAt() == null) {
            item.setReadAt(LocalDateTime.now());
            notificationRepository.save(item);
        }
        return NotificationResponse.from(item);
    }
}
