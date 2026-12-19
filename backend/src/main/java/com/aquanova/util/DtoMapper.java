package com.aquanova.util;

import com.aquanova.dto.response.*;
import com.aquanova.entity.*;
import com.aquanova.enums.ActionType;
import com.aquanova.enums.UserRole;
import org.springframework.stereotype.Component;

import java.util.Collections;
import java.util.List;

@Component
public class DtoMapper {

    public UserResponse toUserResponse(UserAccount user) {
        return UserResponse.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole())
                .phone(user.getPhone())
                .area(user.getArea())
                .title(user.getTitle())
                .active(user.isActive())
                .build();
    }

    public TechnicianResponse toTechnicianResponse(
            TechnicianProfile tech,
            long assignedOrdersCount,
            long activeJobsCount,
            long completedJobsCount
    ) {
        return TechnicianResponse.builder()
                .id(tech.getId())
                .userId(tech.getUser() != null ? tech.getUser().getId() : null)
                .name(tech.getName())
                .fullName(tech.getName())
                .email(tech.getEmail())
                .phone(tech.getPhone())
                .assignedArea(tech.getAssignedArea())
                .area(tech.getAssignedArea())
                .specialization(tech.getSpecialization())
                .specialty(tech.getSpecialization())
                .availabilityStatus(tech.getAvailabilityStatus())
                .availability(tech.getAvailabilityStatus())
                .active(tech.isActive())
                .maxConcurrentJobs(tech.getMaxConcurrentJobs())
                .assignedOrdersCount(assignedOrdersCount)
                .activeJobsCount(activeJobsCount)
                .completedJobsCount(completedJobsCount)
                .createdAt(tech.getCreatedAt())
                .build();
    }

    public WaterIssueResponse toWaterIssueResponse(WaterIssue issue, UserRole viewerRole) {
        boolean isCoordinator = viewerRole == UserRole.COORDINATOR;
        boolean isPublic = viewerRole == null;

        WaterIssueResponse.CitizenFeedbackResponse feedbackDto = null;
        if (issue.getFeedback() != null && issue.getFeedback().getRating() != null) {
            feedbackDto = WaterIssueResponse.CitizenFeedbackResponse.builder()
                    .rating(issue.getFeedback().getRating())
                    .comment(issue.getFeedback().getComment())
                    .satisfactionStatus(issue.getFeedback().getSatisfactionStatus())
                    .submittedAt(issue.getFeedback().getSubmittedAt())
                    .build();
        }

        List<WaterIssueResponse.ReopenRequestResponse> reopenDtos = issue.getReopenHistory() == null
                ? Collections.emptyList()
                : issue.getReopenHistory().stream()
                .map(r -> WaterIssueResponse.ReopenRequestResponse.builder()
                        .id(r.getId())
                        .requestedAt(r.getRequestedAt())
                        .requestedBy(isPublic ? "Reporter" : r.getRequestedBy())
                        .reason(r.getReason())
                        .build())
                .toList();

        List<WaterIssueResponse.ActivityHistoryResponse> activityDtos = issue.getActivityHistory() == null
                ? Collections.emptyList()
                : issue.getActivityHistory().stream()
                .map(a -> WaterIssueResponse.ActivityHistoryResponse.builder()
                        .id(a.getId())
                        .reportId(issue.getId())
                        .timestamp(a.getTimestamp())
                        .actorId(a.getActorId())
                        .actorName(isPublic && "CITIZEN".equals(a.getActorRole()) ? "Citizen Reporter" : a.getActorName())
                        .actorRole(a.getActorRole())
                        .actionType(a.getActionType())
                        .summary(a.getSummary())
                        .details(!isCoordinator && a.getActionType() == ActionType.PRIORITY_UPDATED ? null : a.getDetails())
                        .previousValue(a.getPreviousValue())
                        .newValue(a.getNewValue())
                        .build())
                .toList();

        return WaterIssueResponse.builder()
                .id(issue.getId())
                .category(issue.getCategory())
                .description(issue.getDescription())
                .area(issue.getArea())
                .address(issue.getAddress())
                .latitude(issue.getLatitude())
                .longitude(issue.getLongitude())
                .affectedFacility(issue.getAffectedFacility())
                .reportedSeverity(issue.getReportedSeverity())
                .observedDate(issue.getObservedDate())
                .observedTime(issue.getObservedTime())
                .photoUrl(issue.getPhotoUrl())
                .reporterId(isPublic ? null : issue.getReporterId())
                .reporterName(isPublic ? "Community Reporter" : issue.getReporterName())
                .reporterEmail(isCoordinator ? issue.getReporterEmail() : null)
                .reporterPhone(isCoordinator || viewerRole == UserRole.TECHNICIAN ? issue.getReporterPhone() : null)
                .submittedAt(issue.getSubmittedAt())
                .updatedAt(issue.getUpdatedAt())
                .suggestedPriority(issue.getSuggestedPriority())
                .suggestedPriorityScore(issue.getSuggestedPriorityScore())
                .suggestedPriorityReasons(issue.getSuggestedPriorityReasons() != null
                        ? List.copyOf(issue.getSuggestedPriorityReasons())
                        : Collections.emptyList())
                .finalPriority(issue.getFinalPriority())
                .priorityOverridden(issue.isPriorityOverridden())
                .priorityOverrideReason(isCoordinator ? issue.getPriorityOverrideReason() : null)
                .status(issue.getStatus())
                .coordinatorNotes(isCoordinator ? issue.getCoordinatorNotes() : null)
                .assignedTechnicianId(issue.getAssignedTechnicianId())
                .assignedTechnicianName(issue.getAssignedTechnicianName())
                .workOrderId(issue.getWorkOrderId())
                .duplicate(issue.isDuplicate())
                .canonicalReportId(issue.getCanonicalReportId())
                .linkedDuplicateIds(issue.getLinkedDuplicateIds() != null
                        ? List.copyOf(issue.getLinkedDuplicateIds())
                        : Collections.emptyList())
                .reopenCount(issue.getReopenCount())
                .reopenHistory(reopenDtos)
                .feedback(feedbackDto)
                .activityHistory(activityDtos)
                .build();
    }

    public WorkOrderResponse toWorkOrderResponse(WorkOrder wo) {
        List<WorkOrderResponse.AssignmentRecordResponse> history = wo.getAssignmentHistory() == null
                ? Collections.emptyList()
                : wo.getAssignmentHistory().stream()
                .map(h -> WorkOrderResponse.AssignmentRecordResponse.builder()
                        .id(h.getId())
                        .technicianId(h.getTechnicianId())
                        .technicianName(h.getTechnicianName())
                        .assignedBy(h.getAssignedBy())
                        .assignedAt(h.getAssignedAt())
                        .targetCompletionDate(h.getTargetCompletionDate())
                        .note(h.getNote())
                        .build())
                .toList();

        return WorkOrderResponse.builder()
                .id(wo.getId())
                .reportId(wo.getReportId())
                .technicianId(wo.getTechnicianId())
                .technicianName(wo.getTechnicianName())
                .assignedById(wo.getAssignedById())
                .assignedByName(wo.getAssignedByName())
                .assignedAt(wo.getAssignedAt())
                .targetCompletionDate(wo.getTargetCompletionDate())
                .status(wo.getStatus())
                .progressPercent(wo.getProgressPercent())
                .inspectionNotes(wo.getInspectionNotes())
                .repairNotes(wo.getRepairNotes())
                .materialsUsed(wo.getMaterialsUsed())
                .resolutionNotes(wo.getResolutionNotes())
                .completionTimestamp(wo.getCompletionTimestamp())
                .beforePhotoUrl(wo.getBeforePhotoUrl())
                .afterPhotoUrl(wo.getAfterPhotoUrl())
                .acceptedAt(wo.getAcceptedAt())
                .startedAt(wo.getStartedAt())
                .completedAt(wo.getCompletedAt())
                .assignmentHistory(history)
                .build();
    }

    public RepairEvidenceResponse toRepairEvidenceResponse(RepairEvidence evidence) {
        return RepairEvidenceResponse.builder()
                .id(evidence.getId())
                .workOrderId(evidence.getWorkOrderId())
                .issueId(evidence.getIssueId())
                .technicianId(evidence.getTechnicianId())
                .technicianName(evidence.getTechnicianName())
                .evidenceType(evidence.getEvidenceType())
                .imageUrl(evidence.getImageUrl())
                .description(evidence.getDescription())
                .uploadedAt(evidence.getUploadedAt())
                .build();
    }

    public NotificationResponse toNotificationResponse(NotificationItem item) {
        return NotificationResponse.builder()
                .id(item.getId())
                .targetRole(item.getTargetRole())
                .targetUserId(item.getTargetUserId())
                .reportId(item.getReportId())
                .title(item.getTitle())
                .message(item.getMessage())
                .createdAt(item.getCreatedAt())
                .readFlag(item.isReadFlag())
                .level(item.getLevel())
                .build();
    }
}
