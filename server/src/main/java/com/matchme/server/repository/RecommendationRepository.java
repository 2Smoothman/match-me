package com.matchme.server.repository;

import com.matchme.server.entity.Recommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RecommendationRepository extends JpaRepository<Recommendation, Long> {

       @Query("SELECT r FROM Recommendation r WHERE r.user.id = :userId " +
                     "AND r.isDismissed = false ORDER BY r.matchScore DESC")
       List<Recommendation> findActiveRecommendations(@Param("userId") Long userId);

       Optional<Recommendation> findByUserIdAndRecommendedUserId(Long userId, Long recommendedUserId);

       boolean existsByUserIdAndRecommendedUserId(Long userId, Long recommendedUserId);

       @Query(value = "SELECT * FROM recommendations r WHERE r.user_id = :userId " +
                     "AND r.is_dismissed = false ORDER BY r.match_score DESC LIMIT 10", nativeQuery = true)
       List<Recommendation> findTop10Recommendations(@Param("userId") Long userId);

       @Query("SELECT r FROM Recommendation r WHERE r.user.id = :userId ORDER BY r.createdAt DESC")
       List<Recommendation> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);
}