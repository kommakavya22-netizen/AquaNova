package com.sample.aquanova.controllers;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.aquanova.dto.DeadlineExtensionRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.DeadlineExtension;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.models.WorkOrderDeadlineEscalation;
import com.sample.aquanova.repo.DeadlineExtensionRepository;
import com.sample.aquanova.repo.WorkOrderDeadlineEscalationRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.NotificationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class DeadlineController {
    private final WorkOrderRepository workOrderRepository;
    private final DeadlineExtensionRepository extensionRepository;
    private final WorkOrderDeadlineEscalationRepository escalationRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    public DeadlineController(
            WorkOrderRepository workOrderRepository,
            DeadlineExtensionRepository extensionRepository,
            WorkOrderDeadlineEscalationRepository escalationRepository,
            CurrentUserService currentUserService,
            NotificationService notificationService) {
        this.workOrderRepository = workOrderRepository;
        this.extensionRepository = extensionRepository;
        this.escalationRepository = escalationRepository;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
    }

    @GetMapping("/work-orders/{workOrderId}/deadline")
    public ResponseEntity<Map<String, Object>> deadline(
            @PathVariable Long workOrderId) {
        WorkOrder order = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Work order not found"));
        Long userId = currentUserService.getCurrentUserId();
        String role = currentUserService.getCurrentUser().getRole();
        if ("TECHNICIAN".equals(role)
                && !order.getTechnician().getId().equals(userId)) {
            throw new com.sample.aquanova.exceptions.ForbiddenOperationException(
                    "This work order belongs to another technician");
        }
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("workOrderId", order.getId());
        response.put("issueId", order.getIssue().getId());
        response.put("priorityAtAssignment",
                order.getPriorityAtAssignment());
        response.put("slaDurationHours", order.getSlaDurationHours());
        response.put("originalDeadlineAt", order.getOriginalDeadlineAt());
        response.put("deadlineAt", order.getDeadlineAt());
        response.put("overdueAt", order.getOverdueAt());
        response.put("slaStatus", order.getSlaStatus());
        response.put("deadlineExtensionCount",
                order.getDeadlineExtensionCount());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/coordinator/overdue")
    public ResponseEntity<List<WorkOrderDeadlineEscalation>> overdue() {
        currentUserService.requireRole("COORDINATOR");
        return ResponseEntity.ok(
                escalationRepository.findByStatusOrderByCreatedAtDesc("OPEN"));
    }

    @PutMapping("/work-orders/{workOrderId}/extend-deadline")
    public ResponseEntity<Map<String, Object>> extend(
            @PathVariable Long workOrderId,
            @Valid @RequestBody DeadlineExtensionRequest request) {
        currentUserService.requireRole("COORDINATOR");
        WorkOrder order = workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Work order not found"));
        LocalDateTime oldDeadline = order.getDeadlineAt();
        if (oldDeadline == null) {
            throw new IllegalStateException(
                    "No deadline is configured for this work order");
        }
        if (!request.newDeadline().isAfter(oldDeadline)) {
            throw new IllegalArgumentException(
                    "The new deadline must be later than the current deadline");
        }
        DeadlineExtension extension = new DeadlineExtension();
        extension.setWorkOrder(order);
        extension.setOldDeadlineAt(oldDeadline);
        extension.setNewDeadlineAt(request.newDeadline());
        extension.setReason(request.reason());
        extension.setExtendedBy(currentUserService.getCurrentUser());
        extensionRepository.save(extension);
        order.setOriginalDeadlineAt(
                order.getOriginalDeadlineAt() == null
                        ? oldDeadline : order.getOriginalDeadlineAt());
        order.setDeadlineAt(request.newDeadline());
        order.setDeadlineExtensionCount(
                (order.getDeadlineExtensionCount() == null
                        ? 0 : order.getDeadlineExtensionCount()) + 1);
        order.setSlaStatus("EXTENDED");
        workOrderRepository.save(order);
        escalationRepository
                .findByWorkOrderAndEscalationTypeAndStatus(
                        order, "DEADLINE_BREACH", "OPEN")
                .ifPresent(escalation -> {
                    escalation.setPreviousDeadlineAt(oldDeadline);
                    escalation.setCurrentDeadlineAt(request.newDeadline());
                    escalation.setReason(request.reason());
                    escalationRepository.save(escalation);
                });
        String key = "DEADLINE_EXTENDED:" + order.getId() + ":"
                + request.newDeadline();
        notificationService.create(
                order.getTechnician(),
                "DEADLINE_EXTENDED",
                "Deadline extended",
                "The repair deadline for complaint #" + order.getIssue().getId()
                        + " was extended to " + request.newDeadline() + ".",
                order.getIssue(), order, key + ":TECH");
        if (order.getIssue().getReporter() != null) {
            notificationService.create(
                    order.getIssue().getReporter(),
                    "DEADLINE_EXTENDED",
                    "Repair deadline extended",
                    "The repair deadline for complaint #" + order.getIssue().getId()
                            + " was extended.",
                    order.getIssue(), order, key + ":CITIZEN");
        }
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("workOrderId", order.getId());
        response.put("oldDeadlineAt", oldDeadline);
        response.put("newDeadlineAt", request.newDeadline());
        response.put("extensionCount", order.getDeadlineExtensionCount());
        return ResponseEntity.ok(response);
    }
}
