package com.smartfit.userservice.service;

import com.smartfit.userservice.dto.LoginRequest;
import com.smartfit.userservice.dto.SignupRequest;
import com.smartfit.userservice.exception.AuthException;
import com.smartfit.userservice.model.RefreshToken;
import com.smartfit.userservice.model.TokenStatus;
import com.smartfit.userservice.model.User;
import com.smartfit.userservice.model.UserStatus;
import com.smartfit.userservice.repository.RefreshTokenRepository;
import com.smartfit.userservice.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private TokenHashService tokenHashService;

    @BeforeEach
    void cleanDb() {
        refreshTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void signupLoginAndRefreshRotationLifecycle() {
        AuthService.IssuedSession signup = authService.signup(
                new SignupRequest("runner@smartfit.io", "SecurePass123", "Alex", "Mercer")
        );
        assertNotNull(signup.authResponse().accessToken());
        assertNotNull(signup.rawRefreshToken());

        String x1 = signup.rawRefreshToken();
        String x1Hash = tokenHashService.hashToken(x1);
        RefreshToken storedX1 = refreshTokenRepository.findById(x1Hash).orElseThrow();
        assertEquals(TokenStatus.ACTIVE, storedX1.getStatus());

        // Rotate X1 -> X2
        AuthService.IssuedSession rotated = authService.refresh(x1);
        String x2 = rotated.rawRefreshToken();
        assertNotEquals(x1, x2);

        RefreshToken updatedX1 = refreshTokenRepository.findById(x1Hash).orElseThrow();
        assertEquals(TokenStatus.USED, updatedX1.getStatus());

        RefreshToken storedX2 = refreshTokenRepository.findById(tokenHashService.hashToken(x2)).orElseThrow();
        assertEquals(TokenStatus.ACTIVE, storedX2.getStatus());
        assertEquals(storedX1.getFamilyId(), storedX2.getFamilyId());

        // Login creates a second independent session family
        AuthService.IssuedSession login = authService.login(
                new LoginRequest("runner@smartfit.io", "SecurePass123")
        );
        assertNotNull(login.authResponse().accessToken());
        assertEquals(2L, userService.getActiveSessionCount(signup.authResponse().user().id()));
    }

    @Test
    void refreshReuseDetectionRevokesActiveTokenInFamily() {
        AuthService.IssuedSession signup = authService.signup(
                new SignupRequest("theft@smartfit.io", "SecurePass123", "Sam", "Ray")
        );
        String x1 = signup.rawRefreshToken();

        // Legitimate user rotates X1 -> X2
        AuthService.IssuedSession rotated = authService.refresh(x1);
        String x2 = rotated.rawRefreshToken();

        // Attacker replays stolen X1 -> triggers reuse detection and revokes X2
        AuthException ex = assertThrows(AuthException.class, () -> authService.refresh(x1));
        assertEquals("TOKEN_REUSE_DETECTED", ex.getCode());

        RefreshToken storedX2 = refreshTokenRepository.findById(tokenHashService.hashToken(x2)).orElseThrow();
        assertEquals(TokenStatus.REVOKED, storedX2.getStatus());

        // Now legitimate user trying to use X2 is also locked out
        AuthException x2Ex = assertThrows(AuthException.class, () -> authService.refresh(x2));
        assertEquals("SESSION_REVOKED", x2Ex.getCode());
    }

    @Test
    void expiredRefreshTokenIsMarkedUsedAndRejected() {
        AuthService.IssuedSession signup = authService.signup(
                new SignupRequest("expired@smartfit.io", "SecurePass123", "Mia", "Lin")
        );
        String raw = signup.rawRefreshToken();
        String hash = tokenHashService.hashToken(raw);

        RefreshToken token = refreshTokenRepository.findById(hash).orElseThrow();
        token.setExpiresAt(Instant.now().minus(1, ChronoUnit.MINUTES));
        refreshTokenRepository.save(token);

        AuthException ex = assertThrows(AuthException.class, () -> authService.refresh(raw));
        assertEquals("REFRESH_TOKEN_EXPIRED", ex.getCode());

        RefreshToken updated = refreshTokenRepository.findById(hash).orElseThrow();
        assertEquals(TokenStatus.USED, updated.getStatus());
    }

    @Test
    void logoutMarksOnlyCurrentRefreshTokenUsedAndValidatesActiveUser() {
        AuthService.IssuedSession signup = authService.signup(
                new SignupRequest("logout@smartfit.io", "SecurePass123", "Leo", "Vance")
        );
        String userId = signup.authResponse().user().id();
        assertTrue(userService.isUserActive(userId));

        authService.logout(signup.rawRefreshToken());

        List<RefreshToken> tokens = refreshTokenRepository.findByUserIdOrderByCreatedAtDesc(userId);
        assertEquals(1, tokens.size());
        assertEquals(TokenStatus.USED, tokens.get(0).getStatus());

        // User account itself stays active for other devices
        User user = userRepository.findById(userId).orElseThrow();
        assertEquals(UserStatus.ACTIVE, user.getStatus());
        assertTrue(userService.isUserActive(userId));
    }
}
