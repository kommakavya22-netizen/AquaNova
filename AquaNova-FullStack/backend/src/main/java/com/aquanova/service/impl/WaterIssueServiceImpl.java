package com.aquanova.service.impl;

import com.aquanova.dto.request.*;
import com.aquanova.dto.response.DuplicateCandidateResponse;
import com.aquanova.dto.response.PublicTrackingResponse;
import com.aquanova.dto.response.RepairEvidenceResponse;
import com.aquanova.dto.response.WaterIssueResponse;
import com.aquanova.dto.response.WorkOrderResponse;
import com.aquanova.entity.*;
import com.aquanova.enums.*;
import com.aquanova.exception.BusinessValidationException;
import com.aquanova.exception.ResourceNotFoundException;
import com.aquanova.exception.UnauthorizedActionException;
import com.aquanova.repository.RepairEvidenceRepository;
import com.aquanova.repository.TechnicianProfileRepository;
import com.aquanova.repository.WaterIssueRepository;
import com.aquanova.repository.WorkOrderRepository;
import com.aquanova.service.NotificationService;
import com.aquanova.service.WaterIssueService;
import com.aquanova.util.DtoMapper;
import com.aquanova.util.DuplicateDetector;
import com.aquanova.util.PriorityEngine;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.Collections;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class WaterIssueServiceImpl implements WaterIssueService {

    private final WaterIssueRepository waterIssueRepository;
    private final TechnicianProfileRepository technicianProfileRepository;
    private final WorkOrderRepository workOrderRepository;
    private final RepairEvidenceRepository repairEvidenceRepository;
    private final PriorityEngine priorityEngine;
    private final DuplicateDetector duplicateDetector;
    private final NotificationService notificationService;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional
    public WaterIssueResponse createReport(CreateWaterIssueRequest request, UserAccount citizen) {
        Instant now = Instant.now();
        String reportId = generateReportId();

        AffectedFacility facility = request.getAffectedFacility() != null
                ? request.getAffectedFacility()
                : AffectedFacility.NONE;
        ReportedSeverity severity = request.getReportedSeverity() != null
                ? request.getReportedSeverity()
                : ReportedSeverity.MODERATE;
        String cleanPhotoUrl = trimToNull(request.getPhotoUrl());

        PriorityEngine.PrioritySuggestionResult suggestion = priorityEngine.computePrioritySuggestion(
                request.getCategory(),
                severity,
                facility,
                now,
                request.getDescription(),
                cleanPhotoUrl
        );

        WaterIssue issue = WaterIssue.builder()
                .id(reportId)
                .category(request.getCategory())
                .description(request.getDescription().trim())
                .area(request.getArea().trim())
                .address(request.getAddress().trim())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .affectedFacility(facility)
                .reportedSeverity(severity)
                .observedDate(request.getObservedDate().trim())
                .observedTime(request.getObservedTime().trim())
                .photoUrl(cleanPhotoUrl)
                .reporterId(citizen.getId())
                .reporterName(citizen.getFullName())
                .reporterEmail(citizen.getEmail())
                .reporterPhone(citizen.getPhone())
                .submittedAt(now)
                .updatedAt(now)
                .suggestedPriority(suggestion.getSuggestedPriority())
                .suggestedPriorityScore(suggestion.getScore())
                .suggestedPriorityReasons(suggestion.getReasons())
                .finalPriority(suggestion.getSuggestedPriority())
                .priorityOverridden(false)
                .status(IssueStatus.SUBMITTED)
                .isDuplicate(false)
                .reopenCount(0)
                .build();

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(citizen.getId())
                .actorName(citizen.getFullName())
                .actorRole(UserRole.CITIZEN.name())
                .actionType(ActionType.REPORT_CREATED)
                .summary(cleanPhotoUrl != null
                        ? "Report submitted with photo evidence"
                        : "Report submitted by citizen")
                .build());

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId("SYSTEM")
                .actorName("AquaNova Priority Engine")
                .actorRole("SYSTEM")
                .actionType(ActionType.PRIORITY_SUGGESTED)
                .summary("Suggested priority: " + suggestion.getSuggestedPriority().name()
                        + " (Score " + suggestion.getScore() + "/100)")
                .details(String.join("; ", suggestion.getReasons()))
                .newValue(suggestion.getSuggestedPriority().name())
                .build());

        WaterIssue saved = waterIssueRepository.save(issue);

        notificationService.notify(
                UserRole.COORDINATOR.name(),
                null,
                saved.getId(),
                "New Report Submitted: " + saved.getId(),
                saved.getArea() + " — Suggested Priority " + saved.getSuggestedPriority().name()
                        + " (Score " + saved.getSuggestedPriorityScore() + ")",
                saved.getSuggestedPriority() == PriorityLevel.HIGH
                        ? NotificationLevel.WARNING
                        : NotificationLevel.INFO
        );

        return dtoMapper.toWaterIssueResponse(saved, citizen.getRole());
    }

    @Override
    @Transactional(readOnly = true)
    public List<WaterIssueResponse> getAllReports(
            IssueCategory category,
            PriorityLevel priority,
            IssueStatus status,
            String area,
            String technicianId,
            String dateFrom,
            String dateTo,
            String search,
            UserAccount viewer
    ) {
        Instant fromInstant = parseDateStart(dateFrom);
        Instant toInstant = parseDateEnd(dateTo);

        return waterIssueRepository.searchReports(
                        category,
                        priority,
                        status,
                        trimToNull(area),
                        trimToNull(technicianId),
                        fromInstant,
                        toInstant,
                        trimToNull(search)
                ).stream()
                .map(issue -> {
                    UserRole effectiveRole = (viewer.getRole() == UserRole.CITIZEN
                            && !viewer.getId().equals(issue.getReporterId()))
                            ? null
                            : viewer.getRole();
                    return dtoMapper.toWaterIssueResponse(issue, effectiveRole);
                })
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<WaterIssueResponse> getCitizenReports(String reporterId, UserAccount viewer) {
        return waterIssueRepository.findByReporterIdOrderBySubmittedAtDesc(reporterId)
                .stream()
                .map(issue -> dtoMapper.toWaterIssueResponse(issue, viewer.getRole()))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public WaterIssueResponse getReportById(String reportId, UserAccount viewer) {
        WaterIssue issue = findIssueOrThrow(reportId);
        if (viewer.getRole() == UserRole.CITIZEN && !viewer.getId().equals(issue.getReporterId())) {
            // Citizens viewing another community report receive the public-redacted view without PII
            return dtoMapper.toWaterIssueResponse(issue, null);
        }
        return dtoMapper.toWaterIssueResponse(issue, viewer.getRole());
    }

    @Override
    @Transactional(readOnly = true)
    public WaterIssueResponse getPublicReportById(String reportId) {
        WaterIssue issue = findIssueByFlexibleIdOrThrow(reportId);
        return dtoMapper.toWaterIssueResponse(issue, null);
    }

    @Override
    @Transactional(readOnly = true)
    public PublicTrackingResponse getPublicReportTracking(String reportId) {
        WaterIssue issue = findIssueByFlexibleIdOrThrow(reportId);
        WaterIssueResponse reportDto = dtoMapper.toWaterIssueResponse(issue, null);

        String targetIssueId = issue.isDuplicate() && issue.getCanonicalReportId() != null
                ? issue.getCanonicalReportId()
                : issue.getId();

        WorkOrder wo = null;
        if (issue.getWorkOrderId() != null) {
            wo = workOrderRepository.findById(issue.getWorkOrderId()).orElse(null);
        }
        if (wo == null) {
            wo = workOrderRepository.findFirstByReportIdOrderByAssignedAtDesc(targetIssueId).orElse(null);
        }

        WorkOrderResponse publicWorkOrder = null;
        if (wo != null) {
            publicWorkOrder = WorkOrderResponse.builder()
                    .id(wo.getId())
                    .reportId(wo.getReportId())
                    .technicianId(wo.getTechnicianId())
                    .technicianName(wo.getTechnicianName())
                    .assignedAt(wo.getAssignedAt())
                    .targetCompletionDate(wo.getTargetCompletionDate())
                    .status(wo.getStatus())
                    .progressPercent(wo.getProgressPercent())
                    .repairNotes(wo.getRepairNotes())
                    .materialsUsed(wo.getMaterialsUsed())
                    .resolutionNotes(wo.getResolutionNotes())
                    .completionTimestamp(wo.getCompletionTimestamp())
                    .beforePhotoUrl(issue.getStatus() == IssueStatus.RESOLVED ? wo.getBeforePhotoUrl() : null)
                    .afterPhotoUrl(issue.getStatus() == IssueStatus.RESOLVED ? wo.getAfterPhotoUrl() : null)
                    .acceptedAt(wo.getAcceptedAt())
                    .startedAt(wo.getStartedAt())
                    .completedAt(wo.getCompletedAt())
                    .assignmentHistory(Collections.emptyList())
                    .build();
        }

        List<RepairEvidenceResponse> evidenceList = issue.getStatus() == IssueStatus.RESOLVED
                ? (wo != null
                    ? repairEvidenceRepository.findByWorkOrderIdOrderByUploadedAtAsc(wo.getId())
                    : repairEvidenceRepository.findByIssueIdOrderByUploadedAtAsc(targetIssueId))
                    .stream()
                    .map(dtoMapper::toRepairEvidenceResponse)
                    .toList()
                : Collections.emptyList();

        return PublicTrackingResponse.builder()
                .report(reportDto)
                .workOrder(publicWorkOrder)
                .repairEvidence(evidenceList)
                .build();
    }

    @Override
    @Transactional
    public WaterIssueResponse updateStatus(String reportId, UpdateStatusRequest request, UserAccount coordinator) {
        WaterIssue issue = findIssueOrThrow(reportId);
        if (request.getStatus() == IssueStatus.RESOLVED) {
            throw new BusinessValidationException(
                    "Reports can only be marked RESOLVED through technician work-order completion with verified before/after photo evidence."
            );
        }

        Instant now = Instant.now();
        IssueStatus previousStatus = issue.getStatus();
        issue.setStatus(request.getStatus());
        if (request.getCoordinatorNotes() != null && !request.getCoordinatorNotes().isBlank()) {
            issue.setCoordinatorNotes(request.getCoordinatorNotes().trim());
        }
        issue.setUpdatedAt(now);

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(coordinator.getId())
                .actorName(coordinator.getFullName())
                .actorRole(UserRole.COORDINATOR.name())
                .actionType(ActionType.STATUS_CHANGED)
                .summary("Status updated from " + previousStatus.name() + " to " + request.getStatus().name())
                .details(trimToNull(request.getCoordinatorNotes()))
                .previousValue(previousStatus.name())
                .newValue(request.getStatus().name())
                .build());

        WaterIssue saved = waterIssueRepository.save(issue);

        notificationService.notify(
                UserRole.CITIZEN.name(),
                saved.getReporterId(),
                saved.getId(),
                "Report Status Updated: " + saved.getId(),
                "Your report is now " + request.getStatus().name().replace('_', ' ').toLowerCase() + ".",
                NotificationLevel.INFO
        );

        return dtoMapper.toWaterIssueResponse(saved, coordinator.getRole());
    }

    @Override
    @Transactional
    public WaterIssueResponse updatePriority(String reportId, UpdatePriorityRequest request, UserAccount coordinator) {
        WaterIssue issue = findIssueOrThrow(reportId);
        boolean overridden = request.getPriority() != issue.getSuggestedPriority();
        String trimmedReason = trimToNull(request.getReason());

        if (overridden && (trimmedReason == null || trimmedReason.length() < 6)) {
            throw new BusinessValidationException(
                    "A coordinator justification of at least 6 characters is required when overriding the suggested priority."
            );
        }

        Instant now = Instant.now();
        PriorityLevel previousPriority = issue.getFinalPriority();

        issue.setFinalPriority(request.getPriority());
        issue.setPriorityOverridden(overridden);
        issue.setPriorityOverrideReason(overridden ? trimmedReason : null);
        if (issue.getStatus() == IssueStatus.SUBMITTED) {
            issue.setStatus(IssueStatus.UNDER_REVIEW);
        }
        issue.setUpdatedAt(now);

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(coordinator.getId())
                .actorName(coordinator.getFullName())
                .actorRole(UserRole.COORDINATOR.name())
                .actionType(ActionType.PRIORITY_UPDATED)
                .summary(overridden
                        ? "Priority overridden from " + previousPriority + " to " + request.getPriority()
                        : "Priority confirmed as " + request.getPriority())
                .details(trimmedReason)
                .previousValue(previousPriority.name())
                .newValue(request.getPriority().name())
                .build());

        WaterIssue saved = waterIssueRepository.save(issue);
        return dtoMapper.toWaterIssueResponse(saved, coordinator.getRole());
    }

    @Override
    @Transactional(readOnly = true)
    public List<DuplicateCandidateResponse> detectDuplicates(String reportId, UserAccount coordinator) {
        WaterIssue target = findIssueOrThrow(reportId);
        List<WaterIssue> allReports = waterIssueRepository.findAll();

        return duplicateDetector.findDuplicateCandidates(target, allReports).stream()
                .map(match -> DuplicateCandidateResponse.builder()
                        .candidateReport(dtoMapper.toWaterIssueResponse(match.getCandidateReport(), coordinator.getRole()))
                        .similarityPercent(match.getSimilarityPercent())
                        .distanceMeters(match.getDistanceMeters())
                        .matchReasons(match.getMatchReasons())
                        .build())
                .toList();
    }

    @Override
    @Transactional
    public WaterIssueResponse linkDuplicate(String duplicateReportId, LinkDuplicateRequest request, UserAccount coordinator) {
        String canonicalId = request.getCanonicalReportId().trim();
        if (duplicateReportId.equals(canonicalId)) {
            throw new BusinessValidationException("A report cannot be linked as a duplicate of itself.");
        }

        WaterIssue duplicate = findIssueOrThrow(duplicateReportId);
        WaterIssue canonical = findIssueOrThrow(canonicalId);

        if (canonical.isDuplicate()) {
            throw new BusinessValidationException(
                    "Target report " + canonical.getId() + " is itself marked as a duplicate. Link to primary report "
                            + canonical.getCanonicalReportId() + " instead."
            );
        }

        Instant now = Instant.now();
        duplicate.setDuplicate(true);
        duplicate.setCanonicalReportId(canonical.getId());
        if (canonical.getStatus() != IssueStatus.SUBMITTED) {
            duplicate.setStatus(canonical.getStatus());
            duplicate.setAssignedTechnicianId(canonical.getAssignedTechnicianId());
            duplicate.setAssignedTechnicianName(canonical.getAssignedTechnicianName());
            duplicate.setWorkOrderId(canonical.getWorkOrderId());
        }
        duplicate.setUpdatedAt(now);
        duplicate.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(coordinator.getId())
                .actorName(coordinator.getFullName())
                .actorRole(UserRole.COORDINATOR.name())
                .actionType(ActionType.DUPLICATE_LINKED)
                .summary("Linked as duplicate of primary report " + canonical.getId())
                .newValue(canonical.getId())
                .build());

        if (!canonical.getLinkedDuplicateIds().contains(duplicate.getId())) {
            canonical.getLinkedDuplicateIds().add(duplicate.getId());
        }
        canonical.setUpdatedAt(now);
        canonical.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(coordinator.getId())
                .actorName(coordinator.getFullName())
                .actorRole(UserRole.COORDINATOR.name())
                .actionType(ActionType.DUPLICATE_LINKED)
                .summary("Linked duplicate report " + duplicate.getId() + " to this case")
                .newValue(duplicate.getId())
                .build());

        waterIssueRepository.save(canonical);
        WaterIssue savedDuplicate = waterIssueRepository.save(duplicate);

        notificationService.notify(
                UserRole.CITIZEN.name(),
                savedDuplicate.getReporterId(),
                savedDuplicate.getId(),
                "Duplicate Report Linked: " + savedDuplicate.getId(),
                "Your report was linked with active case " + canonical.getId() + " for coordinated resolution.",
                NotificationLevel.INFO
        );

        return dtoMapper.toWaterIssueResponse(savedDuplicate, coordinator.getRole());
    }

    @Override
    @Transactional
    public WaterIssueResponse assignTechnician(String reportId, AssignTechnicianRequest request, UserAccount coordinator) {
        WaterIssue issue = findIssueOrThrow(reportId);
        if (issue.getStatus() == IssueStatus.RESOLVED) {
            throw new BusinessValidationException("Cannot assign a technician to an already resolved report. Reopen the report first.");
        }

        TechnicianProfile tech = technicianProfileRepository.findById(request.getTechnicianId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Technician not found with ID: " + request.getTechnicianId()));

        if (!tech.isActive()) {
            throw new BusinessValidationException("Cannot assign work order to deactivated technician " + tech.getName() + ".");
        }

        Instant now = Instant.now();
        String note = trimToNull(request.getNote());
        boolean isReassignment = issue.getAssignedTechnicianId() != null;

        WorkOrder workOrder = workOrderRepository
                .findFirstByReportIdAndStatusNot(reportId, WorkOrderStatus.RESOLVED)
                .orElse(null);

        if (workOrder == null) {
            String workOrderId = generateWorkOrderId();
            workOrder = WorkOrder.builder()
                    .id(workOrderId)
                    .reportId(issue.getId())
                    .technicianId(tech.getId())
                    .technicianName(tech.getName())
                    .assignedById(coordinator.getId())
                    .assignedByName(coordinator.getFullName())
                    .assignedAt(now)
                    .targetCompletionDate(request.getTargetCompletionDate().trim())
                    .status(WorkOrderStatus.ASSIGNED)
                    .progressPercent(0)
                    .build();
        } else {
            workOrder.setTechnicianId(tech.getId());
            workOrder.setTechnicianName(tech.getName());
            workOrder.setAssignedById(coordinator.getId());
            workOrder.setAssignedByName(coordinator.getFullName());
            workOrder.setAssignedAt(now);
            workOrder.setTargetCompletionDate(request.getTargetCompletionDate().trim());
            workOrder.setStatus(WorkOrderStatus.ASSIGNED);
            workOrder.setProgressPercent(0);
            workOrder.setAcceptedAt(null);
        }

        workOrder.addAssignmentRecord(AssignmentRecord.builder()
                .id(newEventId("asgn"))
                .technicianId(tech.getId())
                .technicianName(tech.getName())
                .assignedBy(coordinator.getFullName())
                .assignedAt(now)
                .targetCompletionDate(request.getTargetCompletionDate().trim())
                .note(note)
                .build());

        WorkOrder savedOrder = workOrderRepository.save(workOrder);

        issue.setAssignedTechnicianId(tech.getId());
        issue.setAssignedTechnicianName(tech.getName());
        issue.setWorkOrderId(savedOrder.getId());
        issue.setStatus(IssueStatus.ASSIGNED);
        issue.setUpdatedAt(now);
        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(coordinator.getId())
                .actorName(coordinator.getFullName())
                .actorRole(UserRole.COORDINATOR.name())
                .actionType(isReassignment ? ActionType.TECHNICIAN_REASSIGNED : ActionType.TECHNICIAN_ASSIGNED)
                .summary((isReassignment ? "Reassigned to " : "Assigned to ")
                        + tech.getName() + " (" + savedOrder.getId() + ")")
                .details(note)
                .newValue(tech.getName())
                .build());

        WaterIssue savedIssue = waterIssueRepository.save(issue);

        // Sync linked duplicate reports so citizens tracking duplicates stay informed
        List<WaterIssue> linkedDuplicates = waterIssueRepository.findByCanonicalReportId(issue.getId());
        for (WaterIssue dup : linkedDuplicates) {
            dup.setAssignedTechnicianId(tech.getId());
            dup.setAssignedTechnicianName(tech.getName());
            dup.setWorkOrderId(savedOrder.getId());
            dup.setStatus(IssueStatus.ASSIGNED);
            dup.setUpdatedAt(now);
            waterIssueRepository.save(dup);
        }

        long activeJobs = workOrderRepository.countByTechnicianIdAndStatusNot(tech.getId(), WorkOrderStatus.RESOLVED);
        if (activeJobs >= tech.getMaxConcurrentJobs()) {
            tech.setAvailabilityStatus(TechnicianAvailability.BUSY);
            technicianProfileRepository.save(tech);
        }

        notificationService.notify(
                UserRole.TECHNICIAN.name(),
                tech.getUser().getId(),
                savedIssue.getId(),
                "New Work Order Assigned: " + savedOrder.getId(),
                savedIssue.getCategory().name().replace('_', ' ') + " at " + savedIssue.getAddress()
                        + " (Target: " + savedOrder.getTargetCompletionDate() + ")",
                NotificationLevel.INFO
        );

        notificationService.notify(
                UserRole.CITIZEN.name(),
                savedIssue.getReporterId(),
                savedIssue.getId(),
                "Technician Assigned: " + savedIssue.getId(),
                tech.getName() + " has been assigned under Work Order " + savedOrder.getId() + ".",
                NotificationLevel.INFO
        );

        return dtoMapper.toWaterIssueResponse(savedIssue, coordinator.getRole());
    }

    @Override
    @Transactional
    public WaterIssueResponse submitFeedback(String reportId, SubmitFeedbackRequest request, UserAccount citizen) {
        WaterIssue issue = findIssueOrThrow(reportId);
        if (!citizen.getId().equals(issue.getReporterId())) {
            throw new UnauthorizedActionException("Only the original reporter can submit feedback for this report.");
        }
        if (issue.getStatus() != IssueStatus.RESOLVED) {
            throw new BusinessValidationException("Feedback can only be submitted after the report is marked RESOLVED.");
        }

        Instant now = Instant.now();
        issue.setFeedback(CitizenFeedbackEmbeddable.builder()
                .rating(request.getRating())
                .comment(request.getComment().trim())
                .satisfactionStatus(request.getSatisfactionStatus())
                .submittedAt(now)
                .build());
        issue.setUpdatedAt(now);

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(citizen.getId())
                .actorName(citizen.getFullName())
                .actorRole(UserRole.CITIZEN.name())
                .actionType(ActionType.FEEDBACK_SUBMITTED)
                .summary("Citizen submitted " + request.getRating() + "/5 feedback ("
                        + request.getSatisfactionStatus().name() + ")")
                .details(request.getComment().trim())
                .build());

        WaterIssue saved = waterIssueRepository.save(issue);

        notificationService.notify(
                UserRole.COORDINATOR.name(),
                null,
                saved.getId(),
                "Citizen Feedback Received: " + saved.getId(),
                citizen.getFullName() + " rated resolution " + request.getRating() + "/5.",
                NotificationLevel.SUCCESS
        );

        return dtoMapper.toWaterIssueResponse(saved, citizen.getRole());
    }

    @Override
    @Transactional
    public WaterIssueResponse reopenReport(String reportId, ReopenReportRequest request, UserAccount citizen) {
        WaterIssue issue = findIssueOrThrow(reportId);
        if (!citizen.getId().equals(issue.getReporterId())) {
            throw new UnauthorizedActionException("Only the original reporter can request reopening of this report.");
        }
        if (issue.getStatus() != IssueStatus.RESOLVED) {
            throw new BusinessValidationException("Only resolved reports can be reopened.");
        }

        Instant now = Instant.now();
        issue.setReopenCount(issue.getReopenCount() + 1);
        issue.setStatus(IssueStatus.UNDER_REVIEW);
        issue.setUpdatedAt(now);

        issue.addReopenRequest(ReopenRequest.builder()
                .id(newEventId("reopen"))
                .requestedAt(now)
                .requestedBy(citizen.getFullName())
                .reason(request.getReason().trim())
                .build());

        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(citizen.getId())
                .actorName(citizen.getFullName())
                .actorRole(UserRole.CITIZEN.name())
                .actionType(ActionType.REOPEN_REQUESTED)
                .summary("Citizen requested reopening (#" + issue.getReopenCount() + ")")
                .details(request.getReason().trim())
                .previousValue(IssueStatus.RESOLVED.name())
                .newValue(IssueStatus.UNDER_REVIEW.name())
                .build());

        WaterIssue saved = waterIssueRepository.save(issue);

        notificationService.notify(
                UserRole.COORDINATOR.name(),
                null,
                saved.getId(),
                "Reopen Requested: " + saved.getId(),
                citizen.getFullName() + " requested reopening: " + request.getReason().trim(),
                NotificationLevel.WARNING
        );

        return dtoMapper.toWaterIssueResponse(saved, citizen.getRole());
    }

    private WaterIssue findIssueOrThrow(String reportId) {
        return waterIssueRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Water issue report not found with ID: " + reportId));
    }

    private WaterIssue findIssueByFlexibleIdOrThrow(String reportId) {
        String trimmed = reportId == null ? "" : reportId.trim();
        return waterIssueRepository.findById(trimmed)
                .or(() -> waterIssueRepository.findById(trimmed.toUpperCase()))
                .orElseThrow(() -> new ResourceNotFoundException("Water issue report not found with ID: " + trimmed));
    }

    private Instant parseDateStart(String dateStr) {
        if (dateStr == null || dateStr.isBlank()) return null;
        try {
            return LocalDate.parse(dateStr.trim()).atStartOfDay(ZoneOffset.UTC).toInstant();
        } catch (DateTimeParseException ex) {
            throw new BusinessValidationException("Invalid dateFrom format. Expected YYYY-MM-DD.");
        }
    }

    private Instant parseDateEnd(String dateStr) {
        if (dateStr == null || dateStr.isBlank()) return null;
        try {
            return LocalDate.parse(dateStr.trim()).plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant().minusMillis(1);
        } catch (DateTimeParseException ex) {
            throw new BusinessValidationException("Invalid dateTo format. Expected YYYY-MM-DD.");
        }
    }

    private String generateReportId() {
        int year = LocalDate.now(ZoneOffset.UTC).getYear();
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "AN-" + year + "-" + suffix;
    }

    private String generateWorkOrderId() {
        int year = LocalDate.now(ZoneOffset.UTC).getYear();
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 5).toUpperCase();
        return "WO-" + year + "-" + suffix;
    }

    private String newEventId(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
