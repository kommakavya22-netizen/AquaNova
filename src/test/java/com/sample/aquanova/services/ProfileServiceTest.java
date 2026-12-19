package com.sample.aquanova.services;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.sample.aquanova.models.User;
import com.sample.aquanova.repo.UserProfileRepository;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.security.CurrentUserService;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {

    @Mock
    private UserProfileRepository profileRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private ProfileService profileService;

    @Test
    void missingProfileIsReturnedAsUnconfiguredWithoutInventedData() {
        User technician = new User(
                "Technician", "tech@example.invalid", "hash",
                "TECHNICIAN");
        technician.setId(8L);
        when(currentUserService.getCurrentUser()).thenReturn(technician);
        when(profileRepository.findByUser_Id(8L))
                .thenReturn(Optional.empty());

        var profile = profileService.getMyProfile();

        assertNull(profile.phoneNumber());
        assertNull(profile.experienceYears());
        assertNull(profile.serviceAreaLatitude());
        assertNull(profile.maxActiveAssignments());
        assertNull(profile.currentLatitude());
        assertTrue(!profile.locationConsent());
    }
}
