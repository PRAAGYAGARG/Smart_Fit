package com.smartfit.userservice.controller;

import com.smartfit.userservice.dto.SessionSummary;
import com.smartfit.userservice.dto.UserResponse;
import com.smartfit.userservice.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Synchronous inter-service validation endpoint used by activity-service via WebClient.
     */
    @GetMapping("/{userId}/validate")
    public ResponseEntity<Boolean> validateUser(@PathVariable String userId) {
        return ResponseEntity.ok(userService.isUserActive(userId));
    }

    @GetMapping("/{userId}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable String userId) {
        return ResponseEntity.ok(userService.getUserById(userId));
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> getCurrentUser(@RequestHeader("X-User-Id") String userId) {
        UserResponse profile = userService.getUserById(userId);
        long activeSessions = userService.getActiveSessionCount(userId);
        List<SessionSummary> sessions = userService.getUserSessions(userId);
        return ResponseEntity.ok(Map.of(
                "user", profile,
                "activeSessions", activeSessions,
                "recentTokens", sessions
        ));
    }
}
