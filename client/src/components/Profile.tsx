import React, { useState, useEffect, useRef } from "react";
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
  latitude: number | null;
  longitude: number | null;
  maxDistance: number | "";
  interests: string[];
  hobbies: string[];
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
];

const HOBBIES_OPTIONS = [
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
    hobbies: [],
    musicPreferences: [],
    foodPreferences: [],
    lifestyle: "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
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
        hobbies: [],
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
        hobbies: bio.hobbies ? bio.hobbies.split(", ").filter(Boolean) : [],
        musicPreferences: bio.musicPreferences ? bio.musicPreferences.split(", ").filter(Boolean) : [],
        foodPreferences: bio.foodPreferences ? bio.foodPreferences.split(", ").filter(Boolean) : [],
        lifestyle: bio.lifestyle || "",
      }));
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
    category: keyof Pick<ProfileData, "interests" | "hobbies" | "musicPreferences" | "foodPreferences">,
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
        hobbies: profileData.hobbies.join(", "),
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

  const renderCheckboxGroup = (
    title: string,
    options: string[],
    selectedValues: string[],
    category: keyof Pick<ProfileData, "interests" | "hobbies" | "musicPreferences" | "foodPreferences">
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

            {renderCheckboxGroup("Hobbies", HOBBIES_OPTIONS, profileData.hobbies, "hobbies")}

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

      <style
        dangerouslySetInnerHTML={{
          __html: `
          .checkbox-group {
            margin-bottom: 1.5rem;
          }
          
          .group-label {
            display: block;
            font-weight: 600;
            margin-bottom: 0.5rem;
            color: #333;
          }
          
          .checkbox-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 0.5rem;
            max-height: 200px;
            overflow-y: auto;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 1rem;
            background-color: #f9f9f9;
          }
          
          .checkbox-item {
            display: flex;
            align-items: center;
            cursor: pointer;
            padding: 0.25rem;
            border-radius: 4px;
            transition: background-color 0.2s;
          }
          
          .checkbox-item:hover {
            background-color: #e9ecef;
          }
          
          .checkbox-item input[type="checkbox"] {
            margin-right: 0.5rem;
            cursor: pointer;
          }
          
          .checkbox-item span {
            font-size: 0.9rem;
            user-select: none;
          }
          
          .form-section {
            margin-bottom: 2rem;
            padding: 1.5rem;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
            background-color: #fff;
          }
          
          .form-section h3 {
            margin: 0 0 1rem 0;
            color: #333;
            border-bottom: 2px solid #007bff;
            padding-bottom: 0.5rem;
          }

          .location-group {
            position: relative;
          }

          .location-input-container {
            position: relative;
          }

          .location-loading {
            position: absolute;
            right: 10px;
            top: 50%;
            transform: translateY(-50%);
            font-size: 0.8rem;
            color: #666;
          }

          .location-suggestions {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #ddd;
            border-top: none;
            border-radius: 0 0 4px 4px;
            max-height: 200px;
            overflow-y: auto;
            z-index: 1000;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }

          .location-suggestion {
            padding: 0.75rem;
            cursor: pointer;
            border-bottom: 1px solid #eee;
            transition: background-color 0.2s;
          }

          .location-suggestion:hover {
            background-color: #f8f9fa;
          }

          .location-suggestion:last-child {
            border-bottom: none;
          }

          .coordinates-display {
            margin-top: 0.5rem;
            font-size: 0.8rem;
            color: #666;
            padding: 0.5rem;
            background-color: #f8f9fa;
            border-radius: 4px;
            border: 1px solid #e0e0e0;
          }
        `,
        }}
      />
    </div>
  );
};

export default Profile;
