package com.matchme.server.dto;

import com.matchme.server.entity.RecommendationPreferences;
import com.matchme.server.entity.User;
import lombok.Data;

@Data
public class RecommendationPreferencesResponse {
    private Long id;
    private Double ageWeight;
    private Double interestsWeight;
    private Double musicWeight;
    private Double foodWeight;
    private Double lifestyleWeight;
    private User.Gender preferredGender;

    public static RecommendationPreferencesResponse fromPreferences(RecommendationPreferences preferences) {
        RecommendationPreferencesResponse response = new RecommendationPreferencesResponse();
        response.setId(preferences.getId());
        response.setAgeWeight(preferences.getAgeWeight());
        response.setInterestsWeight(preferences.getInterestsWeight());
        response.setMusicWeight(preferences.getMusicWeight());
        response.setFoodWeight(preferences.getFoodWeight());
        response.setLifestyleWeight(preferences.getLifestyleWeight());
        response.setPreferredGender(preferences.getPreferredGender());
        return response;
    }
}
