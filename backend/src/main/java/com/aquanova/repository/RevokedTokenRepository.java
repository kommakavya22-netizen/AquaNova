package com.aquanova.repository;

import com.aquanova.entity.RevokedToken;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;

public interface RevokedTokenRepository extends JpaRepository<RevokedToken, String> {
    boolean existsByTokenHash(String tokenHash);
    void deleteByExpiresAtBefore(Instant cutoff);
}
