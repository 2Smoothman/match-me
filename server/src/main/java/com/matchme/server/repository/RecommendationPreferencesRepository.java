package com.matchme.server.repository;

import com.matchme.server.entity.RecommendationPreferences;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface RecommendationPreferencesRepository extends JpaRepository<RecommendationPreferences, Long> {
    Optional<RecommendationPreferences> findByUserId(Long userId);

    boolean existsByUserId(Long userId);
}
