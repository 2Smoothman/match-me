package com.matchme.server.dto;

import com.matchme.server.entity.RecommendationPreferences;
import lombok.Data;

@Data
public class RecommendationPreferencesResponse {
    private Long id;
    private Double ageWeight;
    private Double interestsWeight;
    private Double musicWeight;
    private Double foodWeight;
    private Double lifestyleWeight;

    public static RecommendationPreferencesResponse fromPreferences(RecommendationPreferences preferences) {
        RecommendationPreferencesResponse response = new RecommendationPreferencesResponse();
        response.setId(preferences.getId());
        response.setAgeWeight(preferences.getAgeWeight());
        response.setInterestsWeight(preferences.getInterestsWeight());
        response.setMusicWeight(preferences.getMusicWeight());
        response.setFoodWeight(preferences.getFoodWeight());
        response.setLifestyleWeight(preferences.getLifestyleWeight());
        return response;
    }
}
