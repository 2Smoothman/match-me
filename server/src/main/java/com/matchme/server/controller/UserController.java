package com.matchme.server.controller;

import com.matchme.server.dto.UserBioResponse;
import com.matchme.server.dto.UserProfileResponse;
import com.matchme.server.entity.User;
import com.matchme.server.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class UserController {
    
    @Autowired
    private UserService userService;
    
    // /users/{id} endpoint
    @GetMapping("/users/{id}")
    public ResponseEntity<UserProfileResponse> getUserById(@PathVariable Long id) {
        try {
            UserProfileResponse user = userService.getUserProfile(id);
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /users/{id}/profile endpoint
    @GetMapping("/users/{id}/profile")
    public ResponseEntity<UserProfileResponse> getUserProfile(@PathVariable Long id) {
        try {
            UserProfileResponse profile = userService.getUserProfile(id);
            return ResponseEntity.ok(profile);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /users/{id}/bio endpoint
    @GetMapping("/users/{id}/bio")
    public ResponseEntity<UserBioResponse> getUserBio(@PathVariable Long id) {
        try {
            UserBioResponse bio = userService.getUserBio(id);
            return ResponseEntity.ok(bio);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /me endpoint
    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getCurrentUser() {
        try {
            UserProfileResponse user = userService.getCurrentUserProfile();
            return ResponseEntity.ok(user);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /me/profile endpoint
    @GetMapping("/me/profile")
    public ResponseEntity<UserProfileResponse> getCurrentUserProfile() {
        try {
            UserProfileResponse profile = userService.getCurrentUserProfile();
            return ResponseEntity.ok(profile);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /profile endpoint (alias for /me/profile for compatibility)
    @GetMapping("/profile")
    public ResponseEntity<UserProfileResponse> getProfile() {
        try {
            UserProfileResponse profile = userService.getCurrentUserProfile();
            return ResponseEntity.ok(profile);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // /me/bio endpoint
    @GetMapping("/me/bio")
    public ResponseEntity<UserBioResponse> getCurrentUserBio() {
        try {
            UserBioResponse bio = userService.getCurrentUserBio();
            return ResponseEntity.ok(bio);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    // Update profile endpoint
    @PutMapping("/me/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(@RequestBody User profileUpdate) {
        try {
            User updatedUser = userService.updateProfile(profileUpdate);
            return ResponseEntity.ok(UserProfileResponse.fromUser(updatedUser));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
} 