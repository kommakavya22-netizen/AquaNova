package com.aquanova.controller;

import com.aquanova.dto.request.*;
import com.aquanova.dto.response.DuplicateCandidateResponse;
import com.aquanova.dto.response.WaterIssueResponse;
import com.aquanova.enums.IssueCategory;
import com.aquanova.enums.IssueStatus;
import com.aquanova.enums.PriorityLevel;
import com.aquanova.security.AquaNovaUserDetails;
import com.aquanova.service.WaterIssueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class WaterIssueController {

    private final WaterIssueService waterIssueService;

    @PostMapping
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<WaterIssueResponse> createReport(
            @Valid @RequestBody CreateWaterIssueRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(waterIssueService.createReport(request, principal.getUser()));
    }

    @GetMapping
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<WaterIssueResponse>> getAllReports(
            @RequestParam(required = false) IssueCategory category,
            @RequestParam(required = false) PriorityLevel priority,
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) String area,
            @RequestParam(required = false) String technicianId,
            @RequestParam(required = false) String dateFrom,
            @RequestParam(required = false) String dateTo,
            @RequestParam(required = false) String search,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.getAllReports(
                category, priority, status, area, technicianId, dateFrom, dateTo, search, principal.getUser()
        ));
    }

    @GetMapping("/my-reports")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<List<WaterIssueResponse>> getMyReports(
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.getCitizenReports(principal.getUserId(), principal.getUser()));
    }

    @GetMapping("/map")
    @PreAuthorize("hasAnyRole('COORDINATOR','TECHNICIAN','CITIZEN')")
    public ResponseEntity<List<WaterIssueResponse>> getMapReports(
            @RequestParam(required = false) IssueCategory category,
            @RequestParam(required = false) PriorityLevel priority,
            @RequestParam(required = false) IssueStatus status,
            @RequestParam(required = false) String area,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.getAllReports(
                category, priority, status, area, null, null, null, null, principal.getUser()
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<WaterIssueResponse> getReportById(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.getReportById(id, principal.getUser()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<WaterIssueResponse> updateStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateStatusRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.updateStatus(id, request, principal.getUser()));
    }

    @PatchMapping("/{id}/priority")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<WaterIssueResponse> updatePriority(
            @PathVariable String id,
            @Valid @RequestBody UpdatePriorityRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.updatePriority(id, request, principal.getUser()));
    }

    @GetMapping("/{id}/duplicates")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<List<DuplicateCandidateResponse>> detectDuplicates(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.detectDuplicates(id, principal.getUser()));
    }

    @PostMapping("/{id}/duplicates")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<WaterIssueResponse> linkDuplicate(
            @PathVariable String id,
            @Valid @RequestBody LinkDuplicateRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.linkDuplicate(id, request, principal.getUser()));
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('COORDINATOR')")
    public ResponseEntity<WaterIssueResponse> assignTechnician(
            @PathVariable String id,
            @Valid @RequestBody AssignTechnicianRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.assignTechnician(id, request, principal.getUser()));
    }

    @PostMapping("/{id}/feedback")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<WaterIssueResponse> submitFeedback(
            @PathVariable String id,
            @Valid @RequestBody SubmitFeedbackRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.submitFeedback(id, request, principal.getUser()));
    }

    @PostMapping("/{id}/reopen")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<WaterIssueResponse> reopenReport(
            @PathVariable String id,
            @Valid @RequestBody ReopenReportRequest request,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(waterIssueService.reopenReport(id, request, principal.getUser()));
    }
}
