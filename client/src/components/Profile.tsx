import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import Navigation from "./Navigation";
import axios from "axios";
import "./Profile.css";

interface ProfileData {
  firstName: string;
  lastName: string;
  about: string;
  age: number | "";
  gender: string;
  lookingFor: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  maxDistance: number | "";
  interests: string[];
  musicPreferences: string[];
  foodPreferences: string[];
  lifestyle: string;
}

interface LocationSuggestion {
  display_name: string;
  lat: string;
  lon: string;
}

// Options from DataSeederService.java
const INTERESTS_OPTIONS = [
  "Reading",
  "Traveling",
  "Photography",
  "Cooking",
  "Hiking",
  "Music",
  "Movies",
  "Art",
  "Sports",
  "Gaming",
  "Dancing",
  "Writing",
  "Yoga",
  "Fitness",
  "Technology",
  "Science",
  "History",
  "Fashion",
  "Gardening",
  "Volunteering",
  "Playing guitar",
  "Painting",
  "Rock climbing",
  "Swimming",
  "Cycling",
  "Running",
  "Chess",
  "Board games",
  "Knitting",
  "Woodworking",
  "Pottery",
  "Singing",
  "Acting",
  "Stand-up comedy",
  "Magic tricks",
  "Collecting coins",
  "Bird watching",
  "Astronomy",
  "Fishing",
  "Camping",
];

const MUSIC_PREFERENCES_OPTIONS = [
  "Pop",
  "Rock",
  "Jazz",
  "Classical",
  "Hip-hop",
  "Electronic",
  "Country",
  "R&B",
  "Indie",
  "Folk",
  "Blues",
  "Reggae",
  "Punk",
  "Metal",
  "Alternative",
  "Soul",
  "Funk",
  "Disco",
  "House",
  "Techno",
];

const FOOD_PREFERENCES_OPTIONS = [
  "Italian",
  "Mexican",
  "Chinese",
  "Japanese",
  "Indian",
  "Thai",
  "Mediterranean",
  "French",
  "American",
  "Korean",
  "Vietnamese",
  "Greek",
  "Spanish",
  "Lebanese",
  "Moroccan",
  "Ethiopian",
  "Brazilian",
  "Peruvian",
  "Turkish",
  "German",
];

