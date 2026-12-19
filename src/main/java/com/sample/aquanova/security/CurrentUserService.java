package com.sample.aquanova.security;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import com.sample.aquanova.exceptions.ForbiddenOperationException;
import com.sample.aquanova.exceptions.InvalidCredentialsException;
import com.sample.aquanova.models.User;
import com.sample.aquanova.repo.UserRepository;

@Service
public class CurrentUserService {

    private final UserRepository userRepository;

    public CurrentUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User getCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {

            throw new InvalidCredentialsException(
                    "Authentication required");
        }

        String email = authentication.getName();

        return userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException(
                                "Authenticated user not found"));
    }

    public Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    public String getCurrentUserEmail() {
        return getCurrentUser().getEmail();
    }

    public String getCurrentUserRole() {
        return getCurrentUser().getRole();
    }

    public void requireRole(String requiredRole) {

        if (!requiredRole.equals(getCurrentUserRole())) {

            throw new ForbiddenOperationException(
                    "You do not have permission to perform this operation");
        }
    }

    public void requireOwnership(Long ownerId) {

        if (!getCurrentUserId().equals(ownerId)) {

            throw new ForbiddenOperationException(
                    "You cannot access another user's resource");
        }
    }
}