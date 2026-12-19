package com.aquanova.util;

import com.aquanova.enums.AffectedFacility;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.PriorityLevel;
import com.aquanova.enums.ReportedSeverity;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;

class PriorityEngineTest {

    private final PriorityEngine engine = new PriorityEngine();

    @Test
    void brokenPipelineNearHospitalWithCriticalSeveritySuggestsHighPriority() {
        PriorityEngine.PrioritySuggestionResult result = engine.computePrioritySuggestion(
                IssueCategory.BROKEN_PIPELINE,
                ReportedSeverity.CRITICAL,
                AffectedFacility.HOSPITAL,
                Instant.now(),
                "Burst main flooding street near emergency driveway",
                "/api/v1/files/photo.jpg"
        );

        assertThat(result.getSuggestedPriority()).isEqualTo(PriorityLevel.HIGH);
        assertThat(result.getScore()).isGreaterThanOrEqualTo(65);
        assertThat(result.getReasons()).isNotEmpty();
    }

    @Test
    void minorPublicTapLeakageWithNoFacilitySuggestsLowPriority() {
        PriorityEngine.PrioritySuggestionResult result = engine.computePrioritySuggestion(
                IssueCategory.PUBLIC_TAP_LEAKAGE,
                ReportedSeverity.MINOR,
                AffectedFacility.NONE,
                Instant.now(),
                "Small drip on park fountain knob",
                null
        );

        assertThat(result.getSuggestedPriority()).isEqualTo(PriorityLevel.LOW);
        assertThat(result.getScore()).isLessThan(38);
    }

    @Test
    void agingReportIncreasesPriorityScore() {
        PriorityEngine.PrioritySuggestionResult fresh = engine.computePrioritySuggestion(
                IssueCategory.WATER_WASTAGE,
                ReportedSeverity.MODERATE,
                AffectedFacility.NONE,
                Instant.now(),
                "Median sprinkler leaking",
                null
        );

        PriorityEngine.PrioritySuggestionResult old = engine.computePrioritySuggestion(
                IssueCategory.WATER_WASTAGE,
                ReportedSeverity.MODERATE,
                AffectedFacility.NONE,
                Instant.now().minus(75, ChronoUnit.HOURS),
                "Median sprinkler leaking",
                null
        );

        assertThat(old.getScore()).isEqualTo(fresh.getScore() + 16);
    }
}
