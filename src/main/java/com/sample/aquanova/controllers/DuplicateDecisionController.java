package com.sample.aquanova.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.aquanova.dto.DuplicateComparisonResponse;
import com.sample.aquanova.dto.DuplicateDecisionRequest;
import com.sample.aquanova.services.DuplicateDetectionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/duplicates/comparisons")
public class DuplicateDecisionController {

    private final DuplicateDetectionService duplicateDetectionService;

    public DuplicateDecisionController(
            DuplicateDetectionService duplicateDetectionService) {
        this.duplicateDetectionService = duplicateDetectionService;
    }

    @PatchMapping("/{comparisonId}")
    public ResponseEntity<DuplicateComparisonResponse> decide(
            @PathVariable Long comparisonId,
            @Valid @RequestBody DuplicateDecisionRequest request) {
        return ResponseEntity.ok(
                duplicateDetectionService.acknowledgeComparison(
                        comparisonId, request));
    }
}
