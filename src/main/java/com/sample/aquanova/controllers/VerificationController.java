package com.sample.aquanova.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.dto.VerificationRequest;
import com.sample.aquanova.models.WaterIssue;
import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.VerificationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/verification")
@CrossOrigin(origins = "*")
public class VerificationController {

    private final VerificationService verificationService;
    private final CurrentUserService currentUserService;

    public VerificationController(
            VerificationService verificationService,
            CurrentUserService currentUserService) {

        this.verificationService = verificationService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/{workOrderId}")
    public ResponseEntity<WaterIssue> verifyRepair(
            @PathVariable Long workOrderId,
            @Valid @RequestBody VerificationRequest request) {

        currentUserService.requireRole("COORDINATOR");

        Long coordinatorId =
                currentUserService.getCurrentUserId();

        return ResponseEntity.ok(
                verificationService.verifyRepair(
                        workOrderId,
                        coordinatorId,
                        request));
    }
}