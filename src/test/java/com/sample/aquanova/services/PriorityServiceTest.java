package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.sample.aquanova.models.WaterIssue;

class PriorityServiceTest {

    private final PriorityService priorityService =
            new PriorityService();
    private final LocalDateTime now =
            LocalDateTime.of(2026, 12, 18, 12, 0);

    @Test
    void appliesAllMaximumComponentScoresAndClampsAtOneHundred() {
        WaterIssue issue = issue(
                "broken PIPE", "Major leakage and flooding",
                "City Hospital", now.minusHours(96), "OPEN");

        priorityService.calculatePriority(issue, 8, now);

        assertEquals(30, issue.getCategoryScore());
        assertEquals(25, issue.getDescriptionSeverityScore());
        assertEquals(20, issue.getLocationSensitivityScore());
        assertEquals(15, issue.getTimeElapsedScore());
        assertEquals(10, issue.getConfirmedDuplicateScore());
        assertEquals(100, issue.getPriorityScore());
        assertEquals("HIGH", issue.getPriorityLevel());
    }

    @Test
    void normalizesCurrentAndLegacyCategoryNames() {
        List<String> categories = List.of(
                "Broken Pipeline", "PIPE LEAKAGE",
                "Overflowing Water Tank", "Public Tap Leakage",
                "Water Wastage", "Unrecognized legacy type");
        List<Integer> expected = List.of(30, 25, 20, 15, 10, 5);

        for (int index = 0; index < categories.size(); index++) {
            WaterIssue issue = issue(
                    categories.get(index), "", "", now, "OPEN");
            priorityService.calculatePriority(issue, 0, now);
            assertEquals(expected.get(index), issue.getCategoryScore());
        }
    }

    @Test
    void usesHighestPositiveSeverityWithoutCountingNegatedPhrases() {
        WaterIssue severe = issue(
                "Other", "Heavy water flow, but not flooding; dripping",
                "", now, "OPEN");
        priorityService.calculatePriority(severe, 0, now);
        assertEquals(25, severe.getDescriptionSeverityScore());
        assertEquals("SEVERE", severe.getInferredSeverity());

        WaterIssue minor = issue(
                "Other", "No flooding or burst pipe; small leakage",
                "", now, "OPEN");
        priorityService.calculatePriority(minor, 0, now);
        assertEquals(5, minor.getDescriptionSeverityScore());
        assertEquals("MINOR", minor.getInferredSeverity());

        WaterIssue resolvedCondition = issue(
                "Other", "Flooding was observed earlier; no flooding now",
                "", now, "OPEN");
        priorityService.calculatePriority(resolvedCondition, 0, now);
        assertEquals(0, resolvedCondition.getDescriptionSeverityScore());
        assertEquals("INSUFFICIENT",
                resolvedCondition.getInferredSeverity());
    }

    @Test
    void appliesExactElapsedTimeThresholds() {
        long[] elapsedHours = { 5, 6, 23, 24, 71, 72 };
        int[] expectedScores = { 0, 5, 5, 10, 10, 15 };

        for (int index = 0; index < elapsedHours.length; index++) {
            WaterIssue issue = issue(
                    "Other", "", "",
                    now.minusHours(elapsedHours[index]), "OPEN");
            priorityService.calculatePriority(issue, 0, now);
            assertEquals(expectedScores[index],
                    issue.getTimeElapsedScore());
        }
    }

    @Test
    void addsTwoPointsPerConfirmedDuplicateAndCapsAtTen() {
        int[] counts = { 0, 1, 4, 5, 20 };
        int[] expectedScores = { 0, 2, 8, 10, 10 };

        for (int index = 0; index < counts.length; index++) {
            WaterIssue issue = issue(
                    "Other", "", "", now, "OPEN");
            priorityService.calculatePriority(
                    issue, counts[index], now);
            assertEquals(expectedScores[index],
                    issue.getConfirmedDuplicateScore());
            assertEquals(counts[index],
                    issue.getConfirmedDuplicateCount());
        }
    }

