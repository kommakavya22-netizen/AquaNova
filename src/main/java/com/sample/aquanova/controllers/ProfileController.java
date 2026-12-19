package com.sample.aquanova.controllers;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sample.aquanova.dto.ProfileContactUpdateRequest;
import com.sample.aquanova.dto.ProfileResponse;
import com.sample.aquanova.dto.TechnicianDispatchUpdateRequest;
import com.sample.aquanova.dto.TechnicianEmploymentUpdateRequest;
import com.sample.aquanova.services.ProfileService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/profiles")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/me")
    public ResponseEntity<ProfileResponse> getMyProfile() {
        return ResponseEntity.ok(profileService.getMyProfile());
    }

    @PutMapping("/me")
    public ResponseEntity<ProfileResponse> updateMyContact(
            @Valid @RequestBody ProfileContactUpdateRequest request) {
        return ResponseEntity.ok(
                profileService.updateMyContact(request));
    }

    @PutMapping("/me/employment")
    public ResponseEntity<ProfileResponse> updateMyStaffEmployment(
            @Valid @RequestBody
                    TechnicianEmploymentUpdateRequest request) {
        return ResponseEntity.ok(
                profileService.updateMyStaffEmployment(request));
    }

    @GetMapping("/technicians")
    public ResponseEntity<List<ProfileResponse>> getTechnicianProfiles() {
        return ResponseEntity.ok(
                profileService.getTechnicianProfiles());
    }

    @PutMapping("/technicians/{userId}/employment")
    public ResponseEntity<ProfileResponse> updateTechnicianEmployment(
            @PathVariable Long userId,
            @Valid @RequestBody
                    TechnicianEmploymentUpdateRequest request) {
        return ResponseEntity.ok(
                profileService.updateTechnicianEmployment(
                        userId, request));
    }

    @PutMapping("/technicians/me/dispatch")
    public ResponseEntity<ProfileResponse> updateMyDispatchProfile(
            @Valid @RequestBody TechnicianDispatchUpdateRequest request) {
        return ResponseEntity.ok(
                profileService.updateMyDispatchProfile(request));
    }
}
