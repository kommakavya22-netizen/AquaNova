package com.sample.aquanova.repo;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.Feedback;
import com.sample.aquanova.models.User;
import com.sample.aquanova.models.WaterIssue;

@Repository
public interface FeedbackRepository
        extends JpaRepository<Feedback, Long> {

    List<Feedback> findByIssue(WaterIssue issue);

    List<Feedback> findByUser(User user);

    boolean existsByIssueAndUser(
            WaterIssue issue, User user);

    boolean existsByWorkOrderAndUser(
            com.sample.aquanova.models.WorkOrder workOrder, User user);
}