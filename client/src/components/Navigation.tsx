import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import NotificationBell from "./NotificationBell";
import "./Navigation.css";

const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isActive = (path: string) => {
    return location.pathname === path ? "nav-link active" : "nav-link";
  };

  const handleLogout = () => {
    logout();
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <Link to="/dashboard" onClick={closeMobileMenu}>MatchMe</Link>
      </div>

      {/* Mobile menu button */}
      <button
        className="mobile-menu-btn"
        onClick={toggleMobileMenu}
        aria-label="Toggle mobile menu"
      >
        <span className={`hamburger ${isMobileMenuOpen ? 'open' : ''}`}>
          <span></span>
          <span></span>
          <span></span>
        </span>
      </button>

      {/* Desktop navigation */}
      <div className="nav-links desktop-nav">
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

      <div className="nav-user desktop-nav">
        <NotificationBell />
        <span className="user-name">
          {user?.firstName} {user?.lastName}
        </span>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>

      {/* Mobile navigation overlay */}
      {isMobileMenuOpen && (
        <div className="mobile-nav-overlay" onClick={closeMobileMenu}>
          <div className="mobile-nav-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-nav-header">
              <span className="mobile-user-name">
                {user?.firstName} {user?.lastName}
              </span>
              <button className="close-mobile-menu" onClick={closeMobileMenu}>
                ✕
              </button>
            </div>

            <div className="mobile-nav-links">
              <Link to="/dashboard" className={isActive("/dashboard")} onClick={closeMobileMenu}>
                Dashboard
              </Link>
              <Link to="/recommendations" className={isActive("/recommendations")} onClick={closeMobileMenu}>
                Recommendations
              </Link>
              <Link to="/connections" className={isActive("/connections")} onClick={closeMobileMenu}>
                Connections
              </Link>
              <Link to="/chat" className={isActive("/chat")} onClick={closeMobileMenu}>
                Chat
              </Link>
              <Link to="/profile" className={isActive("/profile")} onClick={closeMobileMenu}>
                Profile
              </Link>
            </div>

            <div className="mobile-nav-user">
              <NotificationBell />
              <button onClick={() => { handleLogout(); closeMobileMenu(); }} className="logout-btn">
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
