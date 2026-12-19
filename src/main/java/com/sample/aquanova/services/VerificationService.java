package com.sample.aquanova.services;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.VerificationRequest;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.models.WorkOrder;
import com.sample.aquanova.repo.IssueEventRepository;
import com.sample.aquanova.repo.WorkOrderRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class VerificationService {

    private final WorkOrderRepository workOrderRepository;
    private final IssueEventRepository issueEventRepository;
    private final IncidentStatusService incidentStatusService;
    private final CurrentUserService currentUserService;
    private final RepairEvidenceService repairEvidenceService;
    private final NotificationService notificationService;
    private final ComplaintEscalationService escalationService;
    private final DispatchDecisionService dispatchDecisionService;

    public VerificationService(
            WorkOrderRepository workOrderRepository,
            IssueEventRepository issueEventRepository,
            IncidentStatusService incidentStatusService,
            CurrentUserService currentUserService,
            RepairEvidenceService repairEvidenceService,
            NotificationService notificationService,
            ComplaintEscalationService escalationService,
            DispatchDecisionService dispatchDecisionService) {

        this.workOrderRepository = workOrderRepository;
        this.issueEventRepository = issueEventRepository;
        this.incidentStatusService = incidentStatusService;
        this.currentUserService = currentUserService;
        this.repairEvidenceService = repairEvidenceService;
        this.notificationService = notificationService;
        this.escalationService = escalationService;
        this.dispatchDecisionService = dispatchDecisionService;
    }

    @Transactional
    public WaterIssue verifyRepair(
            Long workOrderId,
            Long coordinatorId,
            VerificationRequest request) {

        // Verify coordinator authorization

        currentUserService.requireRole("COORDINATOR");

        currentUserService.requireOwnership(coordinatorId);

        // Find work order

        WorkOrder workOrder = workOrderRepository
                .findById(workOrderId)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                            "Work order not found"));

        // Check current work order status

        if (!"PENDING_VERIFICATION".equals(
                workOrder.getStatus())) {

            throw new IllegalStateException(
                    "Work order is not pending verification");
        }

        if (request.getApproved() == null) {

            throw new IllegalArgumentException(
                    "Approval decision is required");
        }

        WaterIssue issue = workOrder.getIssue();

        // Create verification history event

        IssueEvent event = new IssueEvent();

        event.setIssue(issue);
        event.setWorkOrder(workOrder);

        event.setPerformedBy(
                currentUserService.getCurrentUser());

        event.setCreatedAt(LocalDateTime.now());

        String comments = request.getComments() == null
                ? ""
                : request.getComments();

        // APPROVE REPAIR

        if (Boolean.TRUE.equals(request.getApproved())) {

            // Validate GPS verification

            if (!Boolean.TRUE.equals(
                    workOrder.getLocationVerified())) {

                throw new IllegalStateException(
                        "Repair location verification is required");
            }

            // Validate repair checklist

            if (!Boolean.TRUE.equals(
                    workOrder.getLeakageStopped())
                    || !Boolean.TRUE.equals(
                        workOrder.getPipeChecked())) {

                throw new IllegalStateException(
                        "Repair checklist is incomplete");
            }

            // Validate before and after repair photographs

            repairEvidenceService.validateRepairEvidence(
                    workOrder);

            // Update work order status

            workOrder.setStatus("VERIFIED");
            workOrder.setVerificationDecision("APPROVED");

            // Close main incident and grouped reports

            incidentStatusService.updateIncidentStatus(
                    issue, "CLOSED");

            // Record verification history

            event.setEventType("REPAIR_VERIFIED");
            event.setPreviousStatus("PENDING_VERIFICATION");
            event.setNewStatus("VERIFIED");

            event.setDescription(
                    "Repair successfully verified by coordinator. "
                    + comments);

        } else {

            // REJECT REPAIR

            workOrder.setStatus("VERIFICATION_FAILED");
            workOrder.setVerificationDecision("REJECTED");

            // Return incident to repair stage

            incidentStatusService.updateIncidentStatus(
                    issue, "IN_PROGRESS");

            // Record rejection history

            event.setEventType("VERIFICATION_FAILED");
            event.setPreviousStatus("PENDING_VERIFICATION");
            event.setNewStatus("VERIFICATION_FAILED");

            event.setDescription(
                    "Repair verification rejected by coordinator. "
                    + comments);
        }

        workOrder.setVerificationComments(comments);
        workOrder.setVerifiedAt(LocalDateTime.now());
        workOrder.setVerifiedBy(currentUserService.getCurrentUser());

        // Save work order and verification history

        workOrderRepository.save(workOrder);

        issueEventRepository.save(event);
        dispatchDecisionService.updateDispatchStatus(
                workOrder,
                Boolean.TRUE.equals(request.getApproved())
                        ? "VERIFIED" : "VERIFICATION_FAILED");
        String notificationType = Boolean.TRUE.equals(request.getApproved())
                ? "REPAIR_APPROVED" : "REPAIR_REJECTED";
        String message = Boolean.TRUE.equals(request.getApproved())
                ? "Your repair evidence was approved."
                : "Your repair evidence was rejected. Review coordinator comments.";
        notificationService.create(
                workOrder.getTechnician(),
                notificationType,
                message,
                issue,
                workOrder);
        if (issue.getReporter() != null) {
            notificationService.create(
                    issue.getReporter(),
                    notificationType,
                    Boolean.TRUE.equals(request.getApproved())
                            ? "Your reported issue has been verified as repaired."
                            : "The repair for your report needs further work.",
                    issue,
                    workOrder);
        }
        if (Boolean.TRUE.equals(request.getApproved())) {
            escalationService.resolveForIssue(issue);
            if (issue.getReporter() != null) {
                notificationService.create(
                        issue.getReporter(),
                        "COMPLAINT_RESOLVED",
                        "Complaint resolved",
                        "Your water complaint #" + issue.getId()
                                + " was repaired and verified. "
                                + "Please confirm whether the problem is completely resolved.",
                        issue, workOrder,
                        "RESOLVED:" + workOrder.getId());
            }
        }

        return issue;
    }
}