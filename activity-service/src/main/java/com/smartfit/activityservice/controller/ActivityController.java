package com.smartfit.activityservice.controller;

import com.smartfit.activityservice.dto.ActivityRequest;
import com.smartfit.activityservice.dto.ActivityResponse;
import com.smartfit.activityservice.service.ActivityService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/activities")
public class ActivityController {

    private final ActivityService activityService;

    public ActivityController(ActivityService activityService) {
        this.activityService = activityService;
    }

    @PostMapping
    public ResponseEntity<ActivityResponse> trackActivity(
            @RequestHeader(value = "X-User-Id", required = false) String userId,
            @Valid @RequestBody ActivityRequest request
    ) {
        ActivityResponse response = activityService.trackActivity(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<ActivityResponse>> getUserActivities(
            @RequestHeader(value = "X-User-Id", required = false) String headerUserId,
            @RequestParam(value = "userId", required = false) String paramUserId
    ) {
        String effectiveUserId = (headerUserId != null && !headerUserId.isBlank()) ? headerUserId : paramUserId;
        return ResponseEntity.ok(activityService.getUserActivities(effectiveUserId));
    }

    @GetMapping("/{activityId}")
    public ResponseEntity<ActivityResponse> getActivity(
            @PathVariable String activityId,
            @RequestHeader(value = "X-User-Id", required = false) String userId
    ) {
        return ResponseEntity.ok(activityService.getActivityById(activityId, userId));
    }

    @DeleteMapping("/{activityId}")
    public ResponseEntity<Void> deleteActivity(
            @PathVariable String activityId,
            @RequestHeader(value = "X-User-Id", required = false) String userId
    ) {
        activityService.deleteActivity(activityId, userId);
        return ResponseEntity.noContent().build();
    }
}
