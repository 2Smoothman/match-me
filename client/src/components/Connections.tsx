import React, { useState, useEffect } from "react";
import Navigation from "./Navigation";
import "./Connections.css";
import axios from "axios";

interface User {
  id: number;
  firstName: string;
  lastName: string;
  profilePictureUrl: string;
  about: string;
  age: number;
  gender: string;
  lookingFor: string;
  location: string;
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

interface UserWithBio {
  user: User;
  bio: UserBio;
}

interface Connection {
  id: number;
  requester: UserWithBio;
  receiver: User;
  status: string;
  createdAt: string;
}

const Connections: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"connections" | "requests">("connections");
  const [connections, setConnections] = useState<UserWithBio[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchConnections();
    fetchPendingRequests();
  }, []);

  const fetchConnections = async () => {
    try {
      const response = await axios.get("/connections");
      const connectionIds = response.data;

      if (connectionIds.length === 0) {
        setConnections([]);
        return;
      }

      // Fetch user details and bio data for each connection
      const userWithBioPromises = connectionIds.map(async (id: number) => {
        const [profileResponse, bioResponse] = await Promise.all([
          axios.get(`/users/${id}/profile`),
          axios.get(`/users/${id}/bio`).catch(() => ({ data: null })), // Bio might not exist
        ]);

        return {
          user: profileResponse.data,
          bio: bioResponse.data || {
            id,
            interests: "",
            musicPreferences: "",
            foodPreferences: "",
            lifestyle: "",
            gender: profileResponse.data.gender || "",
            lookingFor: profileResponse.data.lookingFor || "",
            age: profileResponse.data.age || 0,
          },
        };
      });

      const usersWithBio = await Promise.all(userWithBioPromises);
      setConnections(usersWithBio);
    } catch (error) {
      console.error("Failed to fetch connections:", error);
      setError("Failed to load connections");
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const response = await axios.get("/connections/requests");
      const requests = response.data;

      // Fetch bio data for each requester using the regular endpoint (now includes recommendation access logic)
      const requestsWithBio = await Promise.all(
        requests.map(async (request: any) => {
          try {
            const bioResponse = await axios.get(`/users/${request.requester.id}/bio`);
            return {
              ...request,
              requester: {
                user: request.requester,
                bio: bioResponse.data,
              },
            };
          } catch (bioError) {
            // If bio doesn't exist, use default values
            return {
              ...request,
              requester: {
                user: request.requester,
                bio: {
                  id: request.requester.id,
                  interests: "",
                  musicPreferences: "",
                  foodPreferences: "",
                  lifestyle: "",
                  gender: request.requester.gender || "",
                  lookingFor: request.requester.lookingFor || "",
                  age: request.requester.age || 0,
                },
              },
            };
          }
        })
      );

      setPendingRequests(requestsWithBio);
    } catch (error) {
      console.error("Failed to fetch pending requests:", error);
      setError("Failed to load pending requests");
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (connectionId: number) => {
    try {
      await axios.post(`/connections/${connectionId}/accept`);
      await fetchPendingRequests();
      await fetchConnections();
    } catch (error) {
      console.error("Failed to accept connection:", error);
      setError("Failed to accept connection");
    }
  };

  const handleDismissRequest = async (connectionId: number) => {
    try {
      await axios.post(`/connections/${connectionId}/dismiss`);
      await fetchPendingRequests();
    } catch (error) {
      console.error("Failed to dismiss connection:", error);
      setError("Failed to dismiss connection");
    }
  };

  const handleDisconnect = async (userId: number) => {
    if (!window.confirm("Are you sure you want to disconnect from this user?")) {
      return;
    }

    try {
      await axios.delete(`/connections/${userId}`);
      await fetchConnections();
    } catch (error) {
      console.error("Failed to disconnect:", error);
      setError("Failed to disconnect");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatPreferences = (preferences: string, maxItems: number = 3): string => {
    if (!preferences) return "";
    const items = preferences.split(", ").slice(0, maxItems);
    return items.join(", ") + (preferences.split(", ").length > maxItems ? "..." : "");
  };

  if (loading) {
    return (
      <div className="connections-page">
        <Navigation />
        <div className="page-content">
          <h1>Connections</h1>
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading connections...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="connections-page">
      <Navigation />
      <div className="page-content">
        <h1>Connections</h1>

        {error && <div className="error-message">{error}</div>}

        <div className="connections-tabs">
          <button
            className={`tab-button ${activeTab === "connections" ? "active" : ""}`}
            onClick={() => setActiveTab("connections")}
          >
            My Connections ({connections.length})
          </button>
          <button
            className={`tab-button ${activeTab === "requests" ? "active" : ""}`}
            onClick={() => setActiveTab("requests")}
          >
            Pending Requests ({pendingRequests.length})
          </button>
        </div>

        {activeTab === "connections" && (
          <div className="connections-section">
            <h2>Your Connections</h2>
            {connections.length === 0 ? (
              <div className="empty-state">
                <p>You don't have any connections yet.</p>
                <p>Start by exploring recommendations to find people to connect with!</p>
              </div>
            ) : (
              <div className="connections-grid">
                {connections.map((userWithBio) => {
                  const { user, bio } = userWithBio;
                  return (
                    <div key={user.id} className="connection-card">
                      <div className="connection-header">
                        <div className="profile-picture">
                          {user.profilePictureUrl === "👤" ? (
                            <div className="default-avatar">👤</div>
                          ) : (
                            <img
                              src={`http://localhost:8080${user.profilePictureUrl}`}
                              alt={`${user.firstName}'s profile`}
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
                        <div className="online-indicator">{user.isOnline && <span className="online-dot"></span>}</div>
                      </div>

                      <div className="connection-content">
                        <h3 className="user-name">
                          {user.firstName} {user.lastName}
                        </h3>

                        <div className="user-details">
                          <span className="age-gender">
                            👤 {user.age}, {user.gender}
                          </span>
                          <span className="looking-for">💫 Looking for: {user.lookingFor}</span>
                          <span className="location">📍 {user.location}</span>
                        </div>

                        {user.about && (
                          <div className="about-section">
                            <span className="about-label">💬 About:</span>
                            <p className="about-text">
                              {user.about.length > 120 ? `${user.about.substring(0, 120)}...` : user.about}
                            </p>
                          </div>
                        )}

                        <div className="preferences-section">
                          {bio.interests && (
                            <div className="preference-item">
                              <span className="preference-label">🎯 Interests:</span>
                              <span className="preference-value">{formatPreferences(bio.interests)}</span>
                            </div>
                          )}

                          {bio.musicPreferences && (
                            <div className="preference-item">
                              <span className="preference-label">🎵 Music:</span>
                              <span className="preference-value">{formatPreferences(bio.musicPreferences, 2)}</span>
                            </div>
                          )}

                          {bio.foodPreferences && (
                            <div className="preference-item">
                              <span className="preference-label">🍽️ Food:</span>
                              <span className="preference-value">{formatPreferences(bio.foodPreferences, 2)}</span>
                            </div>
                          )}

                          {bio.lifestyle && (
                            <div className="preference-item">
                              <span className="preference-label">🌱 Lifestyle:</span>
                              <span className="preference-value">{bio.lifestyle}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="connection-actions">
                        <button className="disconnect-btn" onClick={() => handleDisconnect(user.id)}>
                          Disconnect
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "requests" && (
          <div className="requests-section">
            <h2>Connection Requests</h2>
            {pendingRequests.length === 0 ? (
              <div className="empty-state">
                <p>No pending connection requests.</p>
              </div>
            ) : (
              <div className="requests-list">
                {pendingRequests.map((request) => {
                  const { user: requester, bio } = request.requester;
                  return (
                    <div key={request.id} className="request-card">
                      <div className="request-header">
                        <div className="profile-picture">
                          {requester.profilePictureUrl === "👤" ? (
                            <div className="default-avatar">👤</div>
                          ) : (
                            <img
                              src={`http://localhost:8080${requester.profilePictureUrl}`}
                              alt={`${requester.firstName}'s profile`}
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
                        <div className="request-info">
                          <h3 className="user-name">
                            {requester.firstName} {requester.lastName}
                          </h3>
                          <p className="request-date">Sent {formatDate(request.createdAt)}</p>
                        </div>
                      </div>

                      <div className="request-content">
                        <div className="user-details">
                          <span className="age-gender">
                            👤 {requester.age}, {requester.gender}
                          </span>
                          <span className="looking-for">💫 Looking for: {requester.lookingFor}</span>
                          <span className="location">📍 {requester.location}</span>
                        </div>

                        {requester.about && (
                          <div className="about-section">
                            <span className="about-label">💬 About:</span>
                            <p className="about-text">
                              {requester.about.length > 120 ? `${requester.about.substring(0, 120)}...` : requester.about}
                            </p>
                          </div>
                        )}

                        <div className="preferences-section">
                          {bio.interests && (
                            <div className="preference-item">
                              <span className="preference-label">🎯 Interests:</span>
                              <span className="preference-value">{formatPreferences(bio.interests)}</span>
                            </div>
                          )}

                          {bio.musicPreferences && (
                            <div className="preference-item">
                              <span className="preference-label">🎵 Music:</span>
                              <span className="preference-value">{formatPreferences(bio.musicPreferences, 2)}</span>
                            </div>
                          )}

                          {bio.foodPreferences && (
                            <div className="preference-item">
                              <span className="preference-label">🍽️ Food:</span>
                              <span className="preference-value">{formatPreferences(bio.foodPreferences, 2)}</span>
                            </div>
                          )}

                          {bio.lifestyle && (
                            <div className="preference-item">
                              <span className="preference-label">🌱 Lifestyle:</span>
                              <span className="preference-value">{bio.lifestyle}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="request-actions">
                        <button className="dismiss-btn" onClick={() => handleDismissRequest(request.id)}>
                          Dismiss
                        </button>
                        <button className="accept-btn" onClick={() => handleAcceptRequest(request.id)}>
                          Accept
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Connections;
