package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.CompletionRequest;
import com.sample.aquanova.dto.WorkOrderRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class WorkOrderService {

    private static final Set<String> ACTIVE_WORK_ORDER_STATUSES = Set.of(
            "ASSIGNED", "IN_PROGRESS", "PENDING_VERIFICATION");

    private final WorkOrderRepository workOrderRepository;
    private final IssueRepository issueRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final IssueEventRepository issueEventRepository;
    private final IncidentStatusService incidentStatusService;
    private final RepairEvidenceService repairEvidenceService;
    private final LocationVerificationService locationService;
    private final DispatchDecisionService dispatchDecisionService;
    private final ComplaintEscalationService escalationService;
    private final NotificationService notificationService;

    public WorkOrderService(
            WorkOrderRepository workOrderRepository,
            IssueRepository issueRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService,
            IssueEventRepository issueEventRepository,
            IncidentStatusService incidentStatusService,
            RepairEvidenceService repairEvidenceService,
            LocationVerificationService locationService,
            DispatchDecisionService dispatchDecisionService,
            ComplaintEscalationService escalationService,
            NotificationService notificationService) {

        this.workOrderRepository = workOrderRepository;
        this.issueRepository = issueRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.issueEventRepository = issueEventRepository;
        this.incidentStatusService = incidentStatusService;
        this.repairEvidenceService = repairEvidenceService;
        this.locationService = locationService;
        this.dispatchDecisionService = dispatchDecisionService;
        this.escalationService = escalationService;
        this.notificationService = notificationService;
    }

    @Transactional
    public WorkOrder assignTechnician(
            WorkOrderRequest request, Long coordinatorId) {

        currentUserService.requireRole("COORDINATOR");
        currentUserService.requireOwnership(coordinatorId);

        WaterIssue issue = issueRepository
                .findByIdForUpdate(request.getIssueId())
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Issue not found"));

        if (issue.getCanonicalIssue() != null) {
            throw new IllegalStateException(
                    "Assign the main incident instead");
        }

        if (!"OPEN".equals(issue.getStatus())) {
            throw new IllegalStateException(
                    "Only OPEN incidents can be assigned");
        }

        if (workOrderRepository.existsByIssueAndStatusIn(
                issue, ACTIVE_WORK_ORDER_STATUSES)) {
            throw new IllegalStateException(
                    "An active work order already exists");
        }

        User technician = userRepository
                .findById(request.getTechnicianId())
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Technician not found"));

        if (!"TECHNICIAN".equals(technician.getRole())) {
            throw new IllegalArgumentException(
                    "Selected user is not a technician");
        }

        WorkOrder order = new WorkOrder();

        order.setIssue(issue);
        order.setTechnician(technician);
        order.setCoordinator(
                currentUserService.getCurrentUser());

        order.setStatus("ASSIGNED");
        order.setAssignedAt(LocalDateTime.now());
        String priority = issue.getPriorityLevel() == null
                ? "LOW" : issue.getPriorityLevel();
        int slaHours = "HIGH".equals(priority)
                ? 24 : "MEDIUM".equals(priority) ? 48 : 72;
        order.setPriorityAtAssignment(priority);
        order.setSlaDurationHours(slaHours);
        LocalDateTime deadline = order.getAssignedAt()
                .plusHours(slaHours);
        order.setOriginalDeadlineAt(deadline);
        order.setDeadlineAt(deadline);
        order.setSlaStatus("ON_TRACK");
        order.setDeadlineExtensionCount(0);
        order.setAttemptNumber(workOrderRepository
                .findFirstByIssueOrderByAttemptNumberDesc(issue)
                .map(previous -> previous.getAttemptNumber() + 1)
                .orElse(1));

        incidentStatusService.updateIncidentStatus(
                issue, "ASSIGNED");

        WorkOrder saved = workOrderRepository.save(order);
        recordWorkOrderEvent(
                saved, "WORK_ORDER_ASSIGNED", null, "ASSIGNED",
                "Technician assignment recorded.");
        dispatchDecisionService.recordManualAssignment(saved);
        escalationService.recordReassignment(saved);
        notificationService.create(
                technician,
                "WORK_ORDER_ASSIGNED",
                "Work order assigned",
                "Complaint #" + issue.getId()
                        + " has been assigned to you. Priority: "
                        + priority + ". Repair deadline: "
                        + deadline + ".",
                issue, saved,
                "WO_ASSIGNED:" + saved.getId());
        if (issue.getReporter() != null) {
            notificationService.create(
                    issue.getReporter(),
                    "TECHNICIAN_ASSIGNED",
                    "Technician assigned",
                    "A technician has been assigned to complaint #"
                            + issue.getId()
                            + ". Expected repair completion: "
                            + deadline + ".",
                    issue, saved,
                    "CITIZEN_ASSIGNED:" + saved.getId());
        }
        for (User coordinator : userRepository.findByRole("COORDINATOR")) {
            notificationService.create(
                    coordinator,
                    "ASSIGNMENT_COMPLETED",
                    "Technician assignment completed",
                    "Complaint #" + issue.getId()
                            + " was assigned to " + technician.getName()
                            + ".",
                    issue, saved,
                    "COORD_ASSIGN:" + saved.getId() + ":"
                            + coordinator.getId());
        }
        return saved;
    }

    public List<WorkOrder> getTechnicianAssignments(
            Long technicianId) {

        currentUserService.requireRole("TECHNICIAN");
        currentUserService.requireOwnership(technicianId);

        return workOrderRepository.findByTechnician(
                currentUserService.getCurrentUser());
    }

    @Transactional
    public WorkOrder updateWorkStatus(
            Long workOrderId, String status) {

        currentUserService.requireRole("TECHNICIAN");

        WorkOrder order = getWorkOrder(workOrderId);

        currentUserService.requireOwnership(
                order.getTechnician().getId());

        if (!"IN_PROGRESS".equals(status)) {
            throw new IllegalArgumentException(
                    "Invalid work status");
        }

        if ("VERIFICATION_FAILED".equals(order.getStatus())) {
            return startNewRepairAttempt(order);
        }

        if (!"ASSIGNED".equals(order.getStatus())) {

            throw new IllegalStateException(
                    "Work order cannot be started now");
        }

        String previousStatus = order.getStatus();
        order.setStatus("IN_PROGRESS");
        order.setStartedAt(LocalDateTime.now());
        order.setCompletedAt(null);

        order.setLocationVerified(false);
        order.setRepairLatitude(null);
        order.setRepairLongitude(null);
        order.setRepairDistance(null);
        order.setGpsAccuracyMeters(null);
        order.setGpsVerifiedAt(null);
        order.setLeakageStopped(false);
        order.setPipeChecked(false);
        order.setVerificationDecision(null);
        order.setVerificationComments(null);
        order.setVerifiedAt(null);
        order.setVerifiedBy(null);

        incidentStatusService.updateIncidentStatus(
                order.getIssue(), "IN_PROGRESS");

        WorkOrder saved = workOrderRepository.save(order);
        recordWorkOrderEvent(
                saved, "WORK_ORDER_STARTED", previousStatus,
                "IN_PROGRESS", "Technician started the work order.");
        dispatchDecisionService.updateDispatchStatus(
                saved, "IN_PROGRESS");
        if (saved.getIssue().getReporter() != null) {
            notificationService.create(
                    saved.getIssue().getReporter(),
                    "REPAIR_STARTED",
                    "Repair started",
                    "Repair work has started for complaint #"
                            + saved.getIssue().getId() + ".",
                    saved.getIssue(), saved,
                    "REPAIR_STARTED:" + saved.getId());
        }
        return saved;
    }

    private WorkOrder startNewRepairAttempt(WorkOrder previousOrder) {
        LocalDateTime now = LocalDateTime.now();
        WorkOrder nextAttempt = new WorkOrder();
        nextAttempt.setIssue(previousOrder.getIssue());
        nextAttempt.setTechnician(previousOrder.getTechnician());
        nextAttempt.setCoordinator(previousOrder.getCoordinator());
        nextAttempt.setAttemptNumber(
                previousOrder.getAttemptNumber() + 1);
        nextAttempt.setStatus("IN_PROGRESS");
        nextAttempt.setAssignedAt(now);
        nextAttempt.setStartedAt(now);
        incidentStatusService.updateIncidentStatus(
                previousOrder.getIssue(), "IN_PROGRESS");
        WorkOrder saved = workOrderRepository.save(nextAttempt);
        recordWorkOrderEvent(
                saved,
                "REPAIR_REATTEMPT_STARTED",
                null,
                "IN_PROGRESS",
                "A new repair attempt was started after verification failed.");
        dispatchDecisionService.recordRetryAssignment(saved);
        return saved;
    }

    @Transactional
    public WorkOrder submitCompletion(
            Long workOrderId,
            CompletionRequest request) {

        currentUserService.requireRole("TECHNICIAN");

        WorkOrder order = getWorkOrder(workOrderId);

        currentUserService.requireOwnership(
                order.getTechnician().getId());

        if (!"IN_PROGRESS".equals(order.getStatus())) {
            throw new IllegalStateException(
                    "Work order must be in progress");
        }

        if (!Boolean.TRUE.equals(
                    request.getLeakageStopped())
                || !Boolean.TRUE.equals(
                    request.getPipeChecked())) {

            throw new IllegalArgumentException(
                    "Complete all repair checklist items");
        }

        repairEvidenceService.validateRepairEvidence(order);

        double distance = locationService.verifyLocation(
                order.getIssue(),
                request.getLatitude(),
                request.getLongitude());

        order.setRepairLatitude(request.getLatitude());
        order.setRepairLongitude(request.getLongitude());
        order.setRepairDistance(distance);
        order.setLocationVerified(true);
        order.setGpsAccuracyMeters(request.getGpsAccuracyMeters());
        order.setGpsVerifiedAt(LocalDateTime.now());

        order.setLeakageStopped(
                request.getLeakageStopped());

        order.setPipeChecked(
                request.getPipeChecked());

        order.setRepairNotes(request.getRepairNotes());
        LocalDateTime submittedAt = LocalDateTime.now();
        order.setCompletedAt(submittedAt);
        order.setRepairSubmittedAt(submittedAt);
        if (order.getDeadlineAt() != null) {
            boolean withinDeadline = !submittedAt.isAfter(
                    order.getDeadlineAt());
            order.setCompletedWithinDeadline(withinDeadline);
            order.setSlaStatus(withinDeadline
                    ? "COMPLETED_WITHIN_DEADLINE"
                    : "COMPLETED_AFTER_DEADLINE");
        }
        order.setStatus("PENDING_VERIFICATION");

        incidentStatusService.updateIncidentStatus(
                order.getIssue(),
                "PENDING_VERIFICATION");

        WorkOrder saved = workOrderRepository.save(order);
        recordWorkOrderEvent(
                saved, "REPAIR_SUBMITTED", "IN_PROGRESS",
                "PENDING_VERIFICATION",
                "Repair evidence submitted for coordinator verification.");
        for (User coordinator : userRepository.findByRole("COORDINATOR")) {
            notificationService.create(
                    coordinator,
                    "REPAIR_PENDING_VERIFICATION",
                    "A technician submitted repair evidence for review.",
                    order.getIssue(),
                    saved);
        }
        dispatchDecisionService.updateDispatchStatus(
                saved, "PENDING_VERIFICATION");
        if (order.getIssue().getReporter() != null) {
            notificationService.create(
                    order.getIssue().getReporter(),
                    "REPAIR_PENDING_VERIFICATION",
                    "Repair submitted",
                    "Repair work for complaint #"
                            + order.getIssue().getId()
                            + " was completed and is awaiting coordinator verification.",
                    order.getIssue(), saved,
                    "REPAIR_PENDING:" + saved.getId());
        }
        return saved;
    }

    public WorkOrder getWorkOrder(Long workOrderId) {

        return workOrderRepository.findById(workOrderId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Work order not found"));
    }

    private void recordWorkOrderEvent(
            WorkOrder order,
            String eventType,
            String previousStatus,
            String newStatus,
            String description) {
        IssueEvent event = new IssueEvent();
        event.setIssue(order.getIssue());
        event.setWorkOrder(order);
        event.setPerformedBy(currentUserService.getCurrentUser());
        event.setEventType(eventType);
        event.setPreviousStatus(previousStatus);
        event.setNewStatus(newStatus);
        event.setDescription(description);
        issueEventRepository.save(event);
    }
}