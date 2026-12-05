package com.smartfit.activityservice.service;

import com.smartfit.activityservice.dto.ActivityRequest;
import com.smartfit.activityservice.dto.ActivityResponse;
import com.smartfit.activityservice.model.Activity;
import com.smartfit.activityservice.repository.ActivityRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Collections;
import java.util.List;

@Service
public class ActivityService {

    private static final Logger log = LoggerFactory.getLogger(ActivityService.class);

    private final ActivityRepository activityRepository;
    private final UserValidationService userValidationService;
    private final KafkaTemplate<String, Activity> kafkaTemplate;

    @Value("${kafka.topic.name}")
    private String topicName;

    public ActivityService(
            ActivityRepository activityRepository,
            UserValidationService userValidationService,
            KafkaTemplate<String, Activity> kafkaTemplate
    ) {
        this.activityRepository = activityRepository;
        this.userValidationService = userValidationService;
        this.kafkaTemplate = kafkaTemplate;
    }

    public ActivityResponse trackActivity(String authenticatedUserId, ActivityRequest request) {
        String effectiveUserId = (authenticatedUserId != null && !authenticatedUserId.isBlank())
                ? authenticatedUserId
                : request.userId();

        if (effectiveUserId == null || effectiveUserId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "User ID is required");
        }

        boolean isValidUser = userValidationService.validateUser(effectiveUserId);
        if (!isValidUser) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User is inactive or does not exist: " + effectiveUserId);
        }

        Activity activity = new Activity();
        activity.setUserId(effectiveUserId);
        activity.setType(request.type());
        activity.setDuration(request.duration());
        activity.setCaloriesBurned(request.caloriesBurned());
        activity.setStartTime(request.startTime() != null ? request.startTime() : Instant.now());
        activity.setAdditionalMetrics(
                request.additionalMetrics() != null ? request.additionalMetrics() : Collections.emptyMap()
        );

        Activity savedActivity = activityRepository.save(activity);

        try {
            kafkaTemplate.send(topicName, savedActivity.getUserId(), savedActivity)
                    .whenComplete((result, ex) -> {
                        if (ex != null) {
                            log.error("Failed to publish activity {} to Kafka topic {}: {}",
                                    savedActivity.getId(), topicName, ex.getMessage());
                        } else {
                            log.info("Published activity {} to Kafka topic {}", savedActivity.getId(), topicName);
                        }
                    });
        } catch (Exception ex) {
            log.error("Kafka send threw exception for activity {}: {}", savedActivity.getId(), ex.getMessage());
        }

        return mapToResponse(savedActivity);
    }

    public List<ActivityResponse> getUserActivities(String userId) {
        return activityRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    public ActivityResponse getActivityById(String activityId, String userId) {
        Activity activity = activityRepository.findById(activityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found: " + activityId));

        if (userId != null && !userId.isBlank() && !activity.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to activity");
        }
        return mapToResponse(activity);
    }

    public void deleteActivity(String activityId, String userId) {
        Activity activity = activityRepository.findById(activityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Activity not found: " + activityId));

        if (userId != null && !userId.isBlank() && !activity.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Access denied to activity");
        }
        activityRepository.delete(activity);
    }

    private ActivityResponse mapToResponse(Activity activity) {
        return new ActivityResponse(
                activity.getId(),
                activity.getUserId(),
                activity.getType(),
                activity.getDuration(),
                activity.getCaloriesBurned(),
                activity.getStartTime(),
                activity.getAdditionalMetrics(),
                activity.getCreatedAt(),
                activity.getUpdatedAt()
        );
    }
}
