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
  location: string;
  isOnline: boolean;
}

interface Connection {
  id: number;
  requester: User;
  receiver: User;
  status: string;
  createdAt: string;
}

const Connections: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"connections" | "requests">("connections");
  const [connections, setConnections] = useState<User[]>([]);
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

      // Fetch user details for each connection
      const userPromises = connectionIds.map((id: number) => axios.get(`/users/${id}/profile`));

      const userResponses = await Promise.all(userPromises);
      const users = userResponses.map((response) => response.data);

      setConnections(users);
    } catch (error) {
      console.error("Failed to fetch connections:", error);
      setError("Failed to load connections");
    }
  };

  const fetchPendingRequests = async () => {
    try {
      const response = await axios.get("/connections/requests");
      setPendingRequests(response.data);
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
                {connections.map((user) => (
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
                        <span className="age-location">
                          {user.age} • {user.location}
                        </span>
                      </div>
                      {user.about && (
                        <p className="about-text">
                          {user.about.length > 100 ? `${user.about.substring(0, 100)}...` : user.about}
                        </p>
                      )}
                    </div>

                    <div className="connection-actions">
                      <button className="disconnect-btn" onClick={() => handleDisconnect(user.id)}>
                        Disconnect
                      </button>
                    </div>
                  </div>
                ))}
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
                {pendingRequests.map((request) => (
                  <div key={request.id} className="request-card">
                    <div className="request-header">
                      <div className="profile-picture">
                        {request.requester.profilePictureUrl === "👤" ? (
                          <div className="default-avatar">👤</div>
                        ) : (
                          <img
                            src={`http://localhost:8080${request.requester.profilePictureUrl}`}
                            alt={`${request.requester.firstName}'s profile`}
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
                          {request.requester.firstName} {request.requester.lastName}
                        </h3>
                        <p className="request-date">Sent {formatDate(request.createdAt)}</p>
                      </div>
                    </div>

                    <div className="request-content">
                      {request.requester.about && (
                        <p className="about-text">
                          {request.requester.about.length > 150
                            ? `${request.requester.about.substring(0, 150)}...`
                            : request.requester.about}
                        </p>
                      )}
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
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Connections;
