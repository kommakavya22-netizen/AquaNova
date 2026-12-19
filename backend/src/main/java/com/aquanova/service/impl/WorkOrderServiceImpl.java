package com.aquanova.service.impl;

import com.aquanova.dto.request.AdvanceWorkOrderRequest;
import com.aquanova.dto.request.UploadRepairEvidenceRequest;
import com.aquanova.dto.response.FileUploadResponse;
import com.aquanova.dto.response.RepairEvidenceResponse;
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
import com.aquanova.service.FileStorageService;
import com.aquanova.service.NotificationService;
import com.aquanova.service.WorkOrderService;
import com.aquanova.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkOrderServiceImpl implements WorkOrderService {

    private final WorkOrderRepository workOrderRepository;
    private final WaterIssueRepository waterIssueRepository;
    private final TechnicianProfileRepository technicianProfileRepository;
    private final RepairEvidenceRepository repairEvidenceRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final DtoMapper dtoMapper;

    @Override
    @Transactional(readOnly = true)
    public List<WorkOrderResponse> getWorkOrders(UserAccount actor) {
        if (actor.getRole() == UserRole.COORDINATOR) {
            return workOrderRepository.findAllByOrderByAssignedAtDesc()
                    .stream()
                    .map(dtoMapper::toWorkOrderResponse)
                    .toList();
        }
        if (actor.getRole() == UserRole.TECHNICIAN) {
            TechnicianProfile tech = resolveActiveTechnician(actor);
            return workOrderRepository.findByTechnicianIdOrderByAssignedAtDesc(tech.getId())
                    .stream()
                    .map(dtoMapper::toWorkOrderResponse)
                    .toList();
        }
        List<WaterIssue> myReports = waterIssueRepository.findByReporterIdOrderBySubmittedAtDesc(actor.getId());
        Set<String> myWoIds = myReports.stream()
                .map(WaterIssue::getWorkOrderId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        if (myWoIds.isEmpty()) {
            return List.of();
        }
        return workOrderRepository.findAllById(myWoIds).stream()
                .sorted(Comparator.comparing(WorkOrder::getAssignedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(dtoMapper::toWorkOrderResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public WorkOrderResponse getWorkOrderById(String workOrderId, UserAccount actor) {
        WorkOrder wo = findWorkOrderOrThrow(workOrderId);
        enforceWorkOrderReadAccess(wo, actor);
        return dtoMapper.toWorkOrderResponse(wo);
    }

    @Override
    @Transactional
    public WorkOrderResponse advanceWorkOrder(String workOrderId, AdvanceWorkOrderRequest request, UserAccount technician) {
        TechnicianProfile tech = resolveActiveTechnician(technician);
        WorkOrder wo = findWorkOrderOrThrow(workOrderId);
        if (!tech.getId().equals(wo.getTechnicianId())) {
            throw new UnauthorizedActionException("You are not assigned to work order " + workOrderId + ".");
        }

        if (request.getInspectionNotes() != null) {
            wo.setInspectionNotes(trimToNull(request.getInspectionNotes()));
        }
        if (request.getRepairNotes() != null) {
            wo.setRepairNotes(trimToNull(request.getRepairNotes()));
        }
        if (request.getMaterialsUsed() != null) {
            wo.setMaterialsUsed(trimToNull(request.getMaterialsUsed()));
        }
        if (request.getResolutionNotes() != null) {
            wo.setResolutionNotes(trimToNull(request.getResolutionNotes()));
        }
        if (request.getCompletionTimestamp() != null) {
            wo.setCompletionTimestamp(request.getCompletionTimestamp());
        }
        if (request.getBeforePhotoUrl() != null && !request.getBeforePhotoUrl().isBlank()) {
            wo.setBeforePhotoUrl(request.getBeforePhotoUrl().trim());
        }
        if (request.getAfterPhotoUrl() != null && !request.getAfterPhotoUrl().isBlank()) {
            wo.setAfterPhotoUrl(request.getAfterPhotoUrl().trim());
        }

        WorkOrderStatus nextStatus = request.getNextStatus();
        Instant now = Instant.now();

        if (nextStatus == WorkOrderStatus.RESOLVED) {
            validateResolutionEvidence(wo);
            wo.setCompletedAt(now);
            wo.setProgressPercent(100);
        } else {
            int progress = request.getProgressPercent() != null
                    ? request.getProgressPercent()
                    : defaultProgressFor(nextStatus);
            wo.setProgressPercent(progress);
            if (nextStatus == WorkOrderStatus.ACCEPTED && wo.getAcceptedAt() == null) {
                wo.setAcceptedAt(now);
            }
            if ((nextStatus == WorkOrderStatus.INSPECTING || nextStatus == WorkOrderStatus.IN_PROGRESS)
                    && wo.getStartedAt() == null) {
                wo.setStartedAt(now);
            }
        }

        wo.setStatus(nextStatus);
        WorkOrder savedOrder = workOrderRepository.save(wo);

        // Sync canonical WaterIssue and any linked duplicate reports
        IssueStatus mappedIssueStatus = mapToIssueStatus(nextStatus);
        WaterIssue issue = waterIssueRepository.findById(wo.getReportId())
                .orElseThrow(() -> new ResourceNotFoundException("Linked report not found: " + wo.getReportId()));

        issue.setStatus(mappedIssueStatus);
        issue.setUpdatedAt(now);
        issue.addActivity(ActivityHistoryEntry.builder()
                .id(newEventId("act"))
                .timestamp(now)
                .actorId(technician.getId())
                .actorName(technician.getFullName())
                .actorRole(UserRole.TECHNICIAN.name())
                .actionType(resolveActionType(nextStatus))
                .summary(buildProgressSummary(nextStatus, savedOrder))
                .details(nextStatus == WorkOrderStatus.RESOLVED
                        ? savedOrder.getResolutionNotes()
                        : savedOrder.getRepairNotes())
                .newValue(mappedIssueStatus.name())
                .build());
        waterIssueRepository.save(issue);

        List<WaterIssue> linkedDuplicates = waterIssueRepository.findByCanonicalReportId(issue.getId());
        for (WaterIssue dup : linkedDuplicates) {
            dup.setStatus(mappedIssueStatus);
            dup.setUpdatedAt(now);
            waterIssueRepository.save(dup);
        }

        // Refresh technician availability if active workload drops below maxConcurrentJobs
        if (nextStatus == WorkOrderStatus.RESOLVED) {
            long remainingActive = workOrderRepository.countByTechnicianIdAndStatusNot(tech.getId(), WorkOrderStatus.RESOLVED);
            if (remainingActive < tech.getMaxConcurrentJobs() && tech.getAvailabilityStatus() == TechnicianAvailability.BUSY) {
                tech.setAvailabilityStatus(TechnicianAvailability.AVAILABLE);
                technicianProfileRepository.save(tech);
            }

            notificationService.notify(
                    UserRole.CITIZEN.name(),
                    issue.getReporterId(),
                    issue.getId(),
                    "Issue Resolved & Verified: " + issue.getId(),
                    "Repair completed by " + tech.getName() + " with verified before/after photo evidence.",
                    NotificationLevel.SUCCESS
            );
            notificationService.notify(
                    UserRole.COORDINATOR.name(),
                    null,
                    issue.getId(),
                    "Work Order Resolved: " + savedOrder.getId(),
                    tech.getName() + " completed repair for " + issue.getId() + " with evidence.",
                    NotificationLevel.SUCCESS
            );
        } else {
            notificationService.notify(
                    UserRole.CITIZEN.name(),
                    issue.getReporterId(),
                    issue.getId(),
                    "Work Order Update (" + savedOrder.getProgressPercent() + "%)",
                    tech.getName() + " updated status to " + mappedIssueStatus.name().replace('_', ' ') + ".",
                    NotificationLevel.INFO
            );
        }

        return dtoMapper.toWorkOrderResponse(savedOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public List<RepairEvidenceResponse> getAllAccessibleEvidence(UserAccount actor) {
        if (actor.getRole() == UserRole.COORDINATOR) {
            return repairEvidenceRepository.findAll().stream()
                    .sorted(Comparator.comparing(RepairEvidence::getUploadedAt))
                    .map(dtoMapper::toRepairEvidenceResponse)
                    .toList();
        }
        if (actor.getRole() == UserRole.TECHNICIAN) {
            TechnicianProfile tech = resolveActiveTechnician(actor);
            Set<String> assignedWoIds = workOrderRepository.findByTechnicianIdOrderByAssignedAtDesc(tech.getId())
                    .stream()
                    .map(WorkOrder::getId)
                    .collect(Collectors.toSet());
            return repairEvidenceRepository.findAll().stream()
                    .filter(ev -> assignedWoIds.contains(ev.getWorkOrderId()) || tech.getId().equals(ev.getTechnicianId()))
                    .sorted(Comparator.comparing(RepairEvidence::getUploadedAt))
                    .map(dtoMapper::toRepairEvidenceResponse)
                    .toList();
        }
        // CITIZEN: evidence for own reports or resolved public reports
        Set<String> accessibleIssueIds = new HashSet<>();
        waterIssueRepository.findAll().forEach(issue -> {
            if (actor.getId().equals(issue.getReporterId()) || issue.getStatus() == IssueStatus.RESOLVED) {
                accessibleIssueIds.add(issue.getId());
                if (issue.getCanonicalReportId() != null) {
                    accessibleIssueIds.add(issue.getCanonicalReportId());
                }
            }
        });
        return repairEvidenceRepository.findAll().stream()
                .filter(ev -> accessibleIssueIds.contains(ev.getIssueId()))
                .sorted(Comparator.comparing(RepairEvidence::getUploadedAt))
                .map(dtoMapper::toRepairEvidenceResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RepairEvidenceResponse> getEvidenceForWorkOrder(String workOrderId, UserAccount actor) {
        WorkOrder wo = findWorkOrderOrThrow(workOrderId);
        enforceWorkOrderReadAccess(wo, actor);
        return repairEvidenceRepository.findByWorkOrderIdOrderByUploadedAtAsc(workOrderId)
                .stream()
                .map(dtoMapper::toRepairEvidenceResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<RepairEvidenceResponse> getEvidenceForReport(String reportId, UserAccount actor) {
        WaterIssue issue = waterIssueRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found with ID: " + reportId));
        if (actor.getRole() == UserRole.CITIZEN
                && !actor.getId().equals(issue.getReporterId())
                && issue.getStatus() != IssueStatus.RESOLVED) {
            throw new UnauthorizedActionException("You can only view repair evidence for your own reports or resolved public reports.");
        }
        String targetIssueId = issue.isDuplicate() && issue.getCanonicalReportId() != null
                ? issue.getCanonicalReportId()
                : issue.getId();
        return repairEvidenceRepository.findByIssueIdOrderByUploadedAtAsc(targetIssueId)
                .stream()
                .map(dtoMapper::toRepairEvidenceResponse)
                .toList();
    }

    @Override
    @Transactional
    public RepairEvidenceResponse addEvidenceFromMultipart(
            String workOrderId,
            EvidenceType evidenceType,
            MultipartFile file,
            String description,
            UserAccount technician
    ) {
        FileUploadResponse uploaded = fileStorageService.storeImage(file);
        return saveEvidenceRecord(workOrderId, evidenceType, uploaded.getUrl(), description, technician);
    }

    @Override
    @Transactional
    public RepairEvidenceResponse addEvidenceFromUrl(
            String workOrderId,
            UploadRepairEvidenceRequest request,
            UserAccount technician
    ) {
        return saveEvidenceRecord(
                workOrderId,
                request.getEvidenceType(),
                request.getImageUrl().trim(),
                request.getDescription(),
                technician
        );
    }

    @Override
    @Transactional
    public void removeEvidence(String evidenceId, UserAccount technician) {
        TechnicianProfile tech = resolveActiveTechnician(technician);
        RepairEvidence evidence = repairEvidenceRepository.findById(evidenceId)
                .orElseThrow(() -> new ResourceNotFoundException("Repair evidence not found with ID: " + evidenceId));

        WorkOrder wo = findWorkOrderOrThrow(evidence.getWorkOrderId());
        if (!tech.getId().equals(wo.getTechnicianId())) {
            throw new UnauthorizedActionException("You are not authorized to remove evidence from work order " + wo.getId());
        }
        if (wo.getStatus() == WorkOrderStatus.RESOLVED) {
            throw new BusinessValidationException("Cannot remove repair evidence from an already resolved work order.");
        }

        repairEvidenceRepository.delete(evidence);

        List<RepairEvidence> remaining = repairEvidenceRepository.findByWorkOrderIdOrderByUploadedAtAsc(wo.getId());
        if (evidence.getEvidenceType() == EvidenceType.BEFORE_REPAIR) {
            String nextBefore = remaining.stream()
                    .filter(e -> e.getEvidenceType() == EvidenceType.BEFORE_REPAIR)
                    .map(RepairEvidence::getImageUrl)
                    .findFirst()
                    .orElse(null);
            wo.setBeforePhotoUrl(nextBefore);
        } else {
            String nextAfter = remaining.stream()
                    .filter(e -> e.getEvidenceType() == EvidenceType.AFTER_REPAIR)
                    .map(RepairEvidence::getImageUrl)
                    .findFirst()
                    .orElse(null);
            wo.setAfterPhotoUrl(nextAfter);
        }
        workOrderRepository.save(wo);
    }

    private RepairEvidenceResponse saveEvidenceRecord(
            String workOrderId,
            EvidenceType evidenceType,
            String imageUrl,
            String description,
            UserAccount technician
    ) {
        TechnicianProfile tech = resolveActiveTechnician(technician);
        WorkOrder wo = findWorkOrderOrThrow(workOrderId);
        if (!tech.getId().equals(wo.getTechnicianId())) {
            throw new UnauthorizedActionException("You are not assigned to work order " + workOrderId + ".");
        }
        if (wo.getStatus() == WorkOrderStatus.RESOLVED) {
            throw new BusinessValidationException("Cannot upload repair evidence to an already resolved work order.");
        }

        Instant now = Instant.now();
        RepairEvidence evidence = RepairEvidence.builder()
                .id("ev-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10))
                .workOrderId(wo.getId())
                .issueId(wo.getReportId())
                .technicianId(tech.getId())
                .technicianName(tech.getName())
                .evidenceType(evidenceType)
                .imageUrl(imageUrl)
                .description(trimToNull(description))
                .uploadedAt(now)
                .build();

        RepairEvidence saved = repairEvidenceRepository.save(evidence);

        if (evidenceType == EvidenceType.BEFORE_REPAIR && !isNonBlank(wo.getBeforePhotoUrl())) {
            wo.setBeforePhotoUrl(imageUrl);
        } else if (evidenceType == EvidenceType.AFTER_REPAIR && !isNonBlank(wo.getAfterPhotoUrl())) {
            wo.setAfterPhotoUrl(imageUrl);
        }
        workOrderRepository.save(wo);

        waterIssueRepository.findById(wo.getReportId()).ifPresent(issue -> {
            issue.setUpdatedAt(now);
            issue.addActivity(ActivityHistoryEntry.builder()
                    .id(newEventId("act"))
                    .timestamp(now)
                    .actorId(technician.getId())
                    .actorName(technician.getFullName())
                    .actorRole(UserRole.TECHNICIAN.name())
                    .actionType(ActionType.EVIDENCE_UPLOADED)
                    .summary((evidenceType == EvidenceType.BEFORE_REPAIR ? "Before-Repair" : "After-Repair")
                            + " photo evidence uploaded")
                    .details(trimToNull(description))
                    .build());
            waterIssueRepository.save(issue);
        });

        return dtoMapper.toRepairEvidenceResponse(saved);
    }

    private void validateResolutionEvidence(WorkOrder wo) {
        List<String> missing = new ArrayList<>();

        long beforeCount = repairEvidenceRepository.countByWorkOrderIdAndEvidenceType(wo.getId(), EvidenceType.BEFORE_REPAIR);
        long afterCount = repairEvidenceRepository.countByWorkOrderIdAndEvidenceType(wo.getId(), EvidenceType.AFTER_REPAIR);

        if (beforeCount == 0 && !isNonBlank(wo.getBeforePhotoUrl())) {
            missing.add("At least one Before-Repair photograph must be uploaded.");
        }
        if (afterCount == 0 && !isNonBlank(wo.getAfterPhotoUrl())) {
            missing.add("At least one After-Repair photograph must be uploaded.");
        }
        if (!isNonBlank(wo.getRepairNotes()) || wo.getRepairNotes().trim().length() < 5) {
            missing.add("Repair description notes (at least 5 characters) are required.");
        }
        if (!isNonBlank(wo.getResolutionNotes()) || wo.getResolutionNotes().trim().length() < 5) {
            missing.add("Completion notes (at least 5 characters) are required.");
        }
        if (wo.getCompletionTimestamp() == null) {
            missing.add("Completion timestamp must be recorded before resolving the work order.");
        }

        if (!missing.isEmpty()) {
            throw new BusinessValidationException(
                    "Work order cannot be marked RESOLVED until all mandatory repair evidence is provided.",
                    missing
            );
        }
    }

    private void enforceWorkOrderReadAccess(WorkOrder wo, UserAccount actor) {
        if (actor.getRole() == UserRole.COORDINATOR) {
            return;
        }
        if (actor.getRole() == UserRole.TECHNICIAN) {
            TechnicianProfile tech = resolveActiveTechnician(actor);
            if (!tech.getId().equals(wo.getTechnicianId())) {
                throw new UnauthorizedActionException("You can only view work orders assigned to your account.");
            }
            return;
        }
        if (actor.getRole() == UserRole.CITIZEN) {
            WaterIssue issue = waterIssueRepository.findById(wo.getReportId())
                    .orElseThrow(() -> new ResourceNotFoundException("Linked report not found: " + wo.getReportId()));
            boolean ownsCanonical = actor.getId().equals(issue.getReporterId());
            boolean ownsDuplicate = waterIssueRepository.findByCanonicalReportId(issue.getId())
                    .stream()
                    .anyMatch(dup -> actor.getId().equals(dup.getReporterId()));
            if (!ownsCanonical && !ownsDuplicate) {
                throw new UnauthorizedActionException("You can only view work orders associated with your own reports.");
            }
        }
    }

    private TechnicianProfile resolveActiveTechnician(UserAccount actor) {
        TechnicianProfile tech = technicianProfileRepository.findByUser_Id(actor.getId())
                .orElseThrow(() -> new UnauthorizedActionException("No technician profile associated with current user."));
        if (!tech.isActive() || !actor.isActive()) {
            throw new UnauthorizedActionException("Your technician account is deactivated. Contact a coordinator.");
        }
        return tech;
    }

    private WorkOrder findWorkOrderOrThrow(String workOrderId) {
        return workOrderRepository.findById(workOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Work order not found with ID: " + workOrderId));
    }

    private IssueStatus mapToIssueStatus(WorkOrderStatus status) {
        return switch (status) {
            case ASSIGNED -> IssueStatus.ASSIGNED;
            case ACCEPTED -> IssueStatus.ACCEPTED;
            case INSPECTING -> IssueStatus.INSPECTING;
            case IN_PROGRESS -> IssueStatus.IN_PROGRESS;
            case RESOLVED -> IssueStatus.RESOLVED;
        };
    }

    private int defaultProgressFor(WorkOrderStatus status) {
        return switch (status) {
            case ASSIGNED -> 0;
            case ACCEPTED -> 15;
            case INSPECTING -> 35;
            case IN_PROGRESS -> 70;
            case RESOLVED -> 100;
        };
    }

    private ActionType resolveActionType(WorkOrderStatus status) {
        return switch (status) {
            case ACCEPTED -> ActionType.STATUS_CHANGED;
            case INSPECTING -> ActionType.INSPECTION_LOGGED;
            case IN_PROGRESS -> ActionType.REPAIR_PROGRESS;
            case RESOLVED -> ActionType.RESOLVED;
            case ASSIGNED -> ActionType.TECHNICIAN_ASSIGNED;
        };
    }

    private String buildProgressSummary(WorkOrderStatus status, WorkOrder wo) {
        return switch (status) {
            case ACCEPTED -> "Technician accepted work order " + wo.getId();
            case INSPECTING -> "Site inspection logged (" + wo.getProgressPercent() + "%)";
            case IN_PROGRESS -> "Repair in progress (" + wo.getProgressPercent() + "%)";
            case RESOLVED -> "Repair completed and verified with before/after evidence";
            case ASSIGNED -> "Work order assigned";
        };
    }

    private boolean isNonBlank(String value) {
        return value != null && !value.trim().isEmpty();
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String newEventId(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
    }
}
