package com.matchme.server.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "recommendation_preferences")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecommendationPreferences {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "age_weight", nullable = false)
    private Double ageWeight = 0.2; // Default 20%

    @Column(name = "interests_weight", nullable = false)
    private Double interestsWeight = 0.45; // Default 45%

    @Column(name = "music_weight", nullable = false)
    private Double musicWeight = 0.15; // Default 15%

    @Column(name = "food_weight", nullable = false)
    private Double foodWeight = 0.1; // Default 10%

    @Column(name = "lifestyle_weight", nullable = false)
    private Double lifestyleWeight = 0.1; // Default 10%

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_gender")
    private User.Gender preferredGender; // Default null means any gender

    @Column(name = "created_at", nullable = false)
    private java.time.LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private java.time.LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = java.time.LocalDateTime.now();
        updatedAt = java.time.LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = java.time.LocalDateTime.now();
    }
}
