package com.smartfit.userservice.controller;

import com.smartfit.userservice.dto.AuthResponse;
import com.smartfit.userservice.dto.LoginRequest;
import com.smartfit.userservice.dto.SignupRequest;
import com.smartfit.userservice.exception.AuthException;
import com.smartfit.userservice.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "refresh_token";

    private final AuthService authService;
    private final long refreshExpirationDays;
    private final boolean cookieSecure;
    private final String cookieSameSite;

    public AuthController(
            AuthService authService,
            @Value("${jwt.refresh-expiration-days:7}") long refreshExpirationDays,
            @Value("${jwt.cookie-secure:false}") boolean cookieSecure,
            @Value("${jwt.cookie-same-site:Strict}") String cookieSameSite
    ) {
        this.authService = authService;
        this.refreshExpirationDays = refreshExpirationDays;
        this.cookieSecure = cookieSecure;
        this.cookieSameSite = cookieSameSite;
    }

    @PostMapping("/signup")
    public ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request) {
        AuthService.IssuedSession session = authService.signup(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(session.rawRefreshToken()).toString())
                .body(session.authResponse());
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        AuthService.IssuedSession session = authService.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(session.rawRefreshToken()).toString())
                .body(session.authResponse());
    }

    @PostMapping("/refresh")
    public ResponseEntity<Object> refresh(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken
    ) {
        try {
            AuthService.IssuedSession session = authService.refresh(refreshToken);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, buildRefreshCookie(session.rawRefreshToken()).toString())
                    .body(session.authResponse());
        } catch (AuthException ex) {
            return ResponseEntity.status(ex.getStatus())
                    .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                    .header("X-Auth-Error", ex.getCode())
                    .body(Map.of(
                            "error", ex.getCode(),
                            "message", ex.getMessage()
                    ));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(
            @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshToken
    ) {
        authService.logout(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .body(Map.of("message", "Logged out successfully"));
    }

    private ResponseCookie buildRefreshCookie(String rawRefreshToken) {
        return ResponseCookie.from(REFRESH_COOKIE_NAME, rawRefreshToken)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/auth")
                .maxAge(Duration.ofDays(refreshExpirationDays))
                .build();
    }

    private ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite(cookieSameSite)
                .path("/auth")
                .maxAge(0)
                .build();
    }
}
