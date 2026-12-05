package com.smartfit.userservice.service;

import com.smartfit.userservice.dto.SessionSummary;
import com.smartfit.userservice.dto.UserResponse;
import com.smartfit.userservice.exception.AuthException;
import com.smartfit.userservice.model.TokenStatus;
import com.smartfit.userservice.model.User;
import com.smartfit.userservice.model.UserStatus;
import com.smartfit.userservice.repository.RefreshTokenRepository;
import com.smartfit.userservice.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuthService authService;

    public UserService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuthService authService
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public boolean isUserActive(String userId) {
        return userRepository.findById(userId)
                .map(user -> user.getStatus() == UserStatus.ACTIVE)
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));
        return authService.toUserResponse(user);
    }

    @Transactional(readOnly = true)
    public List<SessionSummary> getUserSessions(String userId) {
        return refreshTokenRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .limit(20)
                .map(token -> new SessionSummary(
                        token.getFamilyId(),
                        token.getStatus().name(),
                        token.getCreatedAt(),
                        token.getExpiresAt()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public long getActiveSessionCount(String userId) {
        return refreshTokenRepository.countByUserIdAndStatus(userId, TokenStatus.ACTIVE);
    }
}
