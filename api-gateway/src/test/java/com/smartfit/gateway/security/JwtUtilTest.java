package com.smartfit.gateway.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

import static org.junit.jupiter.api.Assertions.*;

class JwtUtilTest {

    private static final String SECRET = "SmartFitSuperSecretKeyForHMACSHA256TokenSigning2026SecureKey99";
    private final JwtUtil jwtUtil = new JwtUtil(SECRET);
    private final SecretKey key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));

    @Test
    void validTokenReturnsExpectedClaims() {
        String token = Jwts.builder()
                .subject("user-123")
                .claim("role", "USER")
                .claim("email", "athlete@smartfit.io")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key)
                .compact();

        Claims claims = jwtUtil.validateAndParseClaims(token);
        assertEquals("user-123", claims.getSubject());
        assertEquals("USER", claims.get("role", String.class));
        assertEquals("athlete@smartfit.io", claims.get("email", String.class));
    }

    @Test
    void expiredTokenThrowsExpiredJwtException() {
        String token = Jwts.builder()
                .subject("user-123")
                .issuedAt(new Date(System.currentTimeMillis() - 120_000))
                .expiration(new Date(System.currentTimeMillis() - 60_000))
                .signWith(key)
                .compact();

        assertThrows(ExpiredJwtException.class, () -> jwtUtil.validateAndParseClaims(token));
    }

    @Test
    void tamperedTokenThrowsSignatureException() {
        String token = Jwts.builder()
                .subject("user-123")
                .claim("role", "USER")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(key)
                .compact();

        String[] parts = token.split("\\.");
        String tampered = parts[0] + "." + parts[1] + ".invalidsignature";
        assertThrows(SignatureException.class, () -> jwtUtil.validateAndParseClaims(tampered));
    }
}
