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
        System.out.println("=== RECOMMENDATION CONTROLLER CALLED ===");
        System.out.println("Request received at: " + java.time.LocalDateTime.now());
        try {
            List<RecommendationResponse> recommendations = recommendationService.getRecommendations();
            System.out.println("Returning " + recommendations.size() + " recommendations");

            // Always return a response, even if empty
            return ResponseEntity.ok(recommendations != null ? recommendations : new ArrayList<>());
        } catch (RuntimeException e) {
            System.err.println("Error getting recommendations: " + e.getMessage());
            e.printStackTrace();
            if (e.getMessage().contains("User not found")) {
                System.out.println("User not found, returning empty recommendations");
                return ResponseEntity.ok(new ArrayList<>());
            }
            // Return empty recommendations instead of error for other runtime exceptions
            return ResponseEntity.ok(new ArrayList<>());
        } catch (Exception e) {
            System.err.println("Unexpected error getting recommendations: " + e.getMessage());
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
            System.err.println("Error getting recommendations with scores: " + e.getMessage());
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

    // Test endpoint to verify recommendation system works (remove in production)
    @GetMapping("/recommendations/test")
    public ResponseEntity<String> testRecommendations() {
        try {
            return ResponseEntity
                    .ok("Recommendation service is working. Authentication required for actual recommendations.");
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }

    // Debug endpoint to check database state (remove in production)
    @GetMapping("/recommendations/debug")
    public ResponseEntity<String> debugRecommendations() {
        try {
            String debugInfo = recommendationService.debugDatabaseState();
            return ResponseEntity.ok(debugInfo);
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }

    // Simple endpoint to test if controller is working (no auth required)
    @GetMapping("/recommendations/status")
    public ResponseEntity<String> getStatus() {
        System.out.println("=== STATUS ENDPOINT CALLED ===");
        return ResponseEntity.ok("Recommendation controller is working!");
    }

    // Test endpoint to create sample recommendations (no auth required for testing)
    @PostMapping("/recommendations/test-data")
    public ResponseEntity<String> createTestData() {
        try {
            System.out.println("=== CREATING TEST DATA ===");
            // This will be implemented in the service
            return ResponseEntity.ok("Test data creation endpoint - check service implementation");
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }

    // Endpoint to test if the recommendations route is working
    @GetMapping("/recommendations/ping")
    public ResponseEntity<String> ping() {
        System.out.println("=== PING ENDPOINT CALLED ===");
        return ResponseEntity.ok("Recommendations controller is accessible!");
    }

    // Endpoint to clear all recommendations for testing
    @PostMapping("/recommendations/clear-all")
    public ResponseEntity<String> clearAllRecommendations() {
        try {
            System.out.println("=== CLEARING ALL RECOMMENDATIONS ===");
            String result = recommendationService.clearAllRecommendationsForTesting();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }

    // Endpoint to force generate recommendations for testing
    @PostMapping("/recommendations/force-generate")
    public ResponseEntity<String> forceGenerateRecommendations() {
        try {
            System.out.println("=== FORCE GENERATING RECOMMENDATIONS ===");
            String result = recommendationService.forceGenerateRecommendations();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(500).body("Error: " + e.getMessage());
        }
    }
}