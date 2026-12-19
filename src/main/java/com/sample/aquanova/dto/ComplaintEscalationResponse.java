package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import com.sample.aquanova.models.ComplaintEscalation;

public record ComplaintEscalationResponse(
        Long id,
        Long feedbackId,
        Long issueId,
        Long previousWorkOrderId,
        Long reassignmentWorkOrderId,
        String reason,
        String status,
        LocalDateTime openedAt,
        LocalDateTime reassignedAt,
        LocalDateTime resolvedAt) {

    public static ComplaintEscalationResponse from(
            ComplaintEscalation escalation) {
        return new ComplaintEscalationResponse(
                escalation.getId(),
                escalation.getFeedback().getId(),
                escalation.getIssue().getId(),
                escalation.getPreviousWorkOrder() == null
                        ? null : escalation.getPreviousWorkOrder().getId(),
                escalation.getReassignmentWorkOrder() == null
                        ? null : escalation.getReassignmentWorkOrder().getId(),
                escalation.getReason(),
                escalation.getStatus(),
                escalation.getOpenedAt(),
                escalation.getReassignedAt(),
                escalation.getResolvedAt());
    }
}
