package com.aquanova.repository;

import com.aquanova.entity.NotificationItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<NotificationItem, String> {

    @Query("""
            SELECT n FROM NotificationItem n
            WHERE (n.targetRole = :role OR n.targetRole = 'ALL')
              AND (n.targetUserId IS NULL OR n.targetUserId = :userId)
            ORDER BY n.createdAt DESC
            """)
    List<NotificationItem> findRelevantForUser(
            @Param("role") String role,
            @Param("userId") String userId
    );
}
