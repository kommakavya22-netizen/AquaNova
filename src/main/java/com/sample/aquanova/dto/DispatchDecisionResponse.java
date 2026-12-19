package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import com.sample.aquanova.models.DispatchDecision;

public record DispatchDecisionResponse(
        Long id,
        Long issueId,
        Long workOrderId,
        Long technicianId,
        String technicianName,
        String assignmentMethod,
        Double distanceMeters,
        String decisionReason,
        LocalDateTime decidedAt,
        String dispatchStatus) {

    public static DispatchDecisionResponse from(
            DispatchDecision decision) {
        return new DispatchDecisionResponse(
                decision.getId(),
                decision.getIssue().getId(),
                decision.getWorkOrder() == null
                        ? null : decision.getWorkOrder().getId(),
                decision.getTechnician() == null
                        ? null : decision.getTechnician().getId(),
                decision.getTechnician() == null
                        ? null : decision.getTechnician().getName(),
                decision.getAssignmentMethod(),
                decision.getDistanceMeters(),
                decision.getDecisionReason(),
                decision.getDecidedAt(),
                decision.getDispatchStatus());
    }
}