    @Test
    void estimatesAddressSensitivityAndDoesNotClaimVerifiedProximity() {
        WaterIssue issue = issue(
                "Other", "", "Central School Road", now, "OPEN");

        priorityService.calculatePriority(issue, 0, now);

        assertEquals(15, issue.getLocationSensitivityScore());
        assertTrue(issue.getLocationSensitivityEstimated());
        assertTrue(issue.getPriorityReason()
                .contains("not a verified proximity check"));
    }

    @Test
    void workflowStatusDoesNotInfluencePriority() {
        WaterIssue open = issue(
                "Pipeline Leakage", "Continuous leakage",
                "Residential area", now.minusHours(24), "OPEN");
        WaterIssue assigned = issue(
                "Pipeline Leakage", "Continuous leakage",
                "Residential area", now.minusHours(24), "ASSIGNED");
        WaterIssue pendingVerification = issue(
                "Pipeline Leakage", "Continuous leakage",
                "Residential area", now.minusHours(24),
                "PENDING_VERIFICATION");

        priorityService.calculatePriority(open, 2, now);
        priorityService.calculatePriority(assigned, 2, now);
        priorityService.calculatePriority(
                pendingVerification, 2, now);

        assertEquals(open.getPriorityScore(),
                assigned.getPriorityScore());
        assertEquals(open.getPriorityScore(),
                pendingVerification.getPriorityScore());
        assertEquals(open.getPriorityLevel(),
                assigned.getPriorityLevel());
        assertEquals(open.getPriorityLevel(),
                pendingVerification.getPriorityLevel());
    }

    @Test
    void appliesLowMediumAndHighThresholdBoundaries() {
        WaterIssue low = issue(
                "Broken Pipeline", "Dripping", "", now, "OPEN");
        priorityService.calculatePriority(low, 2, now);
        assertEquals(39, low.getPriorityScore());
        assertEquals("LOW", low.getPriorityLevel());

        WaterIssue medium = issue(
                "Broken Pipeline", "Dripping", "",
                now.minusHours(6), "OPEN");
        priorityService.calculatePriority(medium, 0, now);
        assertEquals(40, medium.getPriorityScore());
        assertEquals("MEDIUM", medium.getPriorityLevel());

        WaterIssue upperMedium = issue(
                "Broken Pipeline", "Burst pipe",
                "Residential area", now, "OPEN");
        priorityService.calculatePriority(upperMedium, 2, now);
        assertEquals(69, upperMedium.getPriorityScore());
        assertEquals("MEDIUM", upperMedium.getPriorityLevel());

        WaterIssue high = issue(
                "Broken Pipeline", "Burst pipe",
                "Residential area", now.minusHours(6), "OPEN");
        priorityService.calculatePriority(high, 0, now);
        assertEquals(70, high.getPriorityScore());
        assertEquals("HIGH", high.getPriorityLevel());
    }

    @Test
    void ignoresLegacyManualSeverityImpactAndEmergencyFields() {
        WaterIssue issue = issue(
                "Other", "", "", now, "OPEN");
        issue.setSeverity("HIGH");
        issue.setLocationImpact("HIGH");
        issue.setEmergency(true);

        priorityService.calculatePriority(issue, 0, now);

        assertEquals(5, issue.getPriorityScore());
        assertEquals("LOW", issue.getPriorityLevel());
        assertEquals("INSUFFICIENT", issue.getInferredSeverity());
    }

    @Test
    void persistsTimestampForFirstMaterialPriorityCalculation() {
        WaterIssue issue = issue(
                "Pipeline Leakage", "Continuous leakage",
                "Residential area", now.minusHours(24), "OPEN");

        assertTrue(priorityService.calculatePriority(issue, 0, now));
        assertEquals(now, issue.getPriorityCalculatedAt());
    }

    private WaterIssue issue(
            String category,
            String description,
            String address,
            LocalDateTime reportedAt,
            String status) {

        WaterIssue issue = new WaterIssue();
        issue.setCategory(category);
        issue.setDescription(description);
        issue.setAddress(address);
        issue.setReportedAt(reportedAt);
        issue.setStatus(status);
        return issue;
    }
}
