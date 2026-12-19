package com.sample.aquanova.services;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.sample.aquanova.models.WaterIssue;

@Service
public class PriorityService {

    private static final List<String> SEVERE_INDICATORS = List.of(
            "major leakage", "heavy water flow", "burst pipe",
            "burst pipeline", "flooding", "road submerged",
            "uncontrolled water flow", "uncontrolled leakage",
            "large leak", "severe leak");

    private static final List<String> MODERATE_INDICATORS = List.of(
            "continuous leakage", "continuous leak",
            "steady water flow", "steady leak", "constant leak");

    private static final List<String> MINOR_INDICATORS = List.of(
            "dripping", "small leakage", "small leak",
            "minor leakage", "minor leak");

    private static final Pattern NEGATION =
            Pattern.compile("(?:\\bnot|\\bno|\\bnever|\\bwithout|\\bn't)"
                    + "(?:\\s+\\w+){0,3}\\s*$");

    public boolean recalculatePriority(
            WaterIssue issue,
            int linkedDuplicateCount) {

        return calculatePriority(
                issue, linkedDuplicateCount, LocalDateTime.now());
    }

    public boolean calculatePriority(
            WaterIssue issue,
            int linkedDuplicateCount,
            LocalDateTime now) {

        int categoryScore = categoryScore(issue.getCategory());
        Severity severity = inferSeverity(issue.getDescription());
        LocationSensitivity location =
                estimateLocationSensitivity(
                        issue.getAddress(), issue.getLandmark());
        long elapsedHours = elapsedHours(issue.getReportedAt(), now);
        int timeScore = timeScore(elapsedHours);
        int duplicateCount = Math.max(0, linkedDuplicateCount);
        int duplicateScore = duplicateCount >= 5
                ? 10 : duplicateCount * 2;
        int total = Math.min(100,
                categoryScore + severity.score() + location.score()
                        + timeScore + duplicateScore);
        String level = total >= 70 ? "HIGH"
                : total >= 40 ? "MEDIUM" : "LOW";
        String explanation = explanation(
                issue, categoryScore, severity, location, elapsedHours,
                timeScore, duplicateCount, duplicateScore, total, level);

        boolean changed = !Objects.equals(
                issue.getCategoryScore(), categoryScore)
                || !Objects.equals(
                        issue.getDescriptionSeverityScore(),
                        severity.score())
                || !Objects.equals(
                        issue.getLocationSensitivityScore(),
                        location.score())
                || !Objects.equals(
                        issue.getTimeElapsedScore(), timeScore)
                || !Objects.equals(
                        issue.getConfirmedDuplicateScore(),
                        duplicateScore)
                || !Objects.equals(
                        issue.getConfirmedDuplicateCount(),
                        duplicateCount)
                || !Objects.equals(
                        issue.getInferredSeverity(), severity.label())
                || !Objects.equals(
                        issue.getLocationSensitivity(),
                        location.label())
                || !Boolean.TRUE.equals(
                        issue.getLocationSensitivityEstimated())
                || !Objects.equals(issue.getPriorityScore(), total)
                || !Objects.equals(issue.getPriorityLevel(), level)
                || !Objects.equals(issue.getPriorityReason(), explanation)
                || issue.getPriorityCalculatedAt() == null;

        issue.setCategoryScore(categoryScore);
        issue.setDescriptionSeverityScore(severity.score());
        issue.setLocationSensitivityScore(location.score());
        issue.setTimeElapsedScore(timeScore);
        issue.setConfirmedDuplicateScore(duplicateScore);
        issue.setConfirmedDuplicateCount(duplicateCount);
        issue.setInferredSeverity(severity.label());
        issue.setLocationSensitivity(location.label());
        issue.setLocationSensitivityEstimated(true);
        issue.setPriorityScore(total);
        issue.setPriorityLevel(level);
        issue.setPriorityReason(explanation);
        if (changed) {
            issue.setPriorityCalculatedAt(now);
        }
        return changed;
    }

    private int categoryScore(String category) {
        String normalized = normalizeText(category);
        if (matchesAny(normalized, "broken pipeline", "broken pipe",
                "broken water pipe", "burst pipeline", "burst pipe",
                "pipe burst", "pipeline break", "pipe break")) {
            return 30;
        }
        if (matchesAny(normalized, "public tap leakage",
                "public tap leak", "tap leakage", "tap leak")) {
            return 15;
        }
        if (matchesAny(normalized, "overflowing water tank",
                "overflow water tank", "overflowing tank",
                "water tank overflow", "tank overflow")) {
            return 20;
        }
        if (matchesAny(normalized, "pipeline leakage",
                "pipeline leak", "water pipeline leak",
                "pipe leakage", "pipe leak", "water leakage",
                "water leak", "leakage in pipeline", "leaking pipe",
                "leakage")) {
            return 25;
        }
        if (matchesAny(normalized, "minor water wastage",
                "water wastage", "water waste", "minor wastage")) {
            return 10;
        }
        return 5;
    }

