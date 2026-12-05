package com.smartfit.userservice.service;

import com.smartfit.userservice.dto.AuthResponse;
import com.smartfit.userservice.dto.LoginRequest;
import com.smartfit.userservice.dto.SignupRequest;
import com.smartfit.userservice.dto.UserResponse;
import com.smartfit.userservice.exception.AuthException;
import com.smartfit.userservice.model.RefreshToken;
import com.smartfit.userservice.model.TokenStatus;
import com.smartfit.userservice.model.User;
import com.smartfit.userservice.model.UserRole;
import com.smartfit.userservice.model.UserStatus;
import com.smartfit.userservice.repository.RefreshTokenRepository;
import com.smartfit.userservice.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final TokenHashService tokenHashService;
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final long refreshExpirationDays;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            JwtService jwtService,
            TokenHashService tokenHashService,
            @Value("${jwt.refresh-expiration-days:7}") long refreshExpirationDays
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.tokenHashService = tokenHashService;
        this.refreshExpirationDays = refreshExpirationDays;
    }

    public record IssuedSession(AuthResponse authResponse, String rawRefreshToken) {
    }

    @Transactional
    public IssuedSession signup(SignupRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new AuthException(HttpStatus.CONFLICT, "EMAIL_ALREADY_EXISTS", "An account with this email already exists");
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFirstName(cleanOptional(request.firstName()));
        user.setLastName(cleanOptional(request.lastName()));
        user.setRole(UserRole.USER);
        user.setStatus(UserStatus.ACTIVE);

        User savedUser = userRepository.save(user);
        return issueNewSession(savedUser, UUID.randomUUID().toString());
    }

    @Transactional
    public IssuedSession login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password"));

        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ACCOUNT_REMOVED", "This account is no longer active");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
        }

        return issueNewSession(user, UUID.randomUUID().toString());
    }

    /**
     * Rotates an active refresh token (X1 -> X2) within the same family_id.
     * Detects reuse of an already-used token and revokes the latest active token in that family.
     */
    @Transactional(noRollbackFor = AuthException.class)
    public IssuedSession refresh(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "MISSING_REFRESH_TOKEN", "Refresh token cookie is missing");
        }

        String tokenHash = tokenHashService.hashToken(rawRefreshToken);
        RefreshToken existing = refreshTokenRepository.findById(tokenHash)
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "INVALID_REFRESH_TOKEN", "Session not found"));

        if (existing.getStatus() == TokenStatus.USED) {
            // Reuse detected: single write revoking the active token in this family
            int revokedCount = refreshTokenRepository.updateStatusByFamilyIdAndCurrentStatus(
                    existing.getFamilyId(),
                    TokenStatus.ACTIVE,
                    TokenStatus.REVOKED
            );
            log.warn("Refresh token reuse detected for userId={} familyId={}, revokedActiveTokens={}",
                    existing.getUserId(), existing.getFamilyId(), revokedCount);
            throw new AuthException(
                    HttpStatus.UNAUTHORIZED,
                    "TOKEN_REUSE_DETECTED",
                    "For your account safety, this session was ended due to unusual activity. Please sign in again."
            );
        }

        if (existing.getStatus() == TokenStatus.REVOKED || existing.getStatus() == TokenStatus.EXPIRED) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "SESSION_REVOKED", "Session has been revoked. Please sign in again.");
        }

        Instant now = Instant.now();
        if (now.isAfter(existing.getExpiresAt())) {
            existing.setStatus(TokenStatus.USED);
            refreshTokenRepository.save(existing);
            throw new AuthException(HttpStatus.UNAUTHORIZED, "REFRESH_TOKEN_EXPIRED", "Refresh token has expired. Please sign in again.");
        }

        User user = userRepository.findById(existing.getUserId())
                .orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "User account not found"));

        if (user.getStatus() != UserStatus.ACTIVE) {
            existing.setStatus(TokenStatus.REVOKED);
            refreshTokenRepository.save(existing);
            throw new AuthException(HttpStatus.FORBIDDEN, "ACCOUNT_REMOVED", "Account is no longer active");
        }

        // Rotate: mark previous refresh token as USED and issue next token in same family
        existing.setStatus(TokenStatus.USED);
        refreshTokenRepository.save(existing);

        return issueNewSession(user, existing.getFamilyId());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        String tokenHash = tokenHashService.hashToken(rawRefreshToken);
        refreshTokenRepository.findById(tokenHash).ifPresent(token -> {
            if (token.getStatus() == TokenStatus.ACTIVE) {
                token.setStatus(TokenStatus.USED);
                refreshTokenRepository.save(token);
            }
        });
    }

    private IssuedSession issueNewSession(User user, String familyId) {
        String rawRefreshToken = tokenHashService.generateOpaqueRefreshToken();
        String refreshHash = tokenHashService.hashToken(rawRefreshToken);
        Instant now = Instant.now();

        RefreshToken refreshEntity = new RefreshToken();
        refreshEntity.setTokenHash(refreshHash);
        refreshEntity.setStatus(TokenStatus.ACTIVE);
        refreshEntity.setUserId(user.getId());
        refreshEntity.setFamilyId(familyId);
        refreshEntity.setCreatedAt(now);
        refreshEntity.setExpiresAt(now.plus(Duration.ofDays(refreshExpirationDays)));
        refreshTokenRepository.save(refreshEntity);

        String accessToken = jwtService.generateAccessToken(user);
        AuthResponse response = new AuthResponse(
                accessToken,
                "Bearer",
                jwtService.getAccessExpirationSeconds(),
                toUserResponse(user)
        );
        return new IssuedSession(response, rawRefreshToken);
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt()
        );
    }

    private String cleanOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
