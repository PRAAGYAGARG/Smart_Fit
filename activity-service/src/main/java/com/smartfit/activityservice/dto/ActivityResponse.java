package com.smartfit.activityservice.dto;

import com.smartfit.activityservice.model.ActivityType;

import java.time.Instant;
import java.util.Map;

public record ActivityResponse(
        String id,
        String userId,
        ActivityType type,
        Integer duration,
        Integer caloriesBurned,
        Instant startTime,
        Map<String, Object> additionalMetrics,
        Instant createdAt,
        Instant updatedAt
) {
}
