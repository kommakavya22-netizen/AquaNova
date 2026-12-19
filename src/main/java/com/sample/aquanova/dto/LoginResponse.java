
package com.sample.aquanova.dto;

public class LoginResponse {

    private String message;
    private Long userId;
    private String name;
    private String email;
    private String role;
    private String dashboard;
    private String token;
    private String tokenType;

    public LoginResponse() {
    }

    public LoginResponse(String message, Long userId,
            String name, String email, String role,
            String dashboard, String token,
            String tokenType) {

        this.message = message;
        this.userId = userId;
        this.name = name;
        this.email = email;
        this.role = role;
        this.dashboard = dashboard;
        this.token = token;
        this.tokenType = tokenType;
    }

    public String getMessage() {
        return message;
    }

    public Long getUserId() {
        return userId;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
    }

    public String getDashboard() {
        return dashboard;
    }

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }
}
