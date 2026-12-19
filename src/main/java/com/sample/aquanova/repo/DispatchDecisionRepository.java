package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.DispatchDecision;

public interface DispatchDecisionRepository
        extends JpaRepository<DispatchDecision, Long> {

    List<DispatchDecision> findAllByOrderByDecidedAtDesc();

    Optional<DispatchDecision>
            findFirstByWorkOrder_IdOrderByDecidedAtDesc(
                    Long workOrderId);
}
