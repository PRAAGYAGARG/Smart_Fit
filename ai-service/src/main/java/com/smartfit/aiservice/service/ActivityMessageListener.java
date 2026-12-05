package com.smartfit.aiservice.service;

import com.smartfit.aiservice.model.ActivityEvent;
import com.smartfit.aiservice.model.Recommendation;
import com.smartfit.aiservice.repository.RecommendationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

@Service
public class ActivityMessageListener {

    private static final Logger log = LoggerFactory.getLogger(ActivityMessageListener.class);

    private final ActivityAiService activityAiService;
    private final RecommendationRepository recommendationRepository;

    public ActivityMessageListener(
            ActivityAiService activityAiService,
            RecommendationRepository recommendationRepository
    ) {
        this.activityAiService = activityAiService;
        this.recommendationRepository = recommendationRepository;
    }

    @KafkaListener(
            topics = "${kafka.topic.name}",
            groupId = "activity-processor-group"
    )
    public void processActivity(ActivityEvent activity) {
        log.info("Received activity from Kafka for AI processing: activityId={}, userId={}, type={}",
                activity.getId(), activity.getUserId(), activity.getType());

        if (activity.getId() != null && recommendationRepository.findByActivityId(activity.getId()).isPresent()) {
            log.info("Recommendation already exists for activityId={}, skipping duplicate", activity.getId());
            return;
        }

        Recommendation recommendation = activityAiService.generateRecommendation(activity);
        recommendationRepository.save(recommendation);
        log.info("Saved AI recommendation for activityId={} using source={}",
                activity.getId(), recommendation.getSource());
    }
}
