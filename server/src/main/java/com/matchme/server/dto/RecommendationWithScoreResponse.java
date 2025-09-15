package com.matchme.server.dto;

import lombok.Data;
import lombok.AllArgsConstructor;

@Data
@AllArgsConstructor
public class RecommendationWithScoreResponse {
    private Long userId;
    private Double matchScore;
}
