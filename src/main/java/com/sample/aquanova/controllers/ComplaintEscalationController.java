package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.aquanova.dto.ComplaintEscalationResponse;
import com.sample.aquanova.security.CurrentUserService;
import com.sample.aquanova.services.ComplaintEscalationService;

@RestController
@RequestMapping("/api/escalations")
public class ComplaintEscalationController {

    private final ComplaintEscalationService escalationService;
    private final CurrentUserService currentUserService;

    public ComplaintEscalationController(
            ComplaintEscalationService escalationService,
            CurrentUserService currentUserService) {
        this.escalationService = escalationService;
        this.currentUserService = currentUserService;
    }

    @GetMapping("/my")
    public ResponseEntity<List<ComplaintEscalationResponse>> getMine() {
        currentUserService.requireRole("REPORTER");
        return ResponseEntity.ok(
                escalationService.getMine(
                        currentUserService.getCurrentUserId()));
    }

    @GetMapping
    public ResponseEntity<List<ComplaintEscalationResponse>> getOpen() {
        currentUserService.requireRole("COORDINATOR");
        return ResponseEntity.ok(escalationService.getOpen());
    }
}
