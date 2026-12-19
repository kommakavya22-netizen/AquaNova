package com.sample.aquanova.controllers;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.dto.DuplicateGroupRequest;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.services.DuplicateGroupingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/duplicates")
@CrossOrigin(origins = "*")
public class DuplicateGroupingController {

    private final DuplicateGroupingService duplicateGroupingService;

    public DuplicateGroupingController(
            DuplicateGroupingService duplicateGroupingService) {

        this.duplicateGroupingService = duplicateGroupingService;
    }

    @PostMapping("/group")
    public ResponseEntity<WaterIssue> groupDuplicate(
            @Valid @RequestBody DuplicateGroupRequest request) {

        return ResponseEntity.ok(
                duplicateGroupingService.groupDuplicate(request));
    }

    @GetMapping("/incidents")
    public ResponseEntity<List<WaterIssue>> getMainIncidents() {

        return ResponseEntity.ok(
                duplicateGroupingService.getMainIncidents());
    }

    @GetMapping("/{id}/reports")
    public ResponseEntity<List<WaterIssue>> getGroupedReports(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                duplicateGroupingService.getGroupedReports(id));
    }

    @GetMapping("/{id}/count")
    public ResponseEntity<Map<String, Long>> getReportCount(
            @PathVariable Long id) {

        long totalReports =
                duplicateGroupingService.getTotalReportCount(id);

        return ResponseEntity.ok(Map.of(
                "canonicalIssueId", id,
                "totalReports", totalReports,
                "duplicateReports", totalReports - 1
        ));
    }
}