package com.aquanova.dto.response;

import com.aquanova.enums.UserRole;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class UserResponse {
    private String id;
    private String fullName;
    private String email;
    private UserRole role;
    private String phone;
    private String area;
    private String title;
    private boolean active;
}
