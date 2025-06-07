package com.matchme.server.service;

import com.matchme.server.dto.UserBioResponse;
import com.matchme.server.dto.UserProfileResponse;
import com.matchme.server.entity.User;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class UserService {
    
    @Autowired
    private UserRepository userRepository;
    
    public User getCurrentUser() {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }
    
    public UserProfileResponse getUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return UserProfileResponse.fromUser(user);
    }
    
    public UserBioResponse getUserBio(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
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
        if (profileUpdate.getHobbies() != null) {
            currentUser.setHobbies(profileUpdate.getHobbies());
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
                           currentUser.getHobbies() != null &&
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
} 