const LIFESTYLE_OPTIONS = [
  "Active and outdoorsy",
  "Homebody who loves cozy nights",
  "Social butterfly",
  "Career-focused",
  "Family-oriented",
  "Adventure seeker",
  "Health and wellness enthusiast",
  "Creative and artistic",
  "Intellectual and curious",
  "Laid-back and easygoing",
  "Ambitious and driven",
  "Spiritual and mindful",
  "Tech-savvy",
  "Environmentally conscious",
  "Foodie and explorer",
];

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
    latitude: null,
    longitude: null,
    maxDistance: "",
    interests: [],
    musicPreferences: [],
    foodPreferences: [],
    lifestyle: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string>("");
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const locationInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  // Handle clicks outside location suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        locationInputRef.current &&
        !locationInputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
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
        latitude: profile.latitude || null,
        longitude: profile.longitude || null,
        maxDistance: profile.maxDistance || "",
        interests: [],
        musicPreferences: [],
        foodPreferences: [],
        lifestyle: "",
      });

      // Fetch bio data
      const bioResponse = await axios.get("/me/bio");
      const bio = bioResponse.data;
      setProfileData((prev) => ({
        ...prev,
        interests: bio.interests ? bio.interests.split(", ").filter(Boolean) : [],
        musicPreferences: bio.musicPreferences ? bio.musicPreferences.split(", ").filter(Boolean) : [],
        foodPreferences: bio.foodPreferences ? bio.foodPreferences.split(", ").filter(Boolean) : [],
        lifestyle: bio.lifestyle || "",
      }));

      // Set profile picture URL
      setProfilePictureUrl(profile.profilePictureUrl || "");
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    }
  };

  const searchLocations = async (query: string) => {
    if (query.length < 3) {
      setLocationSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setLocationLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
      );
      const data = await response.json();
      setLocationSuggestions(data);
      setShowSuggestions(true);
    } catch (error) {
      console.error("Failed to fetch location suggestions:", error);
      setLocationSuggestions([]);
    } finally {
      setLocationLoading(false);
    }
  };

  const handleLocationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setProfileData((prev) => ({
      ...prev,
      location: value,
    }));

    // If user clears the location, also clear coordinates
    if (!value) {
      setProfileData((prev) => ({
        ...prev,
        latitude: null,
        longitude: null,
      }));
    }

    searchLocations(value);
  };

  const handleLocationSelect = (suggestion: LocationSuggestion) => {
    setProfileData((prev) => ({
      ...prev,
      location: suggestion.display_name,
      latitude: parseFloat(suggestion.lat),
      longitude: parseFloat(suggestion.lon),
    }));
    setShowSuggestions(false);
    setLocationSuggestions([]);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfileData((prev) => ({
      ...prev,
      [name]: name === "age" || name === "maxDistance" ? (value === "" ? "" : parseInt(value)) : value,
    }));
  };

  const handleMultiSelectChange = (
    category: keyof Pick<ProfileData, "interests" | "musicPreferences" | "foodPreferences">,
    value: string
  ) => {
    setProfileData((prev) => {
      const currentValues = prev[category] as string[];
      const updatedValues = currentValues.includes(value)
        ? currentValues.filter((item) => item !== value)
        : [...currentValues, value];

      return {
        ...prev,
        [category]: updatedValues,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      // Convert arrays back to comma-separated strings for backend
      const submitData = {
        ...profileData,
        interests: profileData.interests.join(", "),
        musicPreferences: profileData.musicPreferences.join(", "),
        foodPreferences: profileData.foodPreferences.join(", "),
      };

      await axios.put("/me/profile", submitData);
      setMessage("Profile updated successfully!");
      updateUser({ profileCompleted: true });
    } catch {
      setMessage("Failed to update profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePictureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setMessage("Please select an image file.");
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setMessage("File size must be less than 5MB.");
      return;
    }

    setUploadingPicture(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post("/me/profile/picture", formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setProfilePictureUrl(response.data.profilePictureUrl);
      setMessage("Profile picture updated successfully!");
    } catch (error) {
      setMessage("Failed to upload profile picture. Please try again.");
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleRemovePicture = async () => {
    setUploadingPicture(true);
    setMessage("");

    try {
      await axios.delete("/me/profile/picture");
      setProfilePictureUrl("");
      setMessage("Profile picture removed successfully!");
    } catch (error) {
      setMessage("Failed to remove profile picture. Please try again.");
    } finally {
      setUploadingPicture(false);
    }
  };

  const renderCheckboxGroup = (
    title: string,
    options: string[],
    selectedValues: string[],
    category: keyof Pick<ProfileData, "interests" | "musicPreferences" | "foodPreferences">
  ) => (
    <div className="form-group checkbox-group">
      <label className="group-label">{title}</label>
      <div className="checkbox-grid">
        {options.map((option) => (
          <label key={option} className="checkbox-item">
            <input
              type="checkbox"
              checked={selectedValues.includes(option)}
              onChange={() => handleMultiSelectChange(category, option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );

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
          </div>

          <div className="form-section">
            <h3>Profile Picture</h3>
            <div className="profile-picture-section">
              <div className="current-picture">
                <div className="picture-preview">
                  {profilePictureUrl ? (
                    <div className="picture-container">
                      <img src={`http://localhost:8080${profilePictureUrl}`} alt="Profile" className="profile-image" />
                      <div className="picture-status success">✓ Picture uploaded</div>
                    </div>
                  ) : (
                    <div className="default-avatar">👤</div>
                  )}
                </div>
                <div className="picture-actions">
                  <label htmlFor="picture-upload" className="upload-btn">
                    {uploadingPicture ? "Uploading..." : (profilePictureUrl ? "Upload New Picture" : "Upload Picture")}
                  </label>
                  <input
                    id="picture-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePictureUpload}
                    style={{ display: 'none' }}
                    disabled={uploadingPicture}
                  />
                  {profilePictureUrl && (
                    <button
                      type="button"
                      onClick={handleRemovePicture}
                      className="remove-btn"
                      disabled={uploadingPicture}
                    >
                      Remove Picture
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Personal Details</h3>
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
                <label htmlFor="maxDistance">Max Distance (km)</label>
                <input
                  type="number"
                  id="maxDistance"
                  name="maxDistance"
                  value={profileData.maxDistance}
                  onChange={handleChange}
                  min="1"
                  max="500"
                  placeholder="e.g., 50"
                />
              </div>
            </div>

            <div className="form-group location-group">
              <label htmlFor="location">Location</label>
              <div className="location-input-container">
                <input
                  ref={locationInputRef}
                  type="text"
                  id="location"
                  name="location"
                  value={profileData.location}
                  onChange={handleLocationChange}
                  placeholder="Start typing your city or address..."
                  autoComplete="off"
                />
                {locationLoading && <div className="location-loading">Searching...</div>}

                {showSuggestions && locationSuggestions.length > 0 && (
                  <div ref={suggestionsRef} className="location-suggestions">
                    {locationSuggestions.map((suggestion, index) => (
                      <div key={index} className="location-suggestion" onClick={() => handleLocationSelect(suggestion)}>
                        {suggestion.display_name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {profileData.latitude && profileData.longitude && (
                <div className="coordinates-display">
                  📍 Coordinates: {profileData.latitude.toFixed(4)}, {profileData.longitude.toFixed(4)}
                </div>
              )}
            </div>
          </div>

          <div className="form-section">
            <h3>Interests & Preferences</h3>

            {renderCheckboxGroup("Interests", INTERESTS_OPTIONS, profileData.interests, "interests")}

            {renderCheckboxGroup(
              "Music Preferences",
              MUSIC_PREFERENCES_OPTIONS,
              profileData.musicPreferences,
              "musicPreferences"
            )}

            {renderCheckboxGroup(
              "Food Preferences",
              FOOD_PREFERENCES_OPTIONS,
              profileData.foodPreferences,
              "foodPreferences"
            )}

            <div className="form-group">
              <label htmlFor="lifestyle">Lifestyle</label>
              <select id="lifestyle" name="lifestyle" value={profileData.lifestyle} onChange={handleChange}>
                <option value="">Select Lifestyle</option>
                {LIFESTYLE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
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
