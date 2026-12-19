package com.aquanova.repository;

import com.aquanova.entity.TechnicianProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface TechnicianProfileRepository extends JpaRepository<TechnicianProfile, String> {
    Optional<TechnicianProfile> findByEmailIgnoreCase(String email);
    Optional<TechnicianProfile> findByUser_Id(String userId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, String id);
    List<TechnicianProfile> findByActiveTrueOrderByCreatedAtDesc();

    @Query("""
            SELECT t FROM TechnicianProfile t
            WHERE (:search IS NULL OR LOWER(t.name) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(t.id) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(t.email) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(t.assignedArea) LIKE LOWER(CONCAT('%', :search, '%'))
                OR LOWER(t.specialization) LIKE LOWER(CONCAT('%', :search, '%')))
              AND (:activeOnly IS NULL OR t.active = :activeOnly)
            ORDER BY t.createdAt DESC
            """)
    List<TechnicianProfile> searchTechnicians(
            @Param("search") String search,
            @Param("activeOnly") Boolean activeOnly
    );
}
