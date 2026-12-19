package com.sample.aquanova.dto;

import java.time.LocalDateTime;

import com.sample.aquanova.models.DuplicateDetectionResult;
import com.sample.aquanova.models.WaterIssue;

public record DuplicateComparisonResponse(
        Long sourceIssueId,
        Long candidateIssueId,
        String candidateTitle,
        String candidateAddress,
        String candidatePriority,
        Double distanceMeters,
        Double gpsScore,
        Double addressScore,
        Double imageScore,
        Double combinedScore,
        Boolean sameCategory,
        Boolean qualifiesAsCandidate,
        LocalDateTime comparedAt,
        String decisionStatus,
        Long canonicalIssueId,
        String decisionReason,
        LocalDateTime acknowledgedAt,
        Long acknowledgedById) {

    public static DuplicateComparisonResponse from(
            DuplicateDetectionResult result) {
        WaterIssue candidate = result.getCandidateIssue();
        return new DuplicateComparisonResponse(
                result.getSourceIssue().getId(),
                candidate.getId(),
                candidate.getTitle(),
                candidate.getAddress(),
                candidate.getPriorityLevel(),
                result.getDistanceMeters(),
                result.getGpsScore(),
                result.getAddressScore(),
                result.getImageScore(),
                result.getCombinedScore(),
                result.getSameCategory(),
                result.getQualifiesAsCandidate(),
                result.getComparedAt(),
                result.getDecisionStatus(),
                result.getCanonicalIssue() == null
                        ? null : result.getCanonicalIssue().getId(),
                result.getDecisionReason(),
                result.getAcknowledgedAt(),
                result.getAcknowledgedBy() == null
                        ? null : result.getAcknowledgedBy().getId());
    }
}
