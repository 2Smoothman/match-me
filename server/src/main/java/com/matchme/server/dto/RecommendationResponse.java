package com.matchme.server.dto;

import lombok.Data;
import lombok.AllArgsConstructor;

@Data
@AllArgsConstructor
public class RecommendationResponse {
    private Long userId;
    private Double matchScore;
} 