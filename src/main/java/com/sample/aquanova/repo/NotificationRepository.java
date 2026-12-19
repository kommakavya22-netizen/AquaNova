package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.Notification;

public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    List<Notification> findByRecipient_IdOrderByCreatedAtDesc(
            Long recipientId);

    Optional<Notification> findByIdAndRecipient_Id(
            Long id, Long recipientId);

    long countByRecipient_IdAndReadAtIsNull(Long recipientId);

    boolean existsByIdempotencyKey(String idempotencyKey);

    List<Notification> findByRecipient_IdAndReadAtIsNull(
            Long recipientId);
}
