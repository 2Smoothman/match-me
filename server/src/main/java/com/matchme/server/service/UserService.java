package com.matchme.server.service;

import com.matchme.server.dto.UserBioResponse;
import com.matchme.server.dto.UserProfileResponse;
import com.matchme.server.dto.MinimalProfileResponse;
import com.matchme.server.entity.User;
import com.matchme.server.repository.UserRepository;
import com.matchme.server.repository.ConnectionRepository;
import com.matchme.server.repository.RecommendationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ConnectionRepository connectionRepository;

    @Autowired
    private RecommendationRepository recommendationRepository;

    public User getCurrentUser() {
        try {
            String email = SecurityContextHolder.getContext().getAuthentication().getName();
            System.out.println("Getting current user for email: " + email);
            return userRepository.findByEmail(email)
                    .orElseThrow(() -> new RuntimeException("User not found"));
        } catch (Exception e) {
            System.err.println("Error in getCurrentUser: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }

    public UserProfileResponse getUserProfile(Long userId) {
        User currentUser = getCurrentUser();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if users are connected, recommended or have a pending connection request
        boolean areConnected = connectionRepository.areUsersConnected(currentUser.getId(), userId);
        boolean isRecommended = recommendationRepository.existsByUserIdAndRecommendedUserId(currentUser.getId(), userId);
        boolean isRequestingConnection = isPendingConnectionRequest(currentUser.getId(), userId);

        if (!areConnected && !isRecommended && !isRequestingConnection) {
            throw new RuntimeException("Profile not accessible - users are not connected, recommended, or have pending connection request");
        }

        if (areConnected) {
            // Show full profile for connected users, but still hide email
            System.out.println("Returning full profile for connected users");
            return UserProfileResponse.fromUserForOther(user);
        } else {
            // Show full profile for recommended users or users with pending connection requests
            System.out.println("Returning full profile for recommended/pending connection users");
            return UserProfileResponse.fromUserForOther(user);
        }
    }

    public UserBioResponse getUserBio(Long userId) {
        User currentUser = getCurrentUser();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if users are connected, recommended or have a pending connection request
        boolean areConnected = connectionRepository.areUsersConnected(currentUser.getId(), userId);
        boolean isRecommended = recommendationRepository.existsByUserIdAndRecommendedUserId(currentUser.getId(), userId);
        boolean isRequestingConnection = isPendingConnectionRequest(currentUser.getId(), userId);

        if (!areConnected && !isRecommended && !isRequestingConnection) {
            throw new RuntimeException("Bio not accessible - users are not connected, recommended, or have pending connection request");
        }

        System.out.println("Bio access granted");
        return UserBioResponse.fromUser(user);
    }

    public UserProfileResponse getCurrentUserProfile() {
        User user = getCurrentUser();
        return UserProfileResponse.fromUser(user);
    }

    public UserBioResponse getCurrentUserBio() {
        User user = getCurrentUser();
        return UserBioResponse.fromUser(user);
    }

    public MinimalProfileResponse getCurrentUserMinimalProfile() {
        User user = getCurrentUser();
        return MinimalProfileResponse.fromUser(user);
    }

    public MinimalProfileResponse getMinimalProfile(Long userId) {
        User currentUser = getCurrentUser();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Check if users are connected, recommended or have a pending connection request
        boolean areConnected = connectionRepository.areUsersConnected(currentUser.getId(), userId);
        boolean isRecommended = recommendationRepository.existsByUserIdAndRecommendedUserId(currentUser.getId(), userId);
        boolean isRequestingConnection = isPendingConnectionRequest(currentUser.getId(), userId);

        if (!areConnected && !isRecommended && !isRequestingConnection) {
            throw new RuntimeException("Profile not accessible - users are not connected, recommended, or have pending connection request");
        }

        System.out.println("Minimal profile access granted");
        return MinimalProfileResponse.fromUser(user);
    }

    // Helper method to check if there's a pending connection request between two users
    private boolean isPendingConnectionRequest(Long user1Id, Long user2Id) {
        // Check if user1 has a pending request to user2
        Optional<com.matchme.server.entity.Connection> connection1 = connectionRepository
                .findByRequesterIdAndReceiverId(user1Id, user2Id);
        if (connection1.isPresent() && connection1.get().getStatus() == com.matchme.server.entity.Connection.ConnectionStatus.PENDING) {
            return true;
        }
        
        // Check if user2 has a pending request to user1
        Optional<com.matchme.server.entity.Connection> connection2 = connectionRepository
                .findByRequesterIdAndReceiverId(user2Id, user1Id);
        if (connection2.isPresent() && connection2.get().getStatus() == com.matchme.server.entity.Connection.ConnectionStatus.PENDING) {
            return true;
        }
        
        return false;
    }

    public User updateProfile(User profileUpdate) {
        User currentUser = getCurrentUser();

        if (profileUpdate.getFirstName() != null) {
            currentUser.setFirstName(profileUpdate.getFirstName());
        }
        if (profileUpdate.getLastName() != null) {
            currentUser.setLastName(profileUpdate.getLastName());
        }
        if (profileUpdate.getAbout() != null) {
            currentUser.setAbout(profileUpdate.getAbout());
        }
        if (profileUpdate.getAge() != null) {
            currentUser.setAge(profileUpdate.getAge());
        }
        if (profileUpdate.getGender() != null) {
            currentUser.setGender(profileUpdate.getGender());
        }
        if (profileUpdate.getLookingFor() != null) {
            currentUser.setLookingFor(profileUpdate.getLookingFor());
        }
        if (profileUpdate.getLocation() != null) {
            currentUser.setLocation(profileUpdate.getLocation());
        }
        if (profileUpdate.getLatitude() != null) {
            currentUser.setLatitude(profileUpdate.getLatitude());
        }
        if (profileUpdate.getLongitude() != null) {
            currentUser.setLongitude(profileUpdate.getLongitude());
        }
        if (profileUpdate.getMaxDistance() != null) {
            currentUser.setMaxDistance(profileUpdate.getMaxDistance());
        }
        if (profileUpdate.getInterests() != null) {
            currentUser.setInterests(profileUpdate.getInterests());
        }
        if (profileUpdate.getMusicPreferences() != null) {
            currentUser.setMusicPreferences(profileUpdate.getMusicPreferences());
        }
        if (profileUpdate.getFoodPreferences() != null) {
            currentUser.setFoodPreferences(profileUpdate.getFoodPreferences());
        }
        if (profileUpdate.getLifestyle() != null) {
            currentUser.setLifestyle(profileUpdate.getLifestyle());
        }

        // Check if profile is complete
        boolean isComplete = currentUser.getFirstName() != null &&
                currentUser.getLastName() != null &&
                currentUser.getAge() != null &&
                currentUser.getGender() != null &&
                currentUser.getLookingFor() != null &&
                currentUser.getLocation() != null &&
                currentUser.getInterests() != null &&
                currentUser.getMusicPreferences() != null &&
                currentUser.getFoodPreferences() != null &&
                currentUser.getLifestyle() != null;

        currentUser.setProfileCompleted(isComplete);
        currentUser.setLastActive(LocalDateTime.now());

        return userRepository.save(currentUser);
    }

    public void updateOnlineStatus(Long userId, boolean isOnline) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setOnline(isOnline);
            user.setLastActive(LocalDateTime.now());
            userRepository.save(user);
        }
    }

    public String uploadProfilePicture(MultipartFile file) {
        User currentUser = getCurrentUser();

        // Validate file
        if (file.isEmpty()) {
            throw new RuntimeException("File is empty");
        }

        // Check file size (max 5MB)
        if (file.getSize() > 5 * 1024 * 1024) {
            throw new RuntimeException("File size too large. Maximum 5MB allowed.");
        }

        // Check file type
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new RuntimeException("Only image files are allowed");
        }

        try {
            // Create uploads directory if it doesn't exist
            java.nio.file.Path uploadsDir = java.nio.file.Paths.get("uploads", "profiles");
            if (!java.nio.file.Files.exists(uploadsDir)) {
                java.nio.file.Files.createDirectories(uploadsDir);
            }

            // Generate unique filename
            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename != null && originalFilename.contains(".")
                    ? originalFilename.substring(originalFilename.lastIndexOf("."))
                    : ".jpg";
            String filename = "profile_" + currentUser.getId() + "_" + System.currentTimeMillis() + extension;

            // Save file to disk
            java.nio.file.Path filePath = uploadsDir.resolve(filename);
            java.nio.file.Files.copy(file.getInputStream(), filePath,
                    java.nio.file.StandardCopyOption.REPLACE_EXISTING);

            // Store the URL path
            String profilePictureUrl = "/uploads/profiles/" + filename;

            // Update user profile
            currentUser.setProfilePictureUrl(profilePictureUrl);
            userRepository.save(currentUser);

            return profilePictureUrl;
        } catch (Exception e) {
            throw new RuntimeException("Failed to upload profile picture: " + e.getMessage());
        }
    }

    public void removeProfilePicture() {
        User currentUser = getCurrentUser();

        // Delete the old file if it exists
        if (currentUser.getProfilePictureUrl() != null && !currentUser.getProfilePictureUrl().isEmpty()) {
            try {
                java.nio.file.Path oldFilePath = java.nio.file.Paths.get("uploads", "profiles",
                        currentUser.getProfilePictureUrl()
                                .substring(currentUser.getProfilePictureUrl().lastIndexOf("/") + 1));
                if (java.nio.file.Files.exists(oldFilePath)) {
                    java.nio.file.Files.delete(oldFilePath);
                }
            } catch (Exception e) {
                // Log error but don't fail the operation
                System.err.println("Failed to delete old profile picture: " + e.getMessage());
            }
        }

        currentUser.setProfilePictureUrl(null);
        userRepository.save(currentUser);
    }
}