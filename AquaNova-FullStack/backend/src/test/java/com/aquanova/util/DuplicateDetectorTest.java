package com.aquanova.util;

import com.aquanova.entity.WaterIssue;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.IssueStatus;
import com.aquanova.enums.PriorityLevel;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DuplicateDetectorTest {

    private final DuplicateDetector detector = new DuplicateDetector();

    @Test
    void detectsNearbySameCategoryReportAsDuplicateCandidate() {
        WaterIssue primary = WaterIssue.builder()
                .id("AN-2026-1001")
                .category(IssueCategory.BROKEN_PIPELINE)
                .description("Pressurized main seam split near Madison Hospital emergency curb")
                .address("412 Madison Ave")
                .area("Central Civic Plaza")
                .latitude(47.6088)
                .longitude(-122.3279)
                .status(IssueStatus.IN_PROGRESS)
                .suggestedPriority(PriorityLevel.HIGH)
                .finalPriority(PriorityLevel.HIGH)
                .build();

        WaterIssue nearby = WaterIssue.builder()
                .id("AN-2026-1008")
                .category(IssueCategory.BROKEN_PIPELINE)
                .description("Water bubbling from pavement near Madison Hospital curb")
                .address("418 Madison Ave")
                .area("Central Civic Plaza")
                .latitude(47.6089)
                .longitude(-122.3274)
                .status(IssueStatus.SUBMITTED)
                .suggestedPriority(PriorityLevel.HIGH)
                .finalPriority(PriorityLevel.HIGH)
                .build();

        WaterIssue farOtherCategory = WaterIssue.builder()
                .id("AN-2026-9999")
                .category(IssueCategory.PUBLIC_TAP_LEAKAGE)
                .description("Park fountain drip")
                .address("900 Distant Rd")
                .area("Westbrook Heights")
                .latitude(47.7000)
                .longitude(-122.4000)
                .status(IssueStatus.SUBMITTED)
                .suggestedPriority(PriorityLevel.LOW)
                .finalPriority(PriorityLevel.LOW)
                .build();

        List<DuplicateDetector.DuplicateMatch> matches = detector.findDuplicateCandidates(
                nearby,
                List.of(primary, nearby, farOtherCategory)
        );

        assertThat(matches).hasSize(1);
        assertThat(matches.get(0).getCandidateReport().getId()).isEqualTo("AN-2026-1001");
        assertThat(matches.get(0).getSimilarityPercent()).isGreaterThanOrEqualTo(70);
        assertThat(matches.get(0).getDistanceMeters()).isLessThan(80);
    }
}
