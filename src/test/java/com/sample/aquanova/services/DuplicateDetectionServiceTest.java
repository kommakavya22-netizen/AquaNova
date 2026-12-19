package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.ArrayList;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.sample.aquanova.models.DuplicateDetectionResult;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.repo.DuplicateDetectionResultRepository;
import com.sample.aquanova.repo.IssueMediaRepository;
import com.sample.aquanova.repo.IssueRepository;

@ExtendWith(MockitoExtension.class)
class DuplicateDetectionServiceTest {

    @Mock
    private IssueRepository issueRepository;

    @Mock
    private IssueMediaRepository mediaRepository;

    @Mock
    private ImageSimilarityService imageService;

    @Mock
    private LocationVerificationService locationService;

    @Mock
    private DuplicateDetectionResultRepository resultRepository;

    @InjectMocks
    private DuplicateDetectionService service;

    @Test
    void persistsNearbyComparisonScoresAndReturnsQualifiedMatches() {
        List<DuplicateDetectionResult> savedResults =
                new ArrayList<>();
        WaterIssue source = issue(
                1L, 12.9716, 77.5946, "Pipeline leakage",
                "MG Road, Bengaluru");
        WaterIssue candidate = issue(
                2L, 12.9717, 77.5946, "Pipeline leakage",
                "MG Road Bengaluru");
        when(issueRepository.findAll())
                .thenReturn(List.of(source, candidate));
        when(locationService.calculateDistance(
                source.getLatitude(), source.getLongitude(),
                candidate.getLatitude(), candidate.getLongitude()))
                .thenReturn(10.0);
        when(mediaRepository.findByIssueAndEvidenceType(
                any(WaterIssue.class), any(String.class)))
                .thenReturn(List.of());
        when(resultRepository.findBySourceIssueAndCandidateIssue(
                source, candidate)).thenReturn(Optional.empty());
        when(resultRepository.saveAll(anyList()))
                .thenAnswer(invocation -> {
                    List<DuplicateDetectionResult> results =
                            invocation.getArgument(0);
                    savedResults.addAll(results);
                    return results;
                });

        List<WaterIssue> matches = service.findPossibleDuplicates(source);

        assertEquals(List.of(candidate), matches);
        verify(resultRepository).saveAll(anyList());
        DuplicateDetectionResult comparison = savedResults.get(0);
        assertEquals(source, comparison.getSourceIssue());
        assertEquals(candidate, comparison.getCandidateIssue());
        assertTrue(comparison.getDistanceMeters() > 0);
        assertNotNull(comparison.getGpsScore());
        assertNotNull(comparison.getAddressScore());
        assertNull(comparison.getImageScore());
        assertTrue(comparison.getQualifiesAsCandidate());
        assertNotNull(comparison.getComparedAt());
    }

    @Test
    void recordsNearbyNonMatchesAsComparisonsToo() {
        List<DuplicateDetectionResult> savedResults =
                new ArrayList<>();
        WaterIssue source = issue(
                3L, 12.9716, 77.5946, "Pipe leak", "MG Road");
        WaterIssue candidate = issue(
                4L, 12.9717, 77.5946, "Public tap", "Other street");
        when(issueRepository.findAll())
                .thenReturn(List.of(source, candidate));
        when(locationService.calculateDistance(
                source.getLatitude(), source.getLongitude(),
                candidate.getLatitude(), candidate.getLongitude()))
                .thenReturn(10.0);
        when(mediaRepository.findByIssueAndEvidenceType(
                any(WaterIssue.class), any(String.class)))
                .thenReturn(List.of());
        when(resultRepository.findBySourceIssueAndCandidateIssue(
                source, candidate)).thenReturn(Optional.empty());
        when(resultRepository.saveAll(anyList()))
                .thenAnswer(invocation -> {
                    List<DuplicateDetectionResult> results =
                            invocation.getArgument(0);
                    savedResults.addAll(results);
                    return results;
                });

        List<WaterIssue> matches = service.findPossibleDuplicates(source);

        assertTrue(matches.isEmpty());
        verify(resultRepository).saveAll(anyList());
        DuplicateDetectionResult comparison = savedResults.get(0);
        assertFalse(comparison.getQualifiesAsCandidate());
        assertNotNull(comparison.getComparedAt());
    }

    private WaterIssue issue(
            Long id,
            double latitude,
            double longitude,
            String category,
            String address) {
        WaterIssue issue = new WaterIssue();
        issue.setId(id);
        issue.setLatitude(latitude);
        issue.setLongitude(longitude);
        issue.setCategory(category);
        issue.setAddress(address);
        return issue;
    }
}
