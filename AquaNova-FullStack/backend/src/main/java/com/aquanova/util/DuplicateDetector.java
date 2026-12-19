package com.aquanova.util;

import com.aquanova.entity.WaterIssue;
import com.aquanova.enums.IssueStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.stereotype.Component;

import java.util.*;

/**
 * Exact Java port of Haversine distance and duplicate candidate matching from priorityEngine.ts.
 */
@Component
public class DuplicateDetector {

    private static final double EARTH_RADIUS_METERS = 6_371_000.0;
    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "with", "near", "from", "that", "this", "water", "issue", "there", "have", "been"
    );

    @Getter
    @AllArgsConstructor
    public static class DuplicateMatch {
        private final WaterIssue candidateReport;
        private final int similarityPercent;
        private final int distanceMeters;
        private final List<String> matchReasons;
    }

    public int calculateDistanceMeters(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2.0) * Math.sin(dLat / 2.0)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2.0) * Math.sin(dLon / 2.0);
        double c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
        return (int) Math.round(EARTH_RADIUS_METERS * c);
    }

    public List<DuplicateMatch> findDuplicateCandidates(WaterIssue targetReport, List<WaterIssue> allReports) {
        Set<String> targetTokens = tokenizeText(targetReport.getDescription() + " " + targetReport.getAddress());
        List<DuplicateMatch> candidates = new ArrayList<>();

        for (WaterIssue other : allReports) {
            if (other.getId().equals(targetReport.getId())) continue;
            if (other.getStatus() == IssueStatus.RESOLVED) continue;
            if (other.isDuplicate() && targetReport.getId().equals(other.getCanonicalReportId())) continue;

            int distanceMeters = calculateDistanceMeters(
                    targetReport.getLatitude(),
                    targetReport.getLongitude(),
                    other.getLatitude(),
                    other.getLongitude()
            );

            if (distanceMeters > 1500 && !Objects.equals(targetReport.getArea(), other.getArea())) {
                continue;
            }

            int similarity = 0;
            List<String> matchReasons = new ArrayList<>();

            if (other.getCategory() == targetReport.getCategory()) {
                similarity += 34;
                matchReasons.add("Matching issue category");
            }

            if (distanceMeters <= 80) {
                similarity += 42;
                matchReasons.add("Very close coordinates (" + distanceMeters + "m apart)");
            } else if (distanceMeters <= 250) {
                similarity += 32;
                matchReasons.add("Nearby coordinates (" + distanceMeters + "m apart)");
            } else if (distanceMeters <= 600) {
                similarity += 18;
                matchReasons.add("Same neighborhood radius (" + distanceMeters + "m apart)");
            }

            Set<String> otherTokens = tokenizeText(other.getDescription() + " " + other.getAddress());
            int overlapCount = 0;
            for (String tok : targetTokens) {
                if (otherTokens.contains(tok)) {
                    overlapCount += 1;
                }
            }
            Set<String> union = new HashSet<>(targetTokens);
            union.addAll(otherTokens);
            int unionSize = Math.max(1, union.size());
            double jaccard = (double) overlapCount / unionSize;

            if (jaccard >= 0.35) {
                similarity += 24;
                matchReasons.add("High description & street keyword overlap");
            } else if (jaccard >= 0.15) {
                similarity += 14;
                matchReasons.add("Moderate description keyword overlap");
            }

            if (similarity >= 42) {
                candidates.add(new DuplicateMatch(
                        other,
                        Math.min(99, similarity),
                        distanceMeters,
                        matchReasons
                ));
            }
        }

        candidates.sort((a, b) -> Integer.compare(b.getSimilarityPercent(), a.getSimilarityPercent()));
        return candidates;
    }

    private Set<String> tokenizeText(String text) {
        if (text == null || text.isBlank()) return Collections.emptySet();
        String cleaned = text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ");
        String[] parts = cleaned.trim().split("\\s+");
        Set<String> tokens = new HashSet<>();
        for (String w : parts) {
            if (w.length() > 2 && !STOP_WORDS.contains(w)) {
                tokens.add(w);
            }
        }
        return tokens;
    }
}
