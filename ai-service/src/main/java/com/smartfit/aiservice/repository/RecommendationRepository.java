package com.smartfit.aiservice.repository;

import com.smartfit.aiservice.model.Recommendation;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface RecommendationRepository extends MongoRepository<Recommendation, String> {

    List<Recommendation> findByUserIdOrderByCreatedAtDesc(String userId);

    Optional<Recommendation> findByActivityId(String activityId);
}
