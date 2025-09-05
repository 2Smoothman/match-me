import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import "./Navigation.css";

const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path ? "nav-link active" : "nav-link";
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <Link to="/dashboard">MatchMe</Link>
      </div>

      <div className="nav-links">
        <Link to="/dashboard" className={isActive("/dashboard")}>
          Dashboard
        </Link>
        <Link to="/recommendations" className={isActive("/recommendations")}>
          Recommendations
        </Link>
        <Link to="/connections" className={isActive("/connections")}>
          Connections
        </Link>
        <Link to="/chat" className={isActive("/chat")}>
          Chat
        </Link>
        <Link to="/profile" className={isActive("/profile")}>
          Profile
        </Link>
      </div>

      <div className="nav-user">
        <NotificationBell />
        <span className="user-name">
          {user?.firstName} {user?.lastName}
        </span>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navigation;
