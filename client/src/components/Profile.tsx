import React, { useState, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import Navigation from "./Navigation";
import axios from "axios";

interface ProfileData {
  firstName: string;
  lastName: string;
  about: string;
  age: number | "";
  gender: string;
  lookingFor: string;
  location: string;
  interests: string;
  hobbies: string;
  musicPreferences: string;
  foodPreferences: string;
  lifestyle: string;
}

const Profile: React.FC = () => {
  const { updateUser } = useAuth();
  const [profileData, setProfileData] = useState<ProfileData>({
    firstName: "",
    lastName: "",
    about: "",
    age: "",
    gender: "",
    lookingFor: "",
    location: "",
    interests: "",
    hobbies: "",
    musicPreferences: "",
    foodPreferences: "",
    lifestyle: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await axios.get("/me/profile");
      const profile = response.data;
      setProfileData({
        firstName: profile.firstName || "",
        lastName: profile.lastName || "",
        about: profile.about || "",
        age: profile.age || "",
        gender: profile.gender || "",
        lookingFor: profile.lookingFor || "",
        location: profile.location || "",
        interests: "",
        hobbies: "",
        musicPreferences: "",
        foodPreferences: "",
        lifestyle: "",
      });

      // Fetch bio data
      const bioResponse = await axios.get("/me/bio");
      const bio = bioResponse.data;
      setProfileData((prev) => ({
        ...prev,
        interests: bio.interests || "",
        hobbies: bio.hobbies || "",
        musicPreferences: bio.musicPreferences || "",
        foodPreferences: bio.foodPreferences || "",
        lifestyle: bio.lifestyle || "",
      }));
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: name === "age" ? (value === "" ? "" : parseInt(value)) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await axios.put("/me/profile", profileData);
      setMessage("Profile updated successfully!");
      updateUser({ profileCompleted: true });
    } catch {
      setMessage("Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-page">
      <Navigation />
      <div className="profile-content">
        <h1>Edit Profile</h1>

        {message && <div className={`message ${message.includes("success") ? "success" : "error"}`}>{message}</div>}

        <form onSubmit={handleSubmit} className="profile-form">
          <div className="form-section">
            <h3>Basic Information</h3>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First Name</label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={profileData.firstName}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="lastName">Last Name</label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={profileData.lastName}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="about">About Me</label>
              <textarea
                id="about"
                name="about"
                value={profileData.about}
                onChange={handleChange}
                rows={4}
                placeholder="Tell others about yourself..."
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="age">Age</label>
                <input
                  type="number"
                  id="age"
                  name="age"
                  value={profileData.age}
                  onChange={handleChange}
                  min="18"
                  max="100"
                />
              </div>

              <div className="form-group">
                <label htmlFor="gender">Gender</label>
                <select id="gender" name="gender" value={profileData.gender} onChange={handleChange}>
                  <option value="">Select Gender</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="lookingFor">Looking For</label>
                <select id="lookingFor" name="lookingFor" value={profileData.lookingFor} onChange={handleChange}>
                  <option value="">Select</option>
                  <option value="FRIENDSHIP">Friendship</option>
                  <option value="DATING">Dating</option>
                  <option value="PROFESSIONAL">Professional</option>
                  <option value="ANY">Any</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="location">Location</label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={profileData.location}
                  onChange={handleChange}
                  placeholder="City, State"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Interests & Preferences</h3>

            <div className="form-group">
              <label htmlFor="interests">Interests</label>
              <input
                type="text"
                id="interests"
                name="interests"
                value={profileData.interests}
                onChange={handleChange}
                placeholder="e.g., Reading, Traveling, Photography"
              />
            </div>

            <div className="form-group">
              <label htmlFor="hobbies">Hobbies</label>
              <input
                type="text"
                id="hobbies"
                name="hobbies"
                value={profileData.hobbies}
                onChange={handleChange}
                placeholder="e.g., Playing guitar, Hiking, Cooking"
              />
            </div>

            <div className="form-group">
              <label htmlFor="musicPreferences">Music Preferences</label>
              <input
                type="text"
                id="musicPreferences"
                name="musicPreferences"
                value={profileData.musicPreferences}
                onChange={handleChange}
                placeholder="e.g., Rock, Jazz, Pop"
              />
            </div>

            <div className="form-group">
              <label htmlFor="foodPreferences">Food Preferences</label>
              <input
                type="text"
                id="foodPreferences"
                name="foodPreferences"
                value={profileData.foodPreferences}
                onChange={handleChange}
                placeholder="e.g., Italian, Mexican, Vegetarian"
              />
            </div>

            <div className="form-group">
              <label htmlFor="lifestyle">Lifestyle</label>
              <input
                type="text"
                id="lifestyle"
                name="lifestyle"
                value={profileData.lifestyle}
                onChange={handleChange}
                placeholder="e.g., Active and outdoorsy, Homebody"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="save-button">
            {loading ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
