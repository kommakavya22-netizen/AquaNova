package com.sample.aquanova.repo;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.sample.aquanova.models.IssueMediaContent;

@Repository
public interface IssueMediaContentRepository
        extends JpaRepository<IssueMediaContent, Long> {
}
