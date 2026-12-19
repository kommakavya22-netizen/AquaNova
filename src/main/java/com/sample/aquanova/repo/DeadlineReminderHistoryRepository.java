package com.sample.aquanova.repo;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.DeadlineReminderHistory;
import com.sample.aquanova.models.WorkOrder;

import java.time.LocalDateTime;

public interface DeadlineReminderHistoryRepository
        extends JpaRepository<DeadlineReminderHistory, Long> {
    boolean existsByWorkOrderAndReminderTypeAndDeadlineRevision(
            WorkOrder workOrder,
            String reminderType,
            LocalDateTime deadlineRevision);
}
