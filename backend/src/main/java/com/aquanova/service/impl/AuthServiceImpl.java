package com.aquanova.service.impl;

import com.aquanova.dto.request.LoginRequest;
import com.aquanova.dto.response.AuthResponse;
import com.aquanova.dto.response.UserResponse;
import com.aquanova.entity.UserAccount;
import com.aquanova.security.AquaNovaUserDetails;
import com.aquanova.security.JwtService;
import com.aquanova.service.AuthService;
import com.aquanova.util.DtoMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final DtoMapper dtoMapper;

    @Override
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().trim(),
                        request.getPassword()
                )
        );
        AquaNovaUserDetails userDetails = (AquaNovaUserDetails) authentication.getPrincipal();
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .token(token)
                .tokenType("Bearer")
                .expiresInMs(jwtService.getExpirationMs())
                .user(dtoMapper.toUserResponse(userDetails.getUser()))
                .build();
    }

    @Override
    public void logout(String authorizationHeader) {
        if (authorizationHeader != null && authorizationHeader.startsWith("Bearer ")) {
            String token = authorizationHeader.substring(7).trim();
            jwtService.revokeToken(token);
        }
    }

    @Override
    public UserResponse getCurrentUser(UserAccount user) {
        return dtoMapper.toUserResponse(user);
    }
}
