import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import Navigation from "./Navigation";
import axios from "axios";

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
  hobbies: string;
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

  useEffect(() => {
    console.log("Component mounted, fetching data...");
    fetchCurrentUserLocation();
    fetchRecommendations();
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
      const recommendationResponse = await axios.get("/recommendations");
      const recommendationsData: { userId: number; matchScore: number }[] = recommendationResponse.data;
      console.log("Recommendations data:", recommendationsData);

      if (recommendationsData.length === 0) {
        setRecommendations([]);
        return;
      }

      // Fetch detailed information for each recommendation
      const recommendationCards: RecommendationCard[] = [];

      for (const recommendation of recommendationsData) {
        try {
          const [profileResponse, bioResponse] = await Promise.all([
            axios.get(`/users/${recommendation.userId}/profile`),
            axios.get(`/users/${recommendation.userId}/bio`),
          ]);

          recommendationCards.push({
            profile: profileResponse.data,
            bio: bioResponse.data,
            distance: undefined, // Will be calculated after current user location is loaded
            matchScore: recommendation.matchScore,
          });
        } catch (error) {
          console.error(`Failed to fetch data for user ${recommendation.userId}:`, error);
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
      setError("Failed to load recommendations. Please try again.");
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
          <h1>Recommended for You</h1>
          <p>Based on your interests, preferences, and location</p>
          {error && <div className="error-message">{error}</div>}
        </div>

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
                        src={recommendation.profile.profilePictureUrl}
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
                      {recommendation.profile.age}, {recommendation.profile.gender}
                    </span>
                    <span className="location">
                      📍 {recommendation.profile.location}
                      {recommendation.distance !== undefined && recommendation.distance > 0 && (
                        <span className="distance"> • {recommendation.distance} km away</span>
                      )}
                    </span>
                  </div>

                  {recommendation.profile.about && (
                    <p className="about-text">
                      {recommendation.profile.about.length > 120
                        ? `${recommendation.profile.about.substring(0, 120)}...`
                        : recommendation.profile.about}
                    </p>
                  )}

                  <div className="preferences-section">
                    {recommendation.bio.interests && (
                      <div className="preference-item">
                        <span className="preference-label">Interests:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.interests)}</span>
                      </div>
                    )}

                    {recommendation.bio.hobbies && (
                      <div className="preference-item">
                        <span className="preference-label">Hobbies:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.hobbies, 2)}</span>
                      </div>
                    )}

                    {recommendation.bio.musicPreferences && (
                      <div className="preference-item">
                        <span className="preference-label">Music:</span>
                        <span className="preference-value">{formatPreferences(recommendation.bio.musicPreferences, 2)}</span>
                      </div>
                    )}
                  </div>

                  {recommendation.bio.lifestyle && <div className="lifestyle-tag">{recommendation.bio.lifestyle}</div>}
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

      <style
        dangerouslySetInnerHTML={{
          __html: `
          .recommendations-page {
            min-height: 100vh;
            background-color: #f8f9fa;
          }

          .page-content {
            max-width: 1200px;
            margin: 0 auto;
            padding: 2rem;
          }

          .recommendations-header {
            text-align: center;
            margin-bottom: 2rem;
          }

          .recommendations-header h1 {
            color: #333;
            margin-bottom: 0.5rem;
          }

          .recommendations-header p {
            color: #666;
            margin-bottom: 1rem;
          }

          .error-message {
            background-color: #f8d7da;
            color: #721c24;
            padding: 0.75rem;
            border-radius: 4px;
            margin: 1rem 0;
            border: 1px solid #f5c6cb;
          }

          .incomplete-profile-message,
          .no-recommendations {
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 400px;
          }

          .incomplete-profile-message div,
          .no-recommendations-content {
            text-align: center;
            background: white;
            padding: 3rem;
            border-radius: 12px;
            box-shadow: 0 2px 12px rgba(0,0,0,0.1);
            max-width: 500px;
          }

          .complete-profile-btn,
          .refresh-btn {
            background-color: #007bff;
            color: white;
            padding: 0.75rem 1.5rem;
            border: none;
            border-radius: 6px;
            text-decoration: none;
            display: inline-block;
            margin-top: 1rem;
            cursor: pointer;
            transition: background-color 0.2s;
          }

          .complete-profile-btn:hover,
          .refresh-btn:hover {
            background-color: #0056b3;
          }

          .loading-container {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 400px;
          }

          .loading-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #007bff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 1rem;
          }

          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }

          .recommendations-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
            gap: 1.5rem;
            margin-top: 2rem;
          }

          .recommendation-card {
            background: white;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            overflow: hidden;
            transition: transform 0.2s, box-shadow 0.2s;
          }

          .recommendation-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(0,0,0,0.15);
          }

          .card-header {
            position: relative;
            padding: 1.5rem;
            text-align: center;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          }

          .profile-picture {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            margin: 0 auto 1rem;
            border: 3px solid white;
            overflow: hidden;
            background-color: #f8f9fa;
          }

          .profile-picture img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }

          .default-avatar {
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 2rem;
            color: #999;
            background-color: #f8f9fa;
          }

          .online-indicator {
            position: absolute;
            top: 1rem;
            right: 1rem;
          }

          .online-dot {
            width: 12px;
            height: 12px;
            background-color: #28a745;
            border-radius: 50%;
            border: 2px solid white;
            display: block;
          }

          .compatibility-badge {
            position: absolute;
            top: 1rem;
            left: 1rem;
            background-color: rgba(255,255,255,0.9);
            color: #333;
            padding: 0.25rem 0.5rem;
            border-radius: 12px;
            font-size: 0.8rem;
            font-weight: 600;
          }

          .card-content {
            padding: 1.5rem;
          }

          .user-name {
            margin: 0 0 0.5rem 0;
            color: #333;
            font-size: 1.25rem;
            font-weight: 600;
          }

          .user-details {
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
            margin-bottom: 1rem;
            font-size: 0.9rem;
            color: #666;
          }

          .age-gender {
            font-weight: 500;
          }

          .location {
            display: flex;
            align-items: center;
            gap: 0.25rem;
          }

          .distance {
            color: #888;
          }

          .about-text {
            color: #555;
            line-height: 1.5;
            margin-bottom: 1rem;
            font-size: 0.9rem;
          }

          .preferences-section {
            margin-bottom: 1rem;
          }

          .preference-item {
            display: flex;
            margin-bottom: 0.5rem;
            font-size: 0.85rem;
          }

          .preference-label {
            font-weight: 600;
            color: #333;
            min-width: 70px;
            margin-right: 0.5rem;
          }

          .preference-value {
            color: #666;
            flex: 1;
          }

          .lifestyle-tag {
            background-color: #e9ecef;
            color: #495057;
            padding: 0.25rem 0.75rem;
            border-radius: 16px;
            font-size: 0.8rem;
            display: inline-block;
            margin-bottom: 1rem;
          }

          .card-actions {
            display: flex;
            gap: 0.75rem;
            padding: 0 1.5rem 1.5rem;
          }

          .dismiss-btn,
          .connect-btn {
            flex: 1;
            padding: 0.75rem;
            border: none;
            border-radius: 6px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
          }

          .dismiss-btn {
            background-color: #6c757d;
            color: white;
          }

          .dismiss-btn:hover:not(:disabled) {
            background-color: #545b62;
          }

          .dismiss-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
          }

          .connect-btn {
            background-color: #007bff;
            color: white;
          }

          .connect-btn:hover {
            background-color: #0056b3;
          }

          .no-recommendations ul {
            text-align: left;
            color: #666;
            margin: 1rem 0;
          }

          .no-recommendations li {
            margin-bottom: 0.5rem;
          }

          @media (max-width: 768px) {
            .page-content {
              padding: 1rem;
            }

            .recommendations-grid {
              grid-template-columns: 1fr;
              gap: 1rem;
            }

            .recommendation-card {
              margin: 0;
            }
          }
        `,
        }}
      />
    </div>
  );
};

export default Recommendations;
