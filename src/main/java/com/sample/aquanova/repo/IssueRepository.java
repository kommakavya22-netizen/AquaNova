package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;

import jakarta.persistence.LockModeType;

@Repository
public interface IssueRepository
        extends JpaRepository<WaterIssue, Long> {

    List<WaterIssue> findByReporter(User reporter);

    List<WaterIssue> findByStatus(String status);

    List<WaterIssue> findByPriorityLevel(String priorityLevel);

    List<WaterIssue> findByCanonicalIssueIsNull();

    List<WaterIssue> findAllByOrderByReportedAtDesc();

    List<WaterIssue> findByCanonicalIssue(
            WaterIssue canonicalIssue);

    long countByCanonicalIssue(
            WaterIssue canonicalIssue);

    List<WaterIssue>
        findByCanonicalIssueIsNullOrderByReportedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM WaterIssue i WHERE i.id = :id")
    Optional<WaterIssue> findByIdForUpdate(
            @Param("id") Long id);
}