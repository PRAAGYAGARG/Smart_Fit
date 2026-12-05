package com.smartfit.activityservice.dto;

import com.smartfit.activityservice.model.ActivityType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.util.Map;

public record ActivityRequest(
        String userId,

        @NotNull(message = "Activity type is required")
        ActivityType type,

        @NotNull(message = "Duration is required")
        @Min(value = 1, message = "Duration must be at least 1 minute")
        Integer duration,

        @NotNull(message = "Calories burned is required")
        @Min(value = 0, message = "Calories burned cannot be negative")
        Integer caloriesBurned,

        Instant startTime,

        Map<String, Object> additionalMetrics
) {
}
