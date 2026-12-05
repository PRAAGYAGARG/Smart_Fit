package com.smartfit.userservice.dto;

import java.time.Instant;

public record SessionSummary(
        String familyId,
        String status,
        Instant createdAt,
        Instant expiresAt
) {
}
