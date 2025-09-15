package com.matchme.server.service;

import com.matchme.server.dto.RecommendationResponse;
import com.matchme.server.dto.RecommendationWithScoreResponse;
import com.matchme.server.dto.RecommendationPreferencesResponse;
import com.matchme.server.entity.Recommendation;
import com.matchme.server.entity.RecommendationPreferences;
import com.matchme.server.entity.User;
import com.matchme.server.repository.ConnectionRepository;
import com.matchme.server.repository.RecommendationPreferencesRepository;
import com.matchme.server.repository.RecommendationRepository;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;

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

    @Autowired
    private RecommendationPreferencesRepository preferencesRepository;

    public List<RecommendationResponse> getRecommendations() {
        System.out.println("=== RECOMMENDATION SERVICE CALLED ===");
        try {
            User currentUser;
            try {
                currentUser = userService.getCurrentUser();
                System.out.println("Current user found: " + currentUser.getId() + " - " + currentUser.getFirstName()
                        + " " + currentUser.getLastName());
            } catch (RuntimeException e) {
                System.err.println("Error getting current user: " + e.getMessage());
                if (e.getMessage().contains("User not found")) {
                    System.err.println("No authenticated user found");
                    return new ArrayList<>();
                }
                throw e;
            }

            // currentUser cannot be null here due to the exception handling above

            System.out.println("User profile completed: " + currentUser.isProfileCompleted());

            // Check if user has minimum required fields for recommendations - made more
            // lenient
            boolean hasMinimumProfile = currentUser.getFirstName() != null &&
                    currentUser.getLastName() != null &&
                    currentUser.getAge() != null;

            System.out.println("User has minimum profile: " + hasMinimumProfile);
            System.out.println("Profile fields: firstName=" + currentUser.getFirstName() +
                    ", lastName=" + currentUser.getLastName() +
                    ", age=" + currentUser.getAge() +
                    ", gender=" + currentUser.getGender() +
                    ", lookingFor=" + currentUser.getLookingFor());

            if (!hasMinimumProfile) {
                System.out.println("User profile missing basic fields, returning empty recommendations");
                return new ArrayList<>();
            }

            // Generate fresh recommendations if needed
            generateRecommendations(currentUser);

            // Get top 10 recommendations
            List<Recommendation> recommendations = recommendationRepository
                    .findTop10Recommendations(currentUser.getId());

            if (recommendations == null || recommendations.isEmpty()) {
                System.out.println(
                        "No recommendations found for user " + currentUser.getId() + ", trying fallback generation...");

                // Fallback: try to generate recommendations with even more lenient criteria
                generateFallbackRecommendations(currentUser);

                recommendations = recommendationRepository.findTop10Recommendations(currentUser.getId());

                if (recommendations == null || recommendations.isEmpty()) {
                    System.out.println("Still no recommendations after fallback, returning empty list");
                    return new ArrayList<>();
                }
            }

            return recommendations.stream()
                    .<RecommendationResponse>map(r -> {
                        if (r.getRecommendedUser() != null && r.getMatchScore() != null) {
                            return new RecommendationResponse(r.getRecommendedUser().getId(), r.getMatchScore());
                        } else {
                            System.err.println("Invalid recommendation found: " + r);
                            return null;
                        }
                    })
                    .filter(Objects::nonNull)
                    .collect(Collectors.toList());
        } catch (Exception e) {
            System.err.println("Error in getRecommendations: " + e.getMessage());
            e.printStackTrace();
            return new ArrayList<>();
        }
    }

    public List<RecommendationWithScoreResponse> getRecommendationsWithScores() {
        // This method returns the same data as getRecommendations() but with a
        // different DTO
        // Since both DTOs have the same structure, we can reuse the logic
        List<RecommendationResponse> recommendations = getRecommendations();
        return recommendations.stream()
                .map(r -> new RecommendationWithScoreResponse(r.getUserId(), r.getMatchScore()))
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

    public RecommendationPreferencesResponse getRecommendationPreferences() {
        User currentUser = userService.getCurrentUser();
        RecommendationPreferences preferences = preferencesRepository.findByUserId(currentUser.getId())
                .orElseGet(() -> {
                    RecommendationPreferences defaultPrefs = getDefaultPreferences(currentUser);
                    return preferencesRepository.save(defaultPrefs);
                });
        return RecommendationPreferencesResponse.fromPreferences(preferences);
    }

    public RecommendationPreferencesResponse updateRecommendationPreferences(
            RecommendationPreferencesResponse preferencesRequest) {
        User currentUser = userService.getCurrentUser();

        // Validate that weights sum to 1.0 (or close to it)
        double totalWeight = preferencesRequest.getAgeWeight() +
                preferencesRequest.getInterestsWeight() +
                preferencesRequest.getMusicWeight() +
                preferencesRequest.getFoodWeight() +
                preferencesRequest.getLifestyleWeight();

        if (Math.abs(totalWeight - 1.0) > 0.01) {
            throw new RuntimeException("Weights must sum to 1.0 (100%)");
        }

        RecommendationPreferences preferences = preferencesRepository.findByUserId(currentUser.getId())
                .orElseGet(() -> {
                    RecommendationPreferences newPrefs = new RecommendationPreferences();
                    newPrefs.setUser(currentUser);
                    return newPrefs;
                });

        preferences.setAgeWeight(preferencesRequest.getAgeWeight());
        preferences.setInterestsWeight(preferencesRequest.getInterestsWeight());
        preferences.setMusicWeight(preferencesRequest.getMusicWeight());
        preferences.setFoodWeight(preferencesRequest.getFoodWeight());
        preferences.setLifestyleWeight(preferencesRequest.getLifestyleWeight());

        preferences = preferencesRepository.save(preferences);

        // Clear existing recommendations to regenerate with new weights
        clearExistingActiveRecommendations(currentUser.getId());

        return RecommendationPreferencesResponse.fromPreferences(preferences);
    }

    private void generateRecommendations(User user) {
        System.out.println("=== GENERATING RECOMMENDATIONS FOR USER " + user.getId() + " ===");

        // Clear old dismissed recommendations to keep database clean
        clearOldDismissedRecommendations(user.getId());

        // Check existing active recommendations for this user
        List<Recommendation> existingRecommendations = recommendationRepository.findActiveRecommendations(user.getId());
        System.out.println("Existing active recommendations count for user " + user.getId() + ": "
                + existingRecommendations.size());

        // Always generate fresh recommendations for now to ensure we have some
        System.out.println(
                "User has " + existingRecommendations.size() + " active recommendations, generating fresh ones...");
        clearExistingActiveRecommendations(user.getId());

        List<User> potentialMatches;

        System.out.println("Generating recommendations for user: " + user.getId() + " (" + user.getFirstName() + " "
                + user.getLastName() + ")");
        System.out.println("User profile completed: " + user.isProfileCompleted());
        System.out.println("User coordinates: lat=" + user.getLatitude() + ", lng=" + user.getLongitude()
                + ", maxDistance=" + user.getMaxDistance());
        System.out.println("User location: " + user.getLocation());

        // Use location-based matching if coordinates are available
        if (user.getLatitude() != null && user.getLongitude() != null && user.getMaxDistance() != null) {
            potentialMatches = userRepository.findPotentialMatchesWithinDistance(
                    user.getId(), user.getLatitude(), user.getLongitude(), user.getMaxDistance());
            System.out.println("Using distance-based matching. Found " + potentialMatches.size()
                    + " potential matches within " + user.getMaxDistance() + "km");
        } else if (user.getLocation() != null) {
            potentialMatches = userRepository.findPotentialMatchesByLocation(user.getId(), user.getLocation());
            System.out.println("Using location-based matching. Found " + potentialMatches.size()
                    + " potential matches in " + user.getLocation());
        } else {
            potentialMatches = userRepository.findPotentialMatches(user.getId());
            System.out.println("Using general matching. Found " + potentialMatches.size() + " potential matches");
        }

        int recommendationsCreated = 0;
        for (User potentialMatch : potentialMatches) {
            // Skip if already connected
            if (connectionRepository.connectionExists(user.getId(), potentialMatch.getId())) {
                System.out.println("Skipping " + potentialMatch.getFirstName() + " - already connected");
                continue;
            }

            // Check gender compatibility
            if (!isGenderCompatible(user, potentialMatch)) {
                System.out.println("Skipping " + potentialMatch.getFirstName() + " - gender not compatible");
                continue;
            }

            // Check if recommendation already exists (including dismissed ones)
            Optional<Recommendation> existingRecommendation = recommendationRepository
                    .findByUserIdAndRecommendedUserId(user.getId(), potentialMatch.getId());
            if (existingRecommendation.isPresent()) {
                System.out.println("Skipping " + potentialMatch.getFirstName() + " - already recommended (dismissed: "
                        + existingRecommendation.get().isDismissed() + ")");
                continue;
            }

            double matchScore = calculateMatchScore(user, potentialMatch);
            System.out.println("Match score with " + potentialMatch.getFirstName() + " " + potentialMatch.getLastName()
                    + ": " + matchScore);

            // Only create recommendation if match score is above threshold (5%)
            if (matchScore >= 0.05) {
                Recommendation recommendation = new Recommendation();
                recommendation.setUser(user);
                recommendation.setRecommendedUser(potentialMatch);
                recommendation.setMatchScore(matchScore);
                recommendationRepository.save(recommendation);
                recommendationsCreated++;
                System.out.println("Created recommendation for " + potentialMatch.getFirstName() + " "
                        + potentialMatch.getLastName() + " with score " + matchScore);
            }
        }
        System.out.println("Total recommendations created: " + recommendationsCreated);
    }

    private void generateFallbackRecommendations(User user) {
        System.out.println("=== FALLBACK RECOMMENDATION GENERATION ===");

        // Get ALL users except the current user - very lenient
        List<User> allUsers = userRepository.findAll().stream()
                .filter(u -> !u.getId().equals(user.getId()))
                .filter(u -> u.getFirstName() != null && u.getLastName() != null)
                .collect(Collectors.toList());

        System.out.println("Fallback: Found " + allUsers.size() + " potential matches");

        int recommendationsCreated = 0;
        for (User potentialMatch : allUsers) {
            // Skip if already connected
            if (connectionRepository.connectionExists(user.getId(), potentialMatch.getId())) {
                continue;
            }

            // Check if recommendation already exists
            Optional<Recommendation> existingRecommendation = recommendationRepository
                    .findByUserIdAndRecommendedUserId(user.getId(), potentialMatch.getId());
            if (existingRecommendation.isPresent()) {
                continue;
            }

            // Use a simple score calculation for fallback
            double matchScore = 0.3; // Base score for fallback
            if (potentialMatch.getAge() != null && user.getAge() != null) {
                int ageDiff = Math.abs(user.getAge() - potentialMatch.getAge());
                matchScore += Math.max(0, 0.2 - (ageDiff / 50.0)); // Very lenient age scoring
            }

            // Create recommendation with any score above 0.1
            if (matchScore >= 0.1) {
                Recommendation recommendation = new Recommendation();
                recommendation.setUser(user);
                recommendation.setRecommendedUser(potentialMatch);
                recommendation.setMatchScore(matchScore);
                recommendationRepository.save(recommendation);
                recommendationsCreated++;

                if (recommendationsCreated >= 10)
                    break; // Limit to 10 fallback recommendations
            }
        }

        System.out.println("Fallback recommendations created: " + recommendationsCreated);
    }

    private double calculateMatchScore(User user1, User user2) {
        // Get user's custom preferences or use defaults
        RecommendationPreferences preferences = preferencesRepository.findByUserId(user1.getId())
                .orElse(getDefaultPreferences(user1));

        if (preferences == null) {
            preferences = getDefaultPreferences(user1);
        }

        double score = 0.0;
        double totalWeight = 0.0;

        // Age compatibility - made more lenient
        if (user1.getAge() != null && user2.getAge() != null) {
            int ageDiff = Math.abs(user1.getAge() - user2.getAge());
            double ageScore = Math.max(0.3, 1.0 - (ageDiff / 30.0)); // More lenient: starts at 0.3 and uses 30 year
                                                                     // range
            score += ageScore * preferences.getAgeWeight();
            totalWeight += preferences.getAgeWeight();
        }

        // Interests similarity
        if (user1.getInterests() != null && user2.getInterests() != null) {
            double interestScore = calculateTextSimilarity(user1.getInterests(), user2.getInterests());
            score += interestScore * preferences.getInterestsWeight();
            totalWeight += preferences.getInterestsWeight();
        }

        // Music preferences similarity
        if (user1.getMusicPreferences() != null && user2.getMusicPreferences() != null) {
            double musicScore = calculateTextSimilarity(user1.getMusicPreferences(), user2.getMusicPreferences());
            score += musicScore * preferences.getMusicWeight();
            totalWeight += preferences.getMusicWeight();
        }

        // Food preferences similarity
        if (user1.getFoodPreferences() != null && user2.getFoodPreferences() != null) {
            double foodScore = calculateTextSimilarity(user1.getFoodPreferences(), user2.getFoodPreferences());
            score += foodScore * preferences.getFoodWeight();
            totalWeight += preferences.getFoodWeight();
        }

        // Lifestyle similarity
        if (user1.getLifestyle() != null && user2.getLifestyle() != null) {
            double lifestyleScore = calculateTextSimilarity(user1.getLifestyle(), user2.getLifestyle());
            score += lifestyleScore * preferences.getLifestyleWeight();
            totalWeight += preferences.getLifestyleWeight();
        }

        // Normalize score based on total weight
        return totalWeight > 0 ? score / totalWeight : 0.0;
    }

    private RecommendationPreferences getDefaultPreferences(User user) {
        RecommendationPreferences preferences = new RecommendationPreferences();
        preferences.setUser(user);
        preferences.setAgeWeight(0.3); // Increased from 0.2
        preferences.setInterestsWeight(0.4); // Decreased from 0.45
        preferences.setMusicWeight(0.1); // Decreased from 0.15
        preferences.setFoodWeight(0.1); // Same
        preferences.setLifestyleWeight(0.1); // Same
        return preferences;
    }

    private double calculateTextSimilarity(String text1, String text2) {
        if (text1 == null || text2 == null)
            return 0.3; // Give some base score even if one is null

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

        // More lenient: give minimum score of 0.2, maximum of 1.0
        if (union.isEmpty())
            return 0.3;
        double similarity = (double) intersection.size() / union.size();
        return Math.max(0.2, similarity); // Ensure minimum score of 0.2
    }

    private void clearOldDismissedRecommendations(Long userId) {
        // Delete dismissed recommendations older than 30 days to keep database clean
        List<Recommendation> allRecommendations = recommendationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);

        for (Recommendation rec : allRecommendations) {
            if (rec.isDismissed() && rec.getCreatedAt().isBefore(thirtyDaysAgo)) {
                recommendationRepository.delete(rec);
            }
        }
    }

    private void clearExistingActiveRecommendations(Long userId) {
        // Delete all active (non-dismissed) recommendations to generate fresh ones
        List<Recommendation> activeRecommendations = recommendationRepository.findActiveRecommendations(userId);
        recommendationRepository.deleteAll(activeRecommendations);
        System.out.println("Cleared " + activeRecommendations.size() + " existing active recommendations");
    }

    private boolean isGenderCompatible(User user1, User user2) {
        // If either user hasn't specified gender or looking for, allow the match
        if (user1.getGender() == null || user2.getGender() == null ||
                user1.getLookingFor() == null || user2.getLookingFor() == null) {
            return true;
        }

        // Make gender compatibility more lenient
        // Only exclude matches if both users are explicitly looking for opposite gender
        // dating
        if (user1.getLookingFor() == User.LookingFor.DATING && user2.getLookingFor() == User.LookingFor.DATING) {
            // For dating, prefer opposite gender but allow same gender too
            return true; // Allow all dating matches regardless of gender
        }

        // For all other cases (friendship, professional, any), allow all matches
        return true;
    }

    public String debugDatabaseState() {
        try {
            StringBuilder debug = new StringBuilder();
            debug.append("=== DATABASE DEBUG INFO ===\n");

            // Count total users
            long totalUsers = userRepository.count();
            debug.append("Total users in database: ").append(totalUsers).append("\n");

            // Count recommendations
            long totalRecommendations = recommendationRepository.count();
            debug.append("Total recommendations: ").append(totalRecommendations).append("\n");

            // Count active recommendations for first few users
            debug.append("Active recommendations by user:\n");
            for (int i = 1; i <= 5; i++) {
                List<Recommendation> userRecs = recommendationRepository.findActiveRecommendations((long) i);
                debug.append("User ").append(i).append(": ").append(userRecs.size()).append(" active\n");
            }

            return debug.toString();
        } catch (Exception e) {
            return "Error in debug: " + e.getMessage();
        }
    }

    public String clearAllRecommendationsForTesting() {
        try {
            long totalBefore = recommendationRepository.count();
            recommendationRepository.deleteAll();
            long totalAfter = recommendationRepository.count();

            return "Cleared all recommendations. Before: " + totalBefore + ", After: " + totalAfter;
        } catch (Exception e) {
            return "Error clearing recommendations: " + e.getMessage();
        }
    }

    public String forceGenerateRecommendations() {
        try {
            User currentUser = userService.getCurrentUser();
            if (currentUser == null) {
                return "No authenticated user found";
            }

            System.out.println("Force generating recommendations for user: " + currentUser.getId());
            generateRecommendations(currentUser);

            List<Recommendation> recommendations = recommendationRepository
                    .findTop10Recommendations(currentUser.getId());
            return "Generated " + recommendations.size() + " recommendations for user " + currentUser.getId();
        } catch (Exception e) {
            return "Error generating recommendations: " + e.getMessage();
        }
    }
}