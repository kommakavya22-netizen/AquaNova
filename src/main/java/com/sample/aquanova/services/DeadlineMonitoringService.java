package com.sample.aquanova.services;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.Duration;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.models.WorkOrderDeadlineEscalation;
import com.sample.aquanova.models.DeadlineReminderHistory;
import com.sample.aquanova.models.User;
import com.sample.aquanova.repo.DeadlineReminderHistoryRepository;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderDeadlineEscalationRepository;
import com.sample.aquanova.repo.WorkOrderRepository;

@Service
public class DeadlineMonitoringService {

    private final WorkOrderRepository workOrderRepository;
    private final DeadlineReminderHistoryRepository reminderRepository;
    private final WorkOrderDeadlineEscalationRepository escalationRepository;
    private final IssueEventRepository issueEventRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final Clock clock;

    @Value("${aquanova.sla.monitor-enabled:true}")
    private boolean monitorEnabled;

    public DeadlineMonitoringService(
            WorkOrderRepository workOrderRepository,
            DeadlineReminderHistoryRepository reminderRepository,
            WorkOrderDeadlineEscalationRepository escalationRepository,
            IssueEventRepository issueEventRepository,
            UserRepository userRepository,
            NotificationService notificationService,
            Clock clock) {
        this.workOrderRepository = workOrderRepository;
        this.reminderRepository = reminderRepository;
        this.escalationRepository = escalationRepository;
        this.issueEventRepository = issueEventRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Scheduled(fixedDelayString =
            "${aquanova.sla.monitor-interval-ms:60000}")
    @Transactional
    public void monitor() {
        if (!monitorEnabled) return;
        LocalDateTime now = LocalDateTime.now(clock);
        for (String status : List.of(
                "ASSIGNED", "IN_PROGRESS")) {
            for (WorkOrder order : workOrderRepository.findByStatus(status)) {
                process(order, now);
            }
        }
    }

    private void process(WorkOrder order, LocalDateTime now) {
        LocalDateTime deadline = order.getDeadlineAt();
        if (deadline == null) return;
        if (order.getCompletedAt() != null
                || "VERIFIED".equals(order.getStatus())
                || "VERIFICATION_FAILED".equals(order.getStatus())) {
            return;
        }

        Duration elapsed = Duration.between(order.getAssignedAt(), now);
        Duration remaining = Duration.between(now, deadline);
        String priority = order.getPriorityAtAssignment();
        long firstHours = "HIGH".equals(priority) ? 12
                : "MEDIUM".equals(priority) ? 24
                : "LOW".equals(priority) ? 36 : -1;
        long secondHours = "HIGH".equals(priority) ? 18
                : "MEDIUM".equals(priority) ? 36
                : "LOW".equals(priority) ? 54 : -1;

        if (now.isBefore(deadline)
                && remaining.toHours() <= 2) {
            sendReminder(order, "FINAL_WARNING", now);
        } else if (firstHours >= 0
                && elapsed.toHours() >= secondHours) {
            sendReminder(order, "SECOND_WARNING", now);
        } else if (firstHours >= 0
                && elapsed.toHours() >= firstHours) {
            sendReminder(order, "FIRST_REMINDER", now);
        }

        if (!now.isBefore(deadline)) {
            createOverdue(order, now);
        } else if (remaining.toHours() <= 2) {
            order.setSlaStatus("DEADLINE_APPROACHING");
        } else {
            order.setSlaStatus("ON_TRACK");
        }
        workOrderRepository.save(order);
    }

    private void sendReminder(
            WorkOrder order, String reminderType, LocalDateTime now) {
        if (reminderRepository.existsByWorkOrderAndReminderTypeAndDeadlineRevision(
                order, reminderType, order.getDeadlineAt())) {
            return;
        }
        DeadlineReminderHistory reminder = new DeadlineReminderHistory();
        reminder.setWorkOrder(order);
        reminder.setReminderType(reminderType);
        reminder.setDeadlineRevision(order.getDeadlineAt());
        reminder.setSentAt(now);
        reminderRepository.save(reminder);
        notificationService.create(
                order.getTechnician(),
                "DEADLINE_" + reminderType,
                "Repair deadline reminder",
                "Complaint #" + order.getIssue().getId()
                        + " has a repair deadline at "
                        + order.getDeadlineAt() + ".",
                order.getIssue(), order,
                "SLA:" + order.getId() + ":" + reminderType + ":"
                        + order.getDeadlineAt());
    }

    private void createOverdue(WorkOrder order, LocalDateTime now) {
        if (order.getOverdueAt() == null) {
            order.setOverdueAt(now);
        }
        order.setSlaStatus("OVERDUE");
        escalationRepository
                .findByWorkOrderAndEscalationTypeAndStatus(
                        order, "DEADLINE_BREACH", "OPEN")
                .orElseGet(() -> {
                    WorkOrderDeadlineEscalation escalation =
                            new WorkOrderDeadlineEscalation();
                    escalation.setWorkOrder(order);
                    escalation.setIssue(order.getIssue());
                    escalation.setEscalationType("DEADLINE_BREACH");
                    escalation.setStatus("OPEN");
                    escalation.setCurrentDeadlineAt(order.getDeadlineAt());
                    escalation.setOverdueAt(order.getOverdueAt());
                    escalation.setReason("Repair deadline exceeded.");
                    escalation.setOpenedBy(order.getTechnician());
                    escalation.setCoordinator(order.getCoordinator());
                    escalationRepository.save(escalation);
                    return escalation;
                });
        String key = "OVERDUE:" + order.getId() + ":"
                + order.getDeadlineAt();
        notificationService.create(
                order.getTechnician(),
                "REPAIR_OVERDUE",
                "Repair deadline exceeded",
                "Complaint #" + order.getIssue().getId()
                        + " is overdue.",
                order.getIssue(), order, key + ":TECH");
        if (order.getIssue().getReporter() != null) {
            notificationService.create(
                    order.getIssue().getReporter(),
                    "REPAIR_DELAYED",
                    "Repair delayed",
                    "The repair for complaint #"
                            + order.getIssue().getId()
                            + " is delayed. The coordinator is reviewing it.",
                    order.getIssue(), order, key + ":CITIZEN");
        }
        for (User coordinator : userRepository.findByRole("COORDINATOR")) {
            notificationService.create(
                    coordinator,
                    "DEADLINE_OVERDUE",
                    "Complaint overdue",
                    "Complaint #" + order.getIssue().getId()
                            + " has exceeded its repair deadline.",
                    order.getIssue(), order,
                    key + ":COORD:" + coordinator.getId());
        }
    }

}
