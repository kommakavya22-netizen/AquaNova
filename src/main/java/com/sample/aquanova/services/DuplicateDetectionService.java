package com.sample.aquanova.services;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.DuplicateComparisonResponse;
import com.sample.aquanova.dto.DuplicateDecisionRequest;
import com.sample.aquanova.dto.DuplicateGroupRequest;
import com.sample.aquanova.models.DuplicateDetectionResult;
import com.sample.aquanova.models.IssueMedia;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.DuplicateDetectionResultRepository;
import com.sample.aquanova.repo.IssueMediaRepository;
import com.sample.aquanova.repo.IssueRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class DuplicateDetectionService {

    private final IssueRepository issueRepository;
    private final IssueMediaRepository mediaRepository;
    private final ImageSimilarityService imageService;
    private final LocationVerificationService locationService;
    private final DuplicateDetectionResultRepository resultRepository;
    private final DuplicateGroupingService groupingService;
    private final CurrentUserService currentUserService;

    private static final double MAX_DISTANCE = 100.0;
    private static final double MIN_SCORE = 60.0;

    public DuplicateDetectionService(
            IssueRepository issueRepository,
            IssueMediaRepository mediaRepository,
            ImageSimilarityService imageService,
            LocationVerificationService locationService,
            DuplicateDetectionResultRepository resultRepository,
            DuplicateGroupingService groupingService,
            CurrentUserService currentUserService) {

        this.issueRepository = issueRepository;
        this.mediaRepository = mediaRepository;
        this.imageService = imageService;
        this.locationService = locationService;
        this.resultRepository = resultRepository;
        this.groupingService = groupingService;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public List<WaterIssue> findPossibleDuplicates(
            WaterIssue newIssue) {

        List<DuplicateCandidate> candidates =
                new ArrayList<>();

        if (newIssue.getLatitude() == null
                || newIssue.getLongitude() == null) {

            return new ArrayList<>();
        }

        List<IssueMedia> newImages =
                mediaRepository.findByIssueAndEvidenceType(
                        newIssue, "REPORT");
        List<DuplicateDetectionResult> comparisons =
                new ArrayList<>();
        LocalDateTime comparedAt = LocalDateTime.now();

        for (WaterIssue existing :
                issueRepository.findAll()) {

            if (existing.getId().equals(newIssue.getId())) {
                continue;
            }

            if ("CLOSED".equals(existing.getStatus())
                    || existing.getCanonicalIssue() != null) {
                continue;
            }

            if (existing.getLatitude() == null
                    || existing.getLongitude() == null) {
                continue;
            }

            double distance =
                    locationService.calculateDistance(
                        newIssue.getLatitude(),
                        newIssue.getLongitude(),
                        existing.getLatitude(),
                        existing.getLongitude());

            if (!Double.isFinite(distance)
                    || distance > MAX_DISTANCE) {
                continue;
            }

            double gpsScore =
                    Math.max(0,
                        100 - (distance / MAX_DISTANCE) * 100);

            double addressScore =
                    calculateAddressSimilarity(
                        newIssue.getAddress(),
                        existing.getAddress());

            List<IssueMedia> existingImages =
                    mediaRepository.findByIssueAndEvidenceType(
                            existing, "REPORT");

            double imageScore =
                    calculateImageSimilarity(
                        newImages, existingImages);

            double score;

            if (imageScore >= 0) {

                score = gpsScore * 0.40
                        + addressScore * 0.25
                        + imageScore * 0.35;

            } else {

                // Normalize available weights
                // when photographs are missing.

                score = (gpsScore * 0.40
                        + addressScore * 0.25) / 0.65;
            }

            boolean sameCategory =
                    newIssue.getCategory() != null
                    && newIssue.getCategory()
                        .equalsIgnoreCase(
                            existing.getCategory());

            boolean qualifies = score >= MIN_SCORE
                    && (sameCategory || imageScore >= 85);
            DuplicateDetectionResult result = resultRepository
                    .findBySourceIssueAndCandidateIssue(
                            newIssue, existing)
                    .orElseGet(DuplicateDetectionResult::new);
            result.setSourceIssue(newIssue);
            result.setCandidateIssue(existing);
            result.setDistanceMeters(distance);
            result.setGpsScore(gpsScore);
            result.setAddressScore(addressScore);
            result.setImageScore(imageScore < 0 ? null : imageScore);
            result.setCombinedScore(score);
            result.setSameCategory(sameCategory);
            result.setQualifiesAsCandidate(qualifies);
            if (result.getDecisionStatus() == null
                    || "PENDING_REVIEW".equals(
                            result.getDecisionStatus())
                    || "NOT_DUPLICATE".equals(
                            result.getDecisionStatus())) {
                result.setDecisionStatus(
                        qualifies ? "PENDING_REVIEW"
                                : "NOT_DUPLICATE");
            }
            result.setComparedAt(comparedAt);
            comparisons.add(result);

            if (qualifies) {

                candidates.add(
                        new DuplicateCandidate(
                            existing, score));
            }
        }

        resultRepository.saveAll(comparisons);
        return candidates.stream()
                .sorted(Comparator.comparingDouble(
                        DuplicateCandidate::score)
                        .reversed())
                .map(DuplicateCandidate::issue)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DuplicateComparisonResponse> getComparisons(
            Long sourceIssueId) {
        return resultRepository
                .findBySourceIssue_IdOrderByCombinedScoreDesc(
                        sourceIssueId)
                .stream()
                .map(DuplicateComparisonResponse::from)
                .toList();
    }

    @Transactional
    public DuplicateComparisonResponse acknowledgeComparison(
            Long comparisonId, DuplicateDecisionRequest request) {
        currentUserService.requireRole("COORDINATOR");
        DuplicateDetectionResult result = resultRepository
                .findById(comparisonId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Duplicate comparison not found"));
        String decision = request.decisionStatus();
        if ("CONFIRMED_DUPLICATE".equals(decision)) {
            Long canonicalId = request.canonicalIssueId();
            if (canonicalId == null
                    || (!canonicalId.equals(
                            result.getSourceIssue().getId())
                        && !canonicalId.equals(
                            result.getCandidateIssue().getId()))) {
                throw new IllegalArgumentException(
                        "Canonical issue must be one of the compared reports");
            }
            DuplicateGroupRequest group = new DuplicateGroupRequest();
            group.setCanonicalIssueId(canonicalId);
            group.setDuplicateIssueId(
                    canonicalId.equals(result.getSourceIssue().getId())
                            ? result.getCandidateIssue().getId()
                            : result.getSourceIssue().getId());
            groupingService.groupDuplicate(group);
            result.setCanonicalIssue(
                    canonicalId.equals(result.getSourceIssue().getId())
                            ? result.getSourceIssue()
                            : result.getCandidateIssue());
        } else if ("KEPT_SEPARATE".equals(decision)) {
            if (result.getCanonicalIssue() != null
                    || "CONFIRMED_DUPLICATE".equals(
                            result.getDecisionStatus())) {
                throw new IllegalStateException(
                        "A grouped duplicate cannot be marked separate");
            }
            result.setCanonicalIssue(null);
        } else {
            throw new IllegalArgumentException(
                    "Unsupported duplicate decision");
        }
        result.setDecisionStatus(decision);
        result.setDecisionReason(request.decisionReason().trim());
        result.setAcknowledgedBy(currentUserService.getCurrentUser());
        result.setAcknowledgedAt(LocalDateTime.now());
        return DuplicateComparisonResponse.from(
                resultRepository.save(result));
    }

    private double calculateAddressSimilarity(
            String first, String second) {

        if (first == null || second == null) {
            return 0;
        }

        String a = normalizeAddress(first);
        String b = normalizeAddress(second);

        if (a.isBlank() || b.isBlank()) {
            return 0;
        }

        if (a.equals(b)) {
            return 100;
        }

        Set<String> firstWords =
                new HashSet<>(List.of(a.split("\\s+")));

        Set<String> secondWords =
                new HashSet<>(List.of(b.split("\\s+")));

        Set<String> intersection =
                new HashSet<>(firstWords);

        intersection.retainAll(secondWords);

        Set<String> union =
                new HashSet<>(firstWords);

        union.addAll(secondWords);

        return intersection.size()
                * 100.0 / union.size();
    }

    private String normalizeAddress(String address) {

        return address.toLowerCase(Locale.ROOT)
                .replaceAll("[^\\p{L}\\p{N}\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private double calculateImageSimilarity(
            List<IssueMedia> firstImages,
            List<IssueMedia> secondImages) {

        double bestScore = -1;

        for (IssueMedia first : firstImages) {

            for (IssueMedia second : secondImages) {

                double similarity =
                        imageService.compareImages(first, second);

                bestScore =
                        Math.max(bestScore, similarity);
            }
        }

        return bestScore;
    }

    private record DuplicateCandidate(
            WaterIssue issue,
            double score) {
    }
}