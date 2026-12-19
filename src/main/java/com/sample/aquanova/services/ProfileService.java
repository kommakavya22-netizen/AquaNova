package com.sample.aquanova.services;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sample.aquanova.dto.ProfileContactUpdateRequest;
import com.sample.aquanova.dto.ProfileResponse;
import com.sample.aquanova.dto.TechnicianDispatchUpdateRequest;
import com.sample.aquanova.dto.TechnicianEmploymentUpdateRequest;
import com.sample.aquanova.exceptions.ForbiddenOperationException;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.UserProfile;
import com.sample.aquanova.repo.UserProfileRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.security.CurrentUserService;

@Service
public class ProfileService {

    private final UserProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public ProfileService(
            UserProfileRepository profileRepository,
            UserRepository userRepository,
            CurrentUserService currentUserService) {
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public ProfileResponse getMyProfile() {
        User user = currentUserService.getCurrentUser();
        return profileRepository.findByUser_Id(user.getId())
                .map(profile -> toResponse(user, profile))
                .orElseGet(() -> toResponse(user, null));
    }

    @Transactional
    public ProfileResponse updateMyContact(
            ProfileContactUpdateRequest request) {
        User user = currentUserService.getCurrentUser();
        UserProfile profile = getOrCreate(user);
        profile.setPhoneNumber(request.phoneNumber());
        profile.setAlternatePhoneNumber(
                request.alternatePhoneNumber());
        profile.setAddress(request.address());
        return toResponse(user, profileRepository.save(profile));
    }

    @Transactional(readOnly = true)
    public List<ProfileResponse> getTechnicianProfiles() {
        currentUserService.requireRole("COORDINATOR");
        return userRepository.findByRole("TECHNICIAN").stream()
                .map(user -> profileRepository.findByUser_Id(user.getId())
                        .map(profile -> toResponse(user, profile))
                        .orElseGet(() -> toResponse(user, null)))
                .toList();
    }

    @Transactional
    public ProfileResponse updateTechnicianEmployment(
            Long userId, TechnicianEmploymentUpdateRequest request) {
        currentUserService.requireRole("COORDINATOR");
        User technician = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Technician account not found"));
        if (!"TECHNICIAN".equals(technician.getRole())) {
            throw new ForbiddenOperationException(
                    "Only technician profiles can be edited here");
        }
        UserProfile profile = getOrCreate(technician);
        applyEmployment(profile, request);
        return toResponse(
                technician, profileRepository.save(profile));
    }

    @Transactional
    public ProfileResponse updateMyStaffEmployment(
            TechnicianEmploymentUpdateRequest request) {
        User user = currentUserService.getCurrentUser();
        if ("REPORTER".equals(user.getRole())) {
            throw new ForbiddenOperationException(
                    "Only staff accounts can update employment details");
        }
        UserProfile profile = getOrCreate(user);
        applyEmployment(profile, request);
        return toResponse(user, profileRepository.save(profile));
    }

    private void applyEmployment(
            UserProfile profile,
            TechnicianEmploymentUpdateRequest request) {
        requireCoordinatePair(
                request.serviceAreaLatitude(),
                request.serviceAreaLongitude());
        profile.setDepartment(request.department());
        profile.setEmployeeId(request.employeeId());
        profile.setDesignation(request.designation());
        profile.setJoiningDate(request.joiningDate());
        profile.setExperienceYears(request.experienceYears());
        profile.setSkills(request.skills());
        profile.setServiceArea(request.serviceArea());
        profile.setServiceAreaLatitude(
                request.serviceAreaLatitude());
        profile.setServiceAreaLongitude(
                request.serviceAreaLongitude());
    }

    @Transactional
    public ProfileResponse updateMyDispatchProfile(
            TechnicianDispatchUpdateRequest request) {
        currentUserService.requireRole("TECHNICIAN");
        User technician = currentUserService.getCurrentUser();
        UserProfile profile = getOrCreate(technician);
        String availability = request.availabilityStatus()
                .trim().toUpperCase(Locale.ROOT);
        if (!"AVAILABLE".equals(availability)
                && !"UNAVAILABLE".equals(availability)) {
            throw new IllegalArgumentException(
                    "Availability must be AVAILABLE or UNAVAILABLE");
        }
        if (request.maxActiveAssignments() != null
                && request.maxActiveAssignments() < 1) {
            throw new IllegalArgumentException(
                    "Maximum active assignments must be positive");
        }
        if ("AVAILABLE".equals(availability)
                && (profile.getServiceAreaLatitude() == null
                    || profile.getServiceAreaLongitude() == null)) {
            throw new IllegalArgumentException(
                    "A coordinator must configure a service-area base location before availability");
        }
        boolean consent = Boolean.TRUE.equals(
                request.locationConsent());
        if (consent) {
            requireCoordinatePair(
                    request.currentLatitude(),
                    request.currentLongitude());
            if (request.currentLatitude() == null
                    || request.gpsAccuracyMeters() == null) {
                throw new IllegalArgumentException(
                        "Consented location requires coordinates and GPS accuracy");
            }
            profile.setCurrentLatitude(request.currentLatitude());
            profile.setCurrentLongitude(request.currentLongitude());
            profile.setGpsAccuracyMeters(
                    request.gpsAccuracyMeters());
            profile.setLocationUpdatedAt(LocalDateTime.now());
        } else {
            profile.setCurrentLatitude(null);
            profile.setCurrentLongitude(null);
            profile.setGpsAccuracyMeters(null);
            profile.setLocationUpdatedAt(null);
        }
        profile.setLocationConsent(consent);
        profile.setAvailabilityStatus(availability);
        profile.setMaxActiveAssignments(
                request.maxActiveAssignments());
        return toResponse(
                technician, profileRepository.save(profile));
    }

    private UserProfile getOrCreate(User user) {
        return profileRepository.findByUser_Id(user.getId())
                .orElseGet(() -> {
                    UserProfile profile = new UserProfile();
                    profile.setUser(user);
                    return profile;
                });
    }

    private ProfileResponse toResponse(
            User user, UserProfile profile) {
        boolean consent = profile != null
                && Boolean.TRUE.equals(profile.getLocationConsent());
        return new ProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                profile == null ? null : profile.getPhoneNumber(),
                profile == null
                        ? null : profile.getAlternatePhoneNumber(),
                profile == null ? null : profile.getAddress(),
                profile == null ? null : profile.getDepartment(),
                profile == null ? null : profile.getEmployeeId(),
                profile == null ? null : profile.getDesignation(),
                profile == null ? null : profile.getJoiningDate(),
                profile == null ? null : profile.getExperienceYears(),
                profile == null ? null : profile.getSkills(),
                profile == null ? null : profile.getServiceArea(),
                profile == null
                        ? null : profile.getServiceAreaLatitude(),
                profile == null
                        ? null : profile.getServiceAreaLongitude(),
                profile == null ? null : profile.getAvailabilityStatus(),
                profile == null
                        ? null : profile.getMaxActiveAssignments(),
                consent,
                consent ? profile.getCurrentLatitude() : null,
                consent ? profile.getCurrentLongitude() : null,
                consent ? profile.getGpsAccuracyMeters() : null,
                consent ? profile.getLocationUpdatedAt() : null);
    }

    private void requireCoordinatePair(
            Double latitude, Double longitude) {
        if ((latitude == null) != (longitude == null)) {
            throw new IllegalArgumentException(
                    "Latitude and longitude must be supplied together");
        }
    }
}
