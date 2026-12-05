package com.smartfit.activityservice.service;

import com.smartfit.activityservice.dto.ActivityRequest;
import com.smartfit.activityservice.dto.ActivityResponse;
import com.smartfit.activityservice.model.Activity;
import com.smartfit.activityservice.model.ActivityType;
import com.smartfit.activityservice.repository.ActivityRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ActivityServiceTest {

    @Mock
    private ActivityRepository activityRepository;

    @Mock
    private UserValidationService userValidationService;

    @Mock
    private KafkaTemplate<String, Activity> kafkaTemplate;

    @InjectMocks
    private ActivityService activityService;

    @Test
    void trackActivityValidatesUserSavesAndPublishesToKafka() {
        ReflectionTestUtils.setField(activityService, "topicName", "activity-events");

        when(userValidationService.validateUser("user-1")).thenReturn(true);
        when(activityRepository.save(any(Activity.class))).thenAnswer(inv -> {
            Activity a = inv.getArgument(0);
            a.setId("act-101");
            return a;
        });
        when(kafkaTemplate.send(eq("activity-events"), eq("user-1"), any(Activity.class)))
                .thenReturn(CompletableFuture.completedFuture(null));

        ActivityRequest request = new ActivityRequest(
                null,
                ActivityType.TREADMILL,
                35,
                320,
                Instant.now(),
                Map.of("incline", 5, "speed", 8.5)
        );

        ActivityResponse response = activityService.trackActivity("user-1", request);
        assertEquals("act-101", response.id());
        assertEquals(ActivityType.TREADMILL, response.type());
        assertEquals(5, response.additionalMetrics().get("incline"));

        verify(userValidationService).validateUser("user-1");
        verify(activityRepository).save(any(Activity.class));
        verify(kafkaTemplate).send(eq("activity-events"), eq("user-1"), any(Activity.class));
    }

    @Test
    void trackActivityRejectsInactiveUserWithoutSavingOrPublishing() {
        ReflectionTestUtils.setField(activityService, "topicName", "activity-events");
        when(userValidationService.validateUser("removed-user")).thenReturn(false);

        ActivityRequest request = new ActivityRequest(
                null,
                ActivityType.RUNNING,
                20,
                200,
                Instant.now(),
                Map.of()
        );

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> activityService.trackActivity("removed-user", request)
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verifyNoInteractions(activityRepository);
        verifyNoInteractions(kafkaTemplate);
    }
}
