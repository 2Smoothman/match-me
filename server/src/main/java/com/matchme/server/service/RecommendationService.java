package com.matchme.server.service;

import com.matchme.server.dto.RecommendationResponse;
import com.matchme.server.entity.Recommendation;
import com.matchme.server.entity.User;
import com.matchme.server.repository.ConnectionRepository;
import com.matchme.server.repository.RecommendationRepository;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class RecommendationService {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private RecommendationRepository recommendationRepository;
    
    @Autowired
    private ConnectionRepository connectionRepository;
    
    @Autowired
    private UserService userService;
    
    public List<RecommendationResponse> getRecommendations() {
        User currentUser = userService.getCurrentUser();
        
        if (!currentUser.isProfileCompleted()) {
            return new ArrayList<>();
        }
        
        // Generate fresh recommendations
        generateRecommendations(currentUser);
        
        // Get top 10 recommendations
        List<Recommendation> recommendations = recommendationRepository.findTop10Recommendations(currentUser.getId());
        
        return recommendations.stream()
                .limit(10)
                .map(r -> new RecommendationResponse(r.getRecommendedUser().getId(), r.getMatchScore()))
                .collect(Collectors.toList());
    }
    
    public void dismissRecommendation(Long recommendedUserId) {
        User currentUser = userService.getCurrentUser();
        
        Optional<Recommendation> recommendation = recommendationRepository
                .findByUserIdAndRecommendedUserId(currentUser.getId(), recommendedUserId);
        
        if (recommendation.isPresent()) {
            recommendation.get().setDismissed(true);
            recommendationRepository.save(recommendation.get());
        }
    }
    
    private void generateRecommendations(User user) {
        List<User> potentialMatches;
        
        // Use location-based matching if coordinates are available
        if (user.getLatitude() != null && user.getLongitude() != null && user.getMaxDistance() != null) {
            potentialMatches = userRepository.findPotentialMatchesWithinDistance(
                    user.getId(), user.getLatitude(), user.getLongitude(), user.getMaxDistance());
        } else if (user.getLocation() != null) {
            potentialMatches = userRepository.findPotentialMatchesByLocation(user.getId(), user.getLocation());
        } else {
            potentialMatches = userRepository.findPotentialMatches(user.getId());
        }
        
        for (User potentialMatch : potentialMatches) {
            // Skip if already recommended or connected
            if (recommendationRepository.existsByUserIdAndRecommendedUserId(user.getId(), potentialMatch.getId()) ||
                connectionRepository.connectionExists(user.getId(), potentialMatch.getId())) {
                continue;
            }
            
            double matchScore = calculateMatchScore(user, potentialMatch);
            
            // Only create recommendation if match score is above threshold (60%)
            if (matchScore >= 0.1) {
                Recommendation recommendation = new Recommendation();
                recommendation.setUser(user);
                recommendation.setRecommendedUser(potentialMatch);
                recommendation.setMatchScore(matchScore);
                recommendationRepository.save(recommendation);
            }
        }
    }
    
    private double calculateMatchScore(User user1, User user2) {
        double score = 0.0;
        int factors = 0;
        
        // Age compatibility (20% weight)
        if (user1.getAge() != null && user2.getAge() != null) {
            int ageDiff = Math.abs(user1.getAge() - user2.getAge());
            double ageScore = Math.max(0, 1.0 - (ageDiff / 20.0)); // Decreases as age difference increases
            score += ageScore * 0.2;
            factors++;
        }
        
        // Interests similarity (25% weight)
        if (user1.getInterests() != null && user2.getInterests() != null) {
            double interestScore = calculateTextSimilarity(user1.getInterests(), user2.getInterests());
            score += interestScore * 0.25;
            factors++;
        }
        
        // Hobbies similarity (20% weight)
        if (user1.getHobbies() != null && user2.getHobbies() != null) {
            double hobbyScore = calculateTextSimilarity(user1.getHobbies(), user2.getHobbies());
            score += hobbyScore * 0.2;
            factors++;
        }
        
        // Music preferences similarity (15% weight)
        if (user1.getMusicPreferences() != null && user2.getMusicPreferences() != null) {
            double musicScore = calculateTextSimilarity(user1.getMusicPreferences(), user2.getMusicPreferences());
            score += musicScore * 0.15;
            factors++;
        }
        
        // Food preferences similarity (10% weight)
        if (user1.getFoodPreferences() != null && user2.getFoodPreferences() != null) {
            double foodScore = calculateTextSimilarity(user1.getFoodPreferences(), user2.getFoodPreferences());
            score += foodScore * 0.1;
            factors++;
        }
        
        // Lifestyle similarity (10% weight)
        if (user1.getLifestyle() != null && user2.getLifestyle() != null) {
            double lifestyleScore = calculateTextSimilarity(user1.getLifestyle(), user2.getLifestyle());
            score += lifestyleScore * 0.1;
            factors++;
        }
        
        // Normalize score based on available factors
        return factors > 0 ? score / (factors * 0.2) : 0.0; // Adjust for weighted average
    }
    
    private double calculateTextSimilarity(String text1, String text2) {
        if (text1 == null || text2 == null) return 0.0;
        
        // Split by comma and trim whitespace, then filter out empty strings
        String[] words1 = Arrays.stream(text1.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
                
        String[] words2 = Arrays.stream(text2.split(","))
                .map(String::trim)
                .map(String::toLowerCase)
                .filter(s -> !s.isEmpty())
                .toArray(String[]::new);
        
        Set<String> set1 = new HashSet<>(Arrays.asList(words1));
        Set<String> set2 = new HashSet<>(Arrays.asList(words2));
        
        Set<String> intersection = new HashSet<>(set1);
        intersection.retainAll(set2);
        
        Set<String> union = new HashSet<>(set1);
        union.addAll(set2);
        
        return union.isEmpty() ? 0.0 : (double) intersection.size() / union.size();
    }
} 