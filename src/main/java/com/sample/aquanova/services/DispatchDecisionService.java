package com.sample.aquanova.services;

import java.time.Duration;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.DispatchDecisionResponse;
import com.sample.aquanova.dto.TechnicianWorkloadResponse;
import com.sample.aquanova.models.DispatchDecision;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.UserProfile;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.DispatchDecisionRepository;
import com.sample.aquanova.repo.UserProfileRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class DispatchDecisionService {

    private static final Set<String> ACTIVE_STATUSES = Set.of(
            "ASSIGNED", "IN_PROGRESS", "PENDING_VERIFICATION");

    private final DispatchDecisionRepository decisionRepository;
    private final WorkOrderRepository workOrderRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    public DispatchDecisionService(
            DispatchDecisionRepository decisionRepository,
            WorkOrderRepository workOrderRepository,
            UserRepository userRepository,
            UserProfileRepository profileRepository,
            CurrentUserService currentUserService,
            NotificationService notificationService) {
        this.decisionRepository = decisionRepository;
        this.workOrderRepository = workOrderRepository;
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
        this.currentUserService = currentUserService;
        this.notificationService = notificationService;
    }

    @Transactional
    public void recordManualAssignment(WorkOrder order) {
        recordAssignment(
                order,
                "MANUAL",
                "Technician selected by coordinator.",
                "ASSIGNED");
    }

    @Transactional
    public void recordRetryAssignment(WorkOrder order) {
        recordAssignment(
                order,
                "VERIFICATION_RETRY",
                "New repair attempt after verification rejection.",
                "REASSIGNED");
    }

    @Transactional
    public void updateDispatchStatus(
            WorkOrder order, String dispatchStatus) {
        decisionRepository
                .findFirstByWorkOrder_IdOrderByDecidedAtDesc(
                        order.getId())
                .ifPresent(decision -> {
                    decision.setDispatchStatus(dispatchStatus);
                    decisionRepository.save(decision);
                });
    }

    private void recordAssignment(
            WorkOrder order,
            String method,
            String reason,
            String status) {
        DispatchDecision decision = new DispatchDecision();
        decision.setIssue(order.getIssue());
        decision.setWorkOrder(order);
        decision.setTechnician(order.getTechnician());
        decision.setDecidedBy(currentUserService.getCurrentUser());
        decision.setAssignmentMethod(method);
        decision.setDecisionReason(reason);
        decision.setDispatchStatus(status);
        decisionRepository.save(decision);
        notificationService.create(
                order.getTechnician(),
                "WORK_ORDER_ASSIGNED",
                reason,
                order.getIssue(),
                order);
    }

    @Transactional(readOnly = true)
    public List<DispatchDecisionResponse> getDecisions() {
        currentUserService.requireRole("COORDINATOR");
        return decisionRepository.findAllByOrderByDecidedAtDesc()
                .stream()
                .map(DispatchDecisionResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TechnicianWorkloadResponse> getTechnicianWorkloads() {
        currentUserService.requireRole("COORDINATOR");
        return userRepository.findByRole("TECHNICIAN").stream()
                .map(this::workloadFor)
                .toList();
    }

    private TechnicianWorkloadResponse workloadFor(User technician) {
        List<WorkOrder> orders =
                workOrderRepository.findByTechnician(technician);
        long active = orders.stream()
                .filter(order -> ACTIVE_STATUSES.contains(
                        order.getStatus()))
                .count();
        long verified = orders.stream()
                .filter(order -> "VERIFIED".equals(order.getStatus()))
                .count();
        long rejected = orders.stream()
                .filter(order -> "VERIFICATION_FAILED".equals(
                        order.getStatus()))
                .count();
        List<Long> repairMinutes = orders.stream()
                .filter(order -> "VERIFIED".equals(order.getStatus()))
                .filter(order -> order.getStartedAt() != null
                        && order.getCompletedAt() != null)
                .map(order -> Duration.between(
                        order.getStartedAt(),
                        order.getCompletedAt()).toMinutes())
                .toList();
        Double averageMinutes = repairMinutes.isEmpty()
                ? null
                : repairMinutes.stream()
                        .mapToLong(Long::longValue)
                        .average()
                        .orElseThrow();
        UserProfile profile = profileRepository
                .findByUser_Id(technician.getId())
                .orElse(null);
        boolean consented = profile != null
                && Boolean.TRUE.equals(profile.getLocationConsent());
        return new TechnicianWorkloadResponse(
                technician.getId(),
                technician.getName(),
                technician.getEmail(),
                profile == null
                        || profile.getAvailabilityStatus() == null
                        ? "UNCONFIGURED"
                        : profile.getAvailabilityStatus(),
                profile == null
                        ? null : profile.getMaxActiveAssignments(),
                active,
                orders.size(),
                verified,
                rejected,
                averageMinutes,
                consented ? profile.getCurrentLatitude() : null,
                consented ? profile.getCurrentLongitude() : null,
                consented ? profile.getGpsAccuracyMeters() : null,
                consented ? profile.getLocationUpdatedAt() : null);
    }
}
