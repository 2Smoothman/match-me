package com.matchme.server.dto;

import lombok.Data;
import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class RecommendationResponse {
    private Long userId;
    private Double matchScore;

    // Explicit constructor to ensure compatibility
    public RecommendationResponse(Long userId, Double matchScore) {
        this.userId = userId;
        this.matchScore = matchScore;
    }
}
