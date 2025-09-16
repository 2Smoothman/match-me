import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import Navigation from "./Navigation";
import axios from "axios";
import "./Recommendations.css";

interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  about: string;
  profilePictureUrl: string;
  age: number;
  gender: string;
  lookingFor: string;
  location: string;
  latitude: number;
  longitude: number;
  isOnline: boolean;
}

interface UserBio {
  id: number;
  interests: string;
  musicPreferences: string;
  foodPreferences: string;
  lifestyle: string;
  gender: string;
  lookingFor: string;
  age: number;
}

interface RecommendationCard {
  profile: UserProfile;
  bio: UserBio;
  distance?: number;
  matchScore?: number;
}

const Recommendations: React.FC = () => {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<RecommendationCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dismissingIds, setDismissingIds] = useState<Set<number>>(new Set());
  const [currentUserLocation, setCurrentUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distancesCalculated, setDistancesCalculated] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState({
    ageWeight: 0.2,
    interestsWeight: 0.45,
    musicWeight: 0.15,
    foodWeight: 0.1,
    lifestyleWeight: 0.1,
    preferredGender: null as string | null,
  });
  const [preferencesLoading, setPreferencesLoading] = useState(false);

  useEffect(() => {
    console.log("Component mounted, fetching data...");
    fetchCurrentUserLocation();
    fetchRecommendations();
    fetchPreferences();
  }, []);

  useEffect(() => {
    // Recalculate distances when current user location is available and recommendations are loaded
    console.log("Distance calculation effect triggered:", {
      currentUserLocation,
      recommendationsCount: recommendations.length,
      distancesCalculated,
    });
    if (currentUserLocation && recommendations.length > 0 && !distancesCalculated) {
      console.log("Current user location:", currentUserLocation);
      console.log("Calculating distances for", recommendations.length, "recommendations");
      const hasUndefinedDistances = recommendations.some((rec) => rec.distance === undefined);

      if (hasUndefinedDistances) {
        setRecommendations((prevRecommendations) =>
          prevRecommendations.map((recommendation) => {
            const distance =
              recommendation.profile.latitude && recommendation.profile.longitude
                ? calculateDistance(recommendation.profile.latitude, recommendation.profile.longitude)
                : undefined;
            console.log(
              `User ${recommendation.profile.firstName}: lat=${recommendation.profile.latitude}, lng=${recommendation.profile.longitude}, distance=${distance}`
            );
            return {
              ...recommendation,
              distance: distance,
            };
          })
        );
        setDistancesCalculated(true);
      }
    }
  }, [currentUserLocation, recommendations, distancesCalculated]);

  const fetchCurrentUserLocation = async () => {
    try {
      console.log("Fetching current user location...");
      const response = await axios.get("/profile");
      const profile = response.data;
      console.log("Profile response:", profile);
      console.log("Profile coordinates:", { lat: profile.latitude, lng: profile.longitude });

      if (profile.latitude && profile.longitude) {
        console.log("Setting current user location:", { lat: profile.latitude, lng: profile.longitude });
        setCurrentUserLocation({ lat: profile.latitude, lng: profile.longitude });
      } else {
        console.log("No coordinates found in profile");
      }
    } catch (error) {
      console.error("Failed to fetch current user location:", error);
    }
  };

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError("");
      setDistancesCalculated(false); // Reset flag when fetching new recommendations

      console.log("Fetching recommendations...");
      // Get recommendations with match scores
      const recommendationResponse = await axios.get("/recommendations/with-scores");
      console.log("Raw API response:", recommendationResponse);
      console.log("Response status:", recommendationResponse.status);
      console.log("Response data:", recommendationResponse.data);

      // Handle both array and object responses
      let recommendationsData: { userId: number; matchScore: number }[] = [];

      if (Array.isArray(recommendationResponse.data)) {
        recommendationsData = recommendationResponse.data;
      } else if (recommendationResponse.data && Array.isArray(recommendationResponse.data.data)) {
        recommendationsData = recommendationResponse.data.data;
      } else if (recommendationResponse.data && Array.isArray(recommendationResponse.data.content)) {
        recommendationsData = recommendationResponse.data.content;
      }

      console.log("Parsed recommendations data:", recommendationsData);

      if (recommendationsData.length === 0) {
        setRecommendations([]);
        return;
      }

      // Fetch detailed information for each recommendation
      const recommendationCards: RecommendationCard[] = [];

      for (const recommendation of recommendationsData) {
        try {
          console.log(`Processing recommendation:`, recommendation);
          console.log(`Fetching profile and bio for userId: ${recommendation.userId}`);

          // Fetch profile using the regular endpoint (now includes recommendation access logic)
          const profileResponse = await axios.get(`/users/${recommendation.userId}/profile`);
          console.log(`Profile response for user ${recommendation.userId}:`, profileResponse.data);

          // Fetch bio using the regular endpoint (now includes recommendation access logic)
          let bioData = null;
          try {
            const bioResponse = await axios.get(`/users/${recommendation.userId}/bio`);
            bioData = bioResponse.data;
            console.log(`Bio response for user ${recommendation.userId}:`, bioData);
          } catch (bioError) {
            console.log(`No bio data for user ${recommendation.userId}, using defaults`);
            // Create default bio data structure
            bioData = {
              id: recommendation.userId,
              interests: "",
              musicPreferences: "",
              foodPreferences: "",
              lifestyle: "",
              gender: profileResponse.data.gender || "",
              lookingFor: profileResponse.data.lookingFor || "",
              age: profileResponse.data.age || 0,
            };
          }

          recommendationCards.push({
            profile: profileResponse.data,
            bio: bioData,
            distance: undefined, // Will be calculated after current user location is loaded
            matchScore: recommendation.matchScore,
          });
        } catch (error) {
          console.error(`Failed to fetch data for user ${recommendation.userId}:`, error);
          console.error(`Error details:`, error.response?.data);
        }
      }

      // Sort by match score (highest first)
      recommendationCards.sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

      console.log("Final recommendation cards:", recommendationCards);

      // Calculate distances if current user location is available
      if (currentUserLocation) {
        console.log("Calculating distances immediately...");
        const cardsWithDistance = recommendationCards.map((recommendation) => {
          const distance =
            recommendation.profile.latitude && recommendation.profile.longitude
              ? calculateDistance(recommendation.profile.latitude, recommendation.profile.longitude)
              : undefined;
          console.log(
            `User ${recommendation.profile.firstName}: lat=${recommendation.profile.latitude}, lng=${recommendation.profile.longitude}, distance=${distance}`
          );
          return {
            ...recommendation,
            distance: distance,
          };
        });
        setRecommendations(cardsWithDistance);
      } else {
        setRecommendations(recommendationCards);
      }
    } catch (error) {
      console.error("Failed to fetch recommendations:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response,
        status: error.response?.status,
        data: error.response?.data,
      });
      setError("Failed to load recommendations: " + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const calculateDistance = (userLat: number, userLng: number): number => {
    if (!currentUserLocation) return 0;
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((userLat - currentUserLocation.lat) * Math.PI) / 180;
    const dLng = ((userLng - currentUserLocation.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((currentUserLocation.lat * Math.PI) / 180) *
        Math.cos((userLat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  const handleDismiss = async (userId: number) => {
    try {
      setDismissingIds((prev) => new Set(prev).add(userId));

      await axios.post(`/recommendations/${userId}/dismiss`);

      // Remove the dismissed recommendation from the list
      setRecommendations((prev) => prev.filter((rec) => rec.profile.id !== userId));
    } catch (error) {
      console.error("Failed to dismiss recommendation:", error);
      setError("Failed to dismiss recommendation. Please try again.");
    } finally {
      setDismissingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const handleConnect = async (userId: number) => {
    try {
      await axios.post(`/connections/request/${userId}`);

      // Remove the user from recommendations after sending connection request
      setRecommendations((prev) => prev.filter((rec) => rec.profile.id !== userId));

      // You might want to show a success message here
      console.log("Connection request sent successfully");
    } catch (error) {
      console.error("Failed to send connection request:", error);
      setError("Failed to send connection request. Please try again.");
    }
  };

  const formatPreferences = (preferences: string, maxItems: number = 3): string => {
    if (!preferences) return "";
    const items = preferences.split(", ").slice(0, maxItems);
    return items.join(", ") + (preferences.split(", ").length > maxItems ? "..." : "");
  };

  const getCompatibilityBadge = (matchScore?: number): string => {
    if (matchScore !== undefined) {
      const percentage = Math.round(matchScore * 100);
      return `${percentage}% Match`;
    }
    return "-- Match";
  };

  const fetchPreferences = async () => {
    try {
      const response = await axios.get("/recommendations/preferences");
      setPreferences(response.data);
    } catch (error) {
      console.error("Failed to fetch preferences:", error);
    }
  };

  const updatePreferences = async () => {
    setPreferencesLoading(true);
    try {
      await axios.put("/recommendations/preferences", preferences);
      setShowPreferences(false);
      // Refresh recommendations with new weights
      await fetchRecommendations();
    } catch (error) {
      console.error("Failed to update preferences:", error);
    } finally {
      setPreferencesLoading(false);
    }
  };

  const handlePreferenceChange = (key: string, value: number) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const resetToDefaults = () => {
    setPreferences({
      ageWeight: 0.2,
      interestsWeight: 0.45,
      musicWeight: 0.15,
      foodWeight: 0.1,
      lifestyleWeight: 0.1,
      preferredGender: null,
    });
  };

  if (!user?.profileCompleted) {
    return (
      <div className="recommendations-page">
        <Navigation />
        <div className="page-content">
          <div className="incomplete-profile-message">
            <h2>Complete Your Profile</h2>
            <p>Please complete your profile to start receiving personalized recommendations.</p>
            <a href="/profile" className="complete-profile-btn">
              Complete Profile
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="recommendations-page">
        <Navigation />
        <div className="page-content">
          <h1>Recommendations</h1>
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Finding your perfect matches...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="recommendations-page">
      <Navigation />
      <div className="page-content">
        <div className="recommendations-header">
          <div className="header-content">
            <div>
              <h1>Recommended for You</h1>
              <p>Based on your interests, preferences, and location</p>
            </div>

            <button className="preferences-btn" onClick={() => setShowPreferences(!showPreferences)}>
              ⚙️ Customize Algorithm
            </button>
          </div>
          {error && <div className="error-message">{error}</div>}
        </div>

        {showPreferences && (
          <div className="preferences-panel">
            <h3>Customize Recommendation Weights</h3>
            <p>Adjust how much each factor influences your matches (must total 100%)</p>

            <div className="preferences-grid">
              <div className="preference-item">
                <label>Age Compatibility</label>
                <div className="slider-container">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={preferences.ageWeight}
                    onChange={(e) => handlePreferenceChange("ageWeight", parseFloat(e.target.value))}
                  />
                  <span>{Math.round(preferences.ageWeight * 100)}%</span>
                </div>
              </div>

              <div className="preference-item">
                <label>Interests</label>
                <div className="slider-container">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={preferences.interestsWeight}
                    onChange={(e) => handlePreferenceChange("interestsWeight", parseFloat(e.target.value))}
                  />
                  <span>{Math.round(preferences.interestsWeight * 100)}%</span>
                </div>
              </div>

              <div className="preference-item">
                <label>Music Preferences</label>
                <div className="slider-container">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={preferences.musicWeight}
                    onChange={(e) => handlePreferenceChange("musicWeight", parseFloat(e.target.value))}
                  />
                  <span>{Math.round(preferences.musicWeight * 100)}%</span>
                </div>
              </div>

              <div className="preference-item">
                <label>Food Preferences</label>
                <div className="slider-container">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={preferences.foodWeight}
                    onChange={(e) => handlePreferenceChange("foodWeight", parseFloat(e.target.value))}
                  />
                  <span>{Math.round(preferences.foodWeight * 100)}%</span>
                </div>
              </div>

              <div className="preference-item">
                <label>Lifestyle</label>
                <div className="slider-container">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={preferences.lifestyleWeight}
                    onChange={(e) => handlePreferenceChange("lifestyleWeight", parseFloat(e.target.value))}
                  />
                  <span>{Math.round(preferences.lifestyleWeight * 100)}%</span>
                </div>
              </div>

              <div className="preference-item">
                <label>Gender Preference</label>
                <div className="gender-selector">
                  <select
                    value={preferences.preferredGender || ""}
                    onChange={(e) => handlePreferenceChange("preferredGender", e.target.value || null)}
                  >
                    <option value="">Any Gender</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="preferences-actions">
              <button onClick={resetToDefaults} className="reset-btn">
                Reset to Defaults
              </button>

              <button onClick={updatePreferences} className="save-btn" disabled={preferencesLoading}>
                {preferencesLoading ? "Saving..." : "Save & Refresh"}
              </button>
            </div>
          </div>
        )}

        {recommendations.length === 0 ? (
          <div className="no-recommendations">
            <div className="no-recommendations-content">
              <h3>No recommendations available</h3>
              <p>We couldn't find any matches for you right now. Try:</p>
              <ul>
                <li>Updating your profile with more interests</li>
                <li>Expanding your location range</li>
                <li>Checking back later for new users</li>
              </ul>
              <button onClick={fetchRecommendations} className="refresh-btn">
                Refresh Recommendations
              </button>
            </div>
          </div>
        ) : (
          <div className="recommendations-grid">
            {recommendations.map((recommendation) => (
              <div key={recommendation.profile.id} className="recommendation-card">
                <div className="card-header">
                  <div className="profile-picture">
                    {recommendation.profile.profilePictureUrl === "👤" ? (
                      <div className="default-avatar">👤</div>
                    ) : (
                      <img
                        src={`http://localhost:8080${recommendation.profile.profilePictureUrl}`}
                        alt={`${recommendation.profile.firstName}'s profile`}
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          target.style.display = "none";
                          const nextElement = target.nextElementSibling as HTMLElement;
                          if (nextElement) nextElement.style.display = "flex";
                        }}
                      />
                    )}
                    <div className="default-avatar" style={{ display: "none" }}>
                      👤
                    </div>
                  </div>

                  <div className="online-indicator">
                    {recommendation.profile.isOnline && <span className="online-dot"></span>}
                  </div>

                  <div className="compatibility-badge">{getCompatibilityBadge(recommendation.matchScore)}</div>
                </div>

                <div className="card-content">
                  <h3 className="user-name">
                    {recommendation.profile.firstName} {recommendation.profile.lastName}
                  </h3>

                  <div className="user-details">
                    <span className="age-gender">
                      👤 {recommendation.profile.age}, {recommendation.profile.gender}
                    </span>
                    <span className="looking-for">💫 Looking for: {recommendation.profile.lookingFor}</span>
                    <span className="location">
                      📍 {recommendation.profile.location}
                      {recommendation.distance !== undefined && recommendation.distance > 0 && (
                        <span className="distance"> • {recommendation.distance} km away</span>
                      )}
                    </span>
                  </div>

                  {recommendation.profile.about && (
                    <div className="about-section">
                      <span className="about-label">💬 About:</span>
                      <p className="about-text">
                        {recommendation.profile.about.length > 120
                          ? `${recommendation.profile.about.substring(0, 120)}...`
                          : recommendation.profile.about}
                      </p>
                    </div>
                  )}

                  <div className="preferences-section">
                    {recommendation.bio.interests && (
                      <div className="preference-item">
                        <span className="preference-label">🎯 Interests:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.interests)}</span>
                      </div>
                    )}

                    {recommendation.bio.musicPreferences && (
                      <div className="preference-item">
                        <span className="preference-label">🎵 Music:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.musicPreferences, 2)}</span>
                      </div>
                    )}

                    {recommendation.bio.foodPreferences && (
                      <div className="preference-item">
                        <span className="preference-label">🍽️ Food:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.foodPreferences, 2)}</span>
                      </div>
                    )}

                    {recommendation.bio.lifestyle && (
                      <div className="preference-item">
                        <span className="preference-label">🌱 Lifestyle:</span>
                        <span className="preference-value">{recommendation.bio.lifestyle}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="card-actions">
                  <button
                    className="dismiss-btn"
                    onClick={() => handleDismiss(recommendation.profile.id)}
                    disabled={dismissingIds.has(recommendation.profile.id)}
                  >
                    {dismissingIds.has(recommendation.profile.id) ? "..." : "Pass"}
                  </button>

                  <button className="connect-btn" onClick={() => handleConnect(recommendation.profile.id)}>
                    Connect
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Recommendations;
