package com.matchme.server.service;

import com.matchme.server.entity.Recommendation;
import com.matchme.server.entity.RecommendationPreferences;
import com.matchme.server.entity.User;
import com.matchme.server.repository.RecommendationRepository;
import com.matchme.server.repository.RecommendationPreferencesRepository;
import com.matchme.server.repository.UserRepository;
import com.matchme.server.repository.ConnectionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest
public class RecommendationServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RecommendationRepository recommendationRepository;

    @Mock
    private ConnectionRepository connectionRepository;

    @Mock
    private UserService userService;

    @Mock
    private RecommendationPreferencesRepository preferencesRepository;

    private RecommendationService recommendationService;

    @BeforeEach
    void setUp() {
        MockitoAnnotations.openMocks(this);
        recommendationService = new RecommendationService();

        // Use reflection to inject mocks
        try {
            java.lang.reflect.Field userRepoField = RecommendationService.class.getDeclaredField("userRepository");
            userRepoField.setAccessible(true);
            userRepoField.set(recommendationService, userRepository);

            java.lang.reflect.Field recRepoField = RecommendationService.class
                    .getDeclaredField("recommendationRepository");
            recRepoField.setAccessible(true);
            recRepoField.set(recommendationService, recommendationRepository);

            java.lang.reflect.Field connRepoField = RecommendationService.class
                    .getDeclaredField("connectionRepository");
            connRepoField.setAccessible(true);
            connRepoField.set(recommendationService, connectionRepository);

            java.lang.reflect.Field userServiceField = RecommendationService.class.getDeclaredField("userService");
            userServiceField.setAccessible(true);
            userServiceField.set(recommendationService, userService);

            java.lang.reflect.Field prefRepoField = RecommendationService.class
                    .getDeclaredField("preferencesRepository");
            prefRepoField.setAccessible(true);
            prefRepoField.set(recommendationService, preferencesRepository);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    @Test
    void testCalculateMatchScore() {
        // Create test users
        User user1 = new User();
        user1.setId(1L);
        user1.setAge(25);
        user1.setInterests("music, sports, travel");
        user1.setMusicPreferences("rock, pop");
        user1.setFoodPreferences("italian, chinese");
        user1.setLifestyle("active, social");

        User user2 = new User();
        user2.setId(2L);
        user2.setAge(27);
        user2.setInterests("music, movies, travel");
        user2.setMusicPreferences("rock, jazz");
        user2.setFoodPreferences("italian, mexican");
        user2.setLifestyle("active, creative");

        // Create default preferences
        RecommendationPreferences preferences = new RecommendationPreferences();
        preferences.setAgeWeight(0.2);
        preferences.setInterestsWeight(0.45);
        preferences.setMusicWeight(0.15);
        preferences.setFoodWeight(0.1);
        preferences.setLifestyleWeight(0.1);

        // Mock the preferences repository
        when(preferencesRepository.findByUserId(1L)).thenReturn(Optional.of(preferences));

        // Test the match score calculation
        try {
            java.lang.reflect.Method calculateMethod = RecommendationService.class
                    .getDeclaredMethod("calculateMatchScore", User.class, User.class);
            calculateMethod.setAccessible(true);
            Double score = (Double) calculateMethod.invoke(recommendationService, user1, user2);

            assertNotNull(score);
            assertTrue(score > 0.0, "Match score should be greater than 0");
            assertTrue(score <= 1.0, "Match score should be at most 1.0");

            System.out.println("Match score: " + score);
        } catch (Exception e) {
            e.printStackTrace();
            fail("Failed to calculate match score: " + e.getMessage());
        }
    }

    @Test
    void testGetRecommendationsWithNoCurrentUser() {
        when(userService.getCurrentUser()).thenReturn(null);

        List<com.matchme.server.dto.RecommendationResponse> recommendations = recommendationService
                .getRecommendations();

        assertNotNull(recommendations);
        assertTrue(recommendations.isEmpty());
    }

    @Test
    void testGetRecommendationsWithIncompleteProfile() {
        User user = new User();
        user.setId(1L);
        user.setProfileCompleted(false);

        when(userService.getCurrentUser()).thenReturn(user);

        List<com.matchme.server.dto.RecommendationResponse> recommendations = recommendationService
                .getRecommendations();

        assertNotNull(recommendations);
        assertTrue(recommendations.isEmpty());
    }
}
