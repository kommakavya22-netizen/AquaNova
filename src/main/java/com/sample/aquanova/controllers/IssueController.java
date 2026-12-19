package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.dto.ActiveIncidentMapDTO;
import com.sample.aquanova.dto.DuplicateComparisonResponse;
import com.sample.aquanova.dto.IssueRequest;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.DuplicateDetectionService;
import com.sample.aquanova.services.IssueService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/issues")
@CrossOrigin(origins = "*")
public class IssueController {

    private final IssueService issueService;
    private final DuplicateDetectionService duplicateDetectionService;
    private final CurrentUserService currentUserService;

    public IssueController(
            IssueService issueService,
            DuplicateDetectionService duplicateDetectionService,
            CurrentUserService currentUserService) {

        this.issueService = issueService;
        this.duplicateDetectionService = duplicateDetectionService;
        this.currentUserService = currentUserService;
    }

    @PostMapping
    public ResponseEntity<WaterIssue> createIssue(
            @Valid @RequestBody IssueRequest request) {

        Long reporterId = currentUserService.getCurrentUserId();

        WaterIssue issue = issueService.createIssue(
                request, reporterId);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(issue);
    }

    @GetMapping
    public ResponseEntity<List<WaterIssue>> getAllIssues() {

        return ResponseEntity.ok(
                issueService.getAllIssues());
    }

    @GetMapping("/map")
    public ResponseEntity<List<ActiveIncidentMapDTO>> getMapIncidents(
            @RequestParam(defaultValue = "false")
            boolean includeClosed) {

        return ResponseEntity.ok(
                issueService.getMapIncidents(includeClosed));
    }

    @GetMapping("/my-reports")
    public ResponseEntity<List<WaterIssue>> getMyReports() {

        Long reporterId = currentUserService.getCurrentUserId();

        return ResponseEntity.ok(
                issueService.getIssuesByReporter(reporterId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<WaterIssue> getIssueById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                issueService.getIssueById(id));
    }

    @GetMapping("/priority/{priority}")
    public ResponseEntity<List<WaterIssue>> getIssuesByPriority(
            @PathVariable String priority) {

        return ResponseEntity.ok(
                issueService.getIssuesByPriority(priority));
    }

    @GetMapping("/{id}/duplicates")
    public ResponseEntity<List<WaterIssue>> getDuplicates(
            @PathVariable Long id) {
        currentUserService.requireRole("COORDINATOR");

        WaterIssue issue = issueService.getIssueById(id);

        return ResponseEntity.ok(
                duplicateDetectionService.findPossibleDuplicates(issue));
    }

    @GetMapping("/{id}/duplicate-comparisons")
    public ResponseEntity<List<DuplicateComparisonResponse>>
            getDuplicateComparisons(@PathVariable Long id) {
        currentUserService.requireRole("COORDINATOR");
        issueService.getIssueById(id);
        return ResponseEntity.ok(
                duplicateDetectionService.getComparisons(id));
    }
}