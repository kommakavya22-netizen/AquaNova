
package com.sample.aquanova.services;

import java.util.Locale;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.sample.aquanova.dto.LoginRequest;
import com.sample.aquanova.dto.LoginResponse;
import com.sample.aquanova.dto.RegisterRequest;
import com.sample.aquanova.exceptions.DuplicateResourceException;
import com.sample.aquanova.exceptions.InvalidCredentialsException;
import com.sample.aquanova.exceptions.ResourceNotFoundException;
import com.sample.aquanova.models.User;
import com.sample.aquanova.repo.UserRepository;
import com.sample.aquanova.security.JwtService;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${aquanova.registration.coordinator-code}")
    private String coordinatorCode;

    @Value("${aquanova.registration.technician-code}")
    private String technicianCode;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // SIGN UP / REGISTRATION

    public User registerUser(RegisterRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        if (userRepository.existsByEmail(email)) {

            throw new DuplicateResourceException(
                    "Email is already registered");
        }

        String role = request.getRole();

        if (role == null || role.isBlank()) {
            role = "REPORTER";
        }

        role = role.trim().toUpperCase(Locale.ROOT);

        switch (role) {

            case "REPORTER":
                break;

            case "COORDINATOR":

                if (coordinatorCode.isBlank()
                        || !coordinatorCode.equals(
                                request.getInvitationCode())) {

                    throw new IllegalArgumentException(
                            "Invalid coordinator invitation code");
                }

                break;

            case "TECHNICIAN":

                if (technicianCode.isBlank()
                        || !technicianCode.equals(
                                request.getInvitationCode())) {

                    throw new IllegalArgumentException(
                            "Invalid technician invitation code");
                }

                break;

            default:

                throw new IllegalArgumentException(
                        "Invalid user role");
        }

        User user = new User();

        user.setName(request.getName().trim());
        user.setEmail(email);

        user.setPassword(
                passwordEncoder.encode(request.getPassword()));

        user.setRole(role);

        return userRepository.save(user);
    }

    // LOGIN WITH JWT TOKEN

    public LoginResponse loginUser(LoginRequest request) {

        String email = request.getEmail()
                .trim()
                .toLowerCase(Locale.ROOT);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new InvalidCredentialsException(
                                "Invalid email or password"));

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            throw new InvalidCredentialsException(
                    "Invalid email or password");
        }

        String dashboard;

        switch (user.getRole()) {

            case "REPORTER":
                dashboard = "/citizen/dashboard";
                break;

            case "COORDINATOR":
                dashboard = "/coordinator/dashboard";
                break;

            case "TECHNICIAN":
                dashboard = "/technician/dashboard";
                break;

            default:

                throw new IllegalStateException(
                        "Invalid account role");
        }

        // Generate JWT after successful authentication

        String token = jwtService.generateToken(user);

        return new LoginResponse(
                "Login successful",
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                dashboard,
                token,
                "Bearer");
    }

    // FIND USER BY EMAIL

    public User getUserByEmail(String email) {

        return userRepository.findByEmail(
                email.trim().toLowerCase(Locale.ROOT))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found"));
    }

    // FIND USER BY ID

    public User getUserById(Long id) {

        return userRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + id));
    }
}
