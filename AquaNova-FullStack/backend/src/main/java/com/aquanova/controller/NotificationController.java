package com.aquanova.controller;

import com.aquanova.dto.response.NotificationResponse;
import com.aquanova.security.AquaNovaUserDetails;
import com.aquanova.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications")
@PreAuthorize("isAuthenticated()")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(notificationService.getRelevantNotifications(principal.getUser()));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(
            @PathVariable String id,
            @AuthenticationPrincipal AquaNovaUserDetails principal
    ) {
        return ResponseEntity.ok(notificationService.markAsRead(id, principal.getUser()));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(@AuthenticationPrincipal AquaNovaUserDetails principal) {
        notificationService.markAllAsRead(principal.getUser());
        return ResponseEntity.noContent().build();
    }
}
