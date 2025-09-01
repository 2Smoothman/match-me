import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import Navigation from "./Navigation";
import "./Dashboard.css";

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="dashboard">
      <Navigation />
      <div className="dashboard-content">
        <div className="welcome-section">
          <h1>Welcome back, {user?.firstName}!</h1>
          {!user?.profileCompleted && (
            <div className="profile-incomplete-banner">
              <p>Complete your profile to start getting recommendations!</p>
              <Link to="/profile" className="complete-profile-btn">
                Complete Profile
              </Link>
            </div>
          )}
        </div>

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <h3>Recommendations</h3>
            <p>Discover people who match your interests</p>
            <Link to="/recommendations" className="card-button">
              View Recommendations
            </Link>
          </div>

          <div className="dashboard-card">
            <h3>Connections</h3>
            <p>Manage your connections and requests</p>
            <Link to="/connections" className="card-button">
              View Connections
            </Link>
          </div>

          <div className="dashboard-card">
            <h3>Messages</h3>
            <p>Chat with your connections</p>
            <Link to="/chat" className="card-button">
              Open Chat
            </Link>
          </div>

          <div className="dashboard-card">
            <h3>Profile</h3>
            <p>Update your profile and preferences</p>
            <Link to="/profile" className="card-button">
              Edit Profile
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
