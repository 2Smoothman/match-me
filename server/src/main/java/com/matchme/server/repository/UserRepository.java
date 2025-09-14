package com.matchme.server.repository;

import com.matchme.server.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
       Optional<User> findByEmail(String email);

       boolean existsByEmail(String email);

       @Query("SELECT u FROM User u WHERE u.firstName IS NOT NULL AND u.lastName IS NOT NULL " +
                     "AND u.age IS NOT NULL AND u.id != :userId")
       List<User> findPotentialMatches(@Param("userId") Long userId);

       @Query("SELECT u FROM User u WHERE u.firstName IS NOT NULL AND u.lastName IS NOT NULL " +
                     "AND u.age IS NOT NULL AND u.id != :userId AND u.location = :location")
       List<User> findPotentialMatchesByLocation(@Param("userId") Long userId, @Param("location") String location);

       @Query(value = "SELECT u.* FROM users u WHERE u.first_name IS NOT NULL AND u.last_name IS NOT NULL " +
                     "AND u.age IS NOT NULL AND u.id != :userId " +
                     "AND (6371 * acos(cos(radians(:lat)) * cos(radians(u.latitude)) * " +
                     "cos(radians(u.longitude) - radians(:lng)) + sin(radians(:lat)) * " +
                     "sin(radians(u.latitude)))) <= :maxDistance", nativeQuery = true)
       List<User> findPotentialMatchesWithinDistance(@Param("userId") Long userId,
                     @Param("lat") Double latitude,
                     @Param("lng") Double longitude,
                     @Param("maxDistance") Integer maxDistance);
}