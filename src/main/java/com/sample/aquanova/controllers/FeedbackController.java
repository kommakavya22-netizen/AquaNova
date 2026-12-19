package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.sample.aquanova.dto.FeedbackRequest;
import com.sample.aquanova.models.Feedback;
import com.sample.aquanova.services.FeedbackService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/feedback")
@CrossOrigin(origins = "*")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(
            FeedbackService feedbackService) {

        this.feedbackService = feedbackService;
    }

    @PostMapping("/{issueId}")
    public ResponseEntity<Feedback> submitFeedback(
            @PathVariable Long issueId,
            @Valid @RequestBody FeedbackRequest request) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(feedbackService.submitFeedback(
                        issueId, request));
    }

    @GetMapping("/my-feedback")
    public ResponseEntity<List<Feedback>> getMyFeedback() {

        return ResponseEntity.ok(
                feedbackService.getMyFeedback());
    }

    @GetMapping("/all")
    public ResponseEntity<List<Feedback>> getAllFeedback() {

        return ResponseEntity.ok(
                feedbackService.getAllFeedback());
    }
}