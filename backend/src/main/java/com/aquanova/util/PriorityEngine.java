package com.aquanova.util;

import com.aquanova.enums.AffectedFacility;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.PriorityLevel;
import com.aquanova.enums.ReportedSeverity;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Exact Java port of frontend src/utils/priorityEngine.ts.
 * Produces advisory priority suggestions; only Coordinators finalize or override finalPriority.
 */
@Component
public class PriorityEngine {

    private static final List<String> URGENT_TERMS = List.of(
            "burst", "flood", "gushing", "main", "pressure drop", "collapsed", "roadway"
    );

    @Getter
    @AllArgsConstructor
    public static class PrioritySuggestionResult {
        private final PriorityLevel suggestedPriority;
        private final int score;
        private final List<String> reasons;
    }

    public PrioritySuggestionResult computePrioritySuggestion(
            IssueCategory category,
            ReportedSeverity reportedSeverity,
            AffectedFacility affectedFacility,
            Instant submittedAt,
            String description,
            String photoUrl
    ) {
        int score = 0;
        List<String> reasons = new ArrayList<>();

        // 1. Issue Category weight
        switch (category) {
            case BROKEN_PIPELINE -> {
                score += 40;
                reasons.add("Broken pipeline carries high infrastructure failure and rapid loss risk (+40)");
            }
            case PIPELINE_LEAKAGE -> {
                score += 32;
                reasons.add("Pressurized pipeline leakage requires timely containment (+32)");
            }
            case OVERFLOWING_WATER_TANK -> {
                score += 28;
                reasons.add("Overflowing storage tank indicates continuous bulk water wastage (+28)");
            }
            case WATER_WASTAGE -> {
                score += 18;
                reasons.add("Active public water wastage flagged for field verification (+18)");
            }
            case PUBLIC_TAP_LEAKAGE -> {
                score += 14;
                reasons.add("Public tap leakage typically involves localized valve replacement (+14)");
            }
            default -> {
                score += 10;
                reasons.add("General water loss report baseline weight (+10)");
            }
        }

        // 2. Citizen Reported Severity
        ReportedSeverity severity = reportedSeverity != null ? reportedSeverity : ReportedSeverity.MODERATE;
        switch (severity) {
            case CRITICAL -> {
                score += 30;
                reasons.add("Reporter observed severe flow or street flooding (+30)");
            }
            case MODERATE -> {
                score += 18;
                reasons.add("Reporter observed steady continuous flow (+18)");
            }
            case MINOR -> {
                score += 6;
                reasons.add("Reporter observed slow drip or minor seepage (+6)");
            }
            case UNSURE -> {
                score += 12;
                reasons.add("Unconfirmed severity requires coordinator triage (+12)");
            }
        }

        // 3. Affected Facilities
        AffectedFacility facility = affectedFacility != null ? affectedFacility : AffectedFacility.NONE;
        switch (facility) {
            case HOSPITAL -> {
                score += 28;
                reasons.add("Adjacent to Hospital / Medical Center — critical public health dependency (+28)");
            }
            case SCHOOL -> {
                score += 22;
                reasons.add("Adjacent to School / Campus — high footfall and sanitation impact (+22)");
            }
            case TRANSIT_HUB -> {
                score += 18;
                reasons.add("Near Transit Hub — public safety and commuter disruption risk (+18)");
            }
            case RESIDENTIAL_BLOCK -> {
                score += 14;
                reasons.add("Impacts dense residential water pressure (+14)");
            }
            case PUBLIC_PARK -> {
                score += 8;
                reasons.add("Located within public recreation area (+8)");
            }
            case NONE -> {
                // No extra facility weight
            }
        }

        // 4. Report Age
        Instant safeSubmittedAt = submittedAt != null ? submittedAt : Instant.now();
        double ageHours = Math.max(0.0, Duration.between(safeSubmittedAt, Instant.now()).toMinutes() / 60.0);
        if (ageHours >= 72.0) {
            score += 16;
            reasons.add("Report open for over 72 hours (+16)");
        } else if (ageHours >= 24.0) {
            score += 8;
            reasons.add("Report open for over 24 hours (+8)");
        }

        // 5. Supporting Information
        if (photoUrl != null && !photoUrl.isBlank()) {
            score += 6;
            reasons.add("Photographic evidence attached for rapid verification (+6)");
        }
        String descLower = description != null ? description.toLowerCase() : "";
        boolean hasUrgentTerm = URGENT_TERMS.stream().anyMatch(descLower::contains);
        if (hasUrgentTerm) {
            score += 10;
            reasons.add("Description references high-impact keywords (burst/flood/main) (+10)");
        }

        PriorityLevel suggestedPriority = PriorityLevel.LOW;
        if (score >= 65) {
            suggestedPriority = PriorityLevel.HIGH;
        } else if (score >= 38) {
            suggestedPriority = PriorityLevel.MEDIUM;
        }

        return new PrioritySuggestionResult(suggestedPriority, Math.min(100, score), reasons);
    }
}
