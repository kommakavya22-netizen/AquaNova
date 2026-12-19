package com.sample.aquanova.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.sample.aquanova.models.IssueEvent;
import com.sample.aquanova.models.WaterIssue;
import java.util.List;

@Repository
public interface IssueEventRepository extends JpaRepository<IssueEvent, Long> {

    List<IssueEvent> findByIssueOrderByCreatedAtDesc(WaterIssue issue);
}