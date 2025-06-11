package com.matchme.server.controller;

import com.matchme.server.dto.RecommendationResponse;
import com.matchme.server.service.RecommendationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class RecommendationController {
    
    @Autowired
    private RecommendationService recommendationService;
    
    @GetMapping("/recommendations")
    public ResponseEntity<List<RecommendationResponse>> getRecommendations() {
        try {
            List<RecommendationResponse> recommendations = recommendationService.getRecommendations();
            return ResponseEntity.ok(recommendations);
        } catch (RuntimeException e) {
            System.err.println("Error getting recommendations: " + e.getMessage());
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
} 