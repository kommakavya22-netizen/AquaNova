package com.sample.aquanova.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.sample.aquanova.models.UserProfile;

public interface UserProfileRepository
        extends JpaRepository<UserProfile, Long> {

    Optional<UserProfile> findByUser_Id(Long userId);

    List<UserProfile> findAllByUser_RoleOrderByUser_NameAsc(String role);
}
