package com.matchme.server.controller;

import com.matchme.server.dto.RecommendationResponse;
import com.matchme.server.dto.RecommendationWithScoreResponse;
import com.matchme.server.dto.RecommendationPreferencesResponse;
import com.matchme.server.service.RecommendationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.ArrayList;

@RestController
@RequestMapping("")
@CrossOrigin(origins = "http://localhost:5173")
public class RecommendationController {

    @Autowired
    private RecommendationService recommendationService;

    @GetMapping("/recommendations")
    public ResponseEntity<List<RecommendationResponse>> getRecommendations() {
        try {
            List<RecommendationResponse> recommendations = recommendationService.getRecommendations();

            // Always return a response, even if empty
            return ResponseEntity.ok(recommendations != null ? recommendations : new ArrayList<>());
        } catch (RuntimeException e) {
            e.printStackTrace();
            if (e.getMessage().contains("User not found")) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            // Return empty recommendations instead of error for other runtime exceptions
            return ResponseEntity.ok(new ArrayList<>());
        } catch (Exception e) {
            e.printStackTrace();
            // Return empty recommendations instead of error
            return ResponseEntity.ok(new ArrayList<>());
        }
    }

    @GetMapping("/recommendations/with-scores")
    public ResponseEntity<List<RecommendationWithScoreResponse>> getRecommendationsWithScores() {
        try {
            List<RecommendationWithScoreResponse> recommendations = recommendationService.getRecommendationsWithScores();
            return ResponseEntity.ok(recommendations);
        } catch (RuntimeException e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/recommendations/{userId}/dismiss")
    public ResponseEntity<Void> dismissRecommendation(@PathVariable Long userId) {
        try {
            recommendationService.dismissRecommendation(userId);
            return ResponseEntity.ok().build();
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/recommendations/preferences")
    public ResponseEntity<RecommendationPreferencesResponse> getRecommendationPreferences() {
        try {
            RecommendationPreferencesResponse preferences = recommendationService.getRecommendationPreferences();
            return ResponseEntity.ok(preferences);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PutMapping("/recommendations/preferences")
    public ResponseEntity<RecommendationPreferencesResponse> updateRecommendationPreferences(
            @RequestBody RecommendationPreferencesResponse preferencesRequest) {
        try {
            RecommendationPreferencesResponse preferences = recommendationService
                    .updateRecommendationPreferences(preferencesRequest);
            return ResponseEntity.ok(preferences);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }

}