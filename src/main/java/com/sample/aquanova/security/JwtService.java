
package com.sample.aquanova.security;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.sample.aquanova.models.User;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {

    @Value("${aquanova.jwt.secret}")
    private String secretKey;

    @Value("${aquanova.jwt.expiration}")
    private long jwtExpiration;

    private SecretKey getSigningKey() {

        byte[] keyBytes = Decoders.BASE64.decode(secretKey);

        return Keys.hmacShaKeyFor(keyBytes);
    }

    // GENERATE JWT TOKEN

    public String generateToken(User user) {

        Date issuedAt = new Date();

        Date expiration = new Date(
                issuedAt.getTime() + jwtExpiration);

        return Jwts.builder()
                .subject(user.getEmail())
                .claim("userId", user.getId())
                .claim("role", user.getRole())
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(getSigningKey())
                .compact();
    }

    // EXTRACT ALL CLAIMS

    private Claims extractAllClaims(String token) {

        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    // EXTRACT EMAIL

    public String extractEmail(String token) {

        return extractAllClaims(token).getSubject();
    }

    // EXTRACT USER ID

    public Long extractUserId(String token) {

        return extractAllClaims(token)
                .get("userId", Long.class);
    }

    // EXTRACT USER ROLE

    public String extractRole(String token) {

        return extractAllClaims(token)
                .get("role", String.class);
    }

    // EXTRACT EXPIRATION DATE

    public Date extractExpiration(String token) {

        return extractAllClaims(token).getExpiration();
    }

    // CHECK TOKEN EXPIRATION

    public boolean isTokenExpired(String token) {

        try {

            return extractExpiration(token)
                    .before(new Date());

        } catch (JwtException | IllegalArgumentException ex) {

            return true;
        }
    }

    // VALIDATE TOKEN

    public boolean isTokenValid(
            String token, String email) {

        try {

            Claims claims = extractAllClaims(token);

            return email.equals(claims.getSubject())
                    && claims.getExpiration() != null
                    && claims.getExpiration().after(new Date());

        } catch (JwtException | IllegalArgumentException ex) {

            return false;
        }
    }
}
