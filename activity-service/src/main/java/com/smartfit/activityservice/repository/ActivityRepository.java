package com.smartfit.activityservice.repository;

import com.smartfit.activityservice.model.Activity;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ActivityRepository extends MongoRepository<Activity, String> {

    List<Activity> findByUserIdOrderByCreatedAtDesc(String userId);
}
