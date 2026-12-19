package com.aquanova.security;

import com.aquanova.entity.RevokedToken;
import com.aquanova.repository.RevokedTokenRepository;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Date;
import java.util.HexFormat;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class JwtService {

    private final RevokedTokenRepository revokedTokenRepository;

    @Value("${aquanova.jwt.secret:}")
    private String configuredSecret;

    @Getter
    @Value("${aquanova.jwt.expiration-ms:86400000}")
    private long expirationMs;

    private SecretKey signingKey;

    @PostConstruct
    void initKey() {
        if (configuredSecret != null && configuredSecret.trim().length() >= 32) {
            this.signingKey = Keys.hmacShaKeyFor(configuredSecret.trim().getBytes(StandardCharsets.UTF_8));
        } else {
            this.signingKey = Jwts.SIG.HS256.key().build();
            log.warn("JWT_SECRET environment variable is unset or under 32 bytes; generated ephemeral in-memory signing key.");
        }
    }

    public String generateToken(AquaNovaUserDetails userDetails) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(expirationMs);
        return Jwts.builder()
                .subject(userDetails.getUsername())
                .claims(Map.of(
                        "uid", userDetails.getUserId(),
                        "role", userDetails.getRole().name()
                ))
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(signingKey)
                .compact();
    }

    public String extractEmail(String token) {
        return parseClaims(token).getSubject();
    }

    public Instant extractExpiration(String token) {
        return parseClaims(token).getExpiration().toInstant();
    }

    public boolean isTokenValid(String token, AquaNovaUserDetails userDetails) {
        if (isTokenRevoked(token)) {
            return false;
        }
        Claims claims = parseClaims(token);
        String subject = claims.getSubject();
        Date exp = claims.getExpiration();
        return subject != null
                && subject.equalsIgnoreCase(userDetails.getUsername())
                && exp != null
                && exp.after(new Date())
                && userDetails.isEnabled();
    }

    @Transactional
    public void revokeToken(String token) {
        if (token == null || token.isBlank()) return;
        Instant exp;
        try {
            exp = extractExpiration(token);
        } catch (Exception e) {
            exp = Instant.now().plusMillis(expirationMs);
        }
        String hash = sha256(token);
        if (!revokedTokenRepository.existsByTokenHash(hash)) {
            revokedTokenRepository.save(RevokedToken.builder()
                    .tokenHash(hash)
                    .expiresAt(exp)
                    .build());
        }
    }

    public boolean isTokenRevoked(String token) {
        return revokedTokenRepository.existsByTokenHash(sha256(token));
    }

    private Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private String sha256(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] bytes = digest.digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(bytes);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 not available", e);
        }
    }
}
