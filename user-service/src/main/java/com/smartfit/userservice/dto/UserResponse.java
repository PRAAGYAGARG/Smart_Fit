package com.smartfit.userservice.dto;

import com.smartfit.userservice.model.UserRole;
import com.smartfit.userservice.model.UserStatus;

import java.time.Instant;

public record UserResponse(
        String id,
        String email,
        String firstName,
        String lastName,
        UserRole role,
        UserStatus status,
        Instant createdAt
) {
}
