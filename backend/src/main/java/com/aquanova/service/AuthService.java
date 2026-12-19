package com.aquanova.service;

import com.aquanova.dto.request.LoginRequest;
import com.aquanova.dto.response.AuthResponse;
import com.aquanova.dto.response.UserResponse;
import com.aquanova.entity.UserAccount;

public interface AuthService {
    AuthResponse login(LoginRequest request);
    void logout(String authorizationHeader);
    UserResponse getCurrentUser(UserAccount user);
}