    private Severity inferSeverity(String description) {
        String normalized = normalizeText(description);
        if (hasPositiveIndicator(normalized, SEVERE_INDICATORS)) {
            return new Severity(25, "SEVERE");
        }
        if (hasPositiveIndicator(normalized, MODERATE_INDICATORS)) {
            return new Severity(15, "MODERATE");
        }
        if (hasPositiveIndicator(normalized, MINOR_INDICATORS)) {
            return new Severity(5, "MINOR");
        }
        return new Severity(0, "INSUFFICIENT");
    }

    private LocationSensitivity estimateLocationSensitivity(
            String address, String landmark) {

        String normalized = normalizeText(
                (address == null ? "" : address) + " "
                        + (landmark == null ? "" : landmark));
        if (matchesAny(normalized, "hospital", "medical center",
                "medical centre", "critical facility",
                "emergency ward")) {
            return new LocationSensitivity(20, "CRITICAL_FACILITY");
        }
        if (matchesAny(normalized, "school", "college",
                "public facility", "community center",
                "community centre", "fire station", "police station",
                "railway station", "bus station",
                "government office")) {
            return new LocationSensitivity(15, "PUBLIC_FACILITY");
        }
        if (matchesAny(normalized, "residential area",
                "residential", "housing colony", "apartments",
                "apartment complex", "housing society")) {
            return new LocationSensitivity(10, "RESIDENTIAL");
        }
        return new LocationSensitivity(0, "UNKNOWN");
    }

    private boolean hasPositiveIndicator(
            String text, List<String> indicators) {

        for (String indicator : indicators) {
            Pattern phrase = Pattern.compile(
                    "(?<!\\w)" + Pattern.quote(indicator) + "(?!\\w)");
            var matcher = phrase.matcher(text);
            boolean found = false;
            boolean latestMentionNegated = false;
            while (matcher.find()) {
                String prefix = text.substring(
                        Math.max(0, matcher.start() - 40), matcher.start());
                found = true;
                latestMentionNegated = NEGATION.matcher(prefix).find();
            }
            if (found && !latestMentionNegated) {
                return true;
            }
        }
        return false;
    }

    private boolean matchesAny(String normalized, String... phrases) {
        for (String phrase : phrases) {
            if (Pattern.compile("(?<!\\w)" + Pattern.quote(phrase)
                    + "(?!\\w)").matcher(normalized).find()) {
                return true;
            }
        }
        return false;
    }

    private String normalizeText(String value) {
        if (value == null) {
            return "";
        }
        String expanded = value.toLowerCase(Locale.ROOT)
                .replaceAll("\\b(?:is|was|were|are|do|does|did|have|has|had|can|could|would|should|will|must)n['’]t\\b",
                        " not ");
        return expanded.trim()
                .replaceAll("[^a-z0-9]+", " ").trim();
    }

    private long elapsedHours(LocalDateTime reportedAt, LocalDateTime now) {
        if (reportedAt == null || now == null) {
            return 0;
        }
        return Math.max(0, Duration.between(reportedAt, now).toHours());
    }

    private int timeScore(long elapsedHours) {
        if (elapsedHours < 6) {
            return 0;
        }
        if (elapsedHours < 24) {
            return 5;
        }
        if (elapsedHours < 72) {
            return 10;
        }
        return 15;
    }

    private String explanation(
            WaterIssue issue,
            int categoryScore,
            Severity severity,
            LocationSensitivity location,
            long elapsedHours,
            int timeScore,
            int duplicateCount,
            int duplicateScore,
            int total,
            String level) {

        String category = issue.getCategory() == null
                || issue.getCategory().isBlank()
                        ? "Other" : issue.getCategory();
        return String.format(
                Locale.ROOT,
                "Category %d/30 (%s); description severity %d/25 "
                        + "(%s); location sensitivity %d/20 (%s, "
                        + "estimated from address/landmark keywords; not a "
                        + "verified proximity check); waiting time %d/15 "
                        + "(%s); confirmed duplicate reports %d/10 "
                        + "(%d linked); total %d/100 (%s).",
                categoryScore, category, severity.score(),
                severity.label().toLowerCase(Locale.ROOT),
                location.score(), location.label().toLowerCase(
                        Locale.ROOT).replace('_', ' '),
                timeScore, elapsedPeriod(elapsedHours), duplicateScore,
                duplicateCount, total, level);
    }

    private String elapsedPeriod(long elapsedHours) {
        if (elapsedHours < 6) {
            return "less than 6 hours";
        }
        if (elapsedHours < 24) {
            return "6 to less than 24 hours";
        }
        if (elapsedHours < 72) {
            return "24 to less than 72 hours";
        }
        return "72 hours or more";
    }

    private record Severity(int score, String label) {}

    private record LocationSensitivity(int score, String label) {}
}
