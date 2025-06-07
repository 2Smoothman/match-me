package com.matchme.server.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private String type = "Bearer";
    private Long userId;
    private String email;
    private String firstName;
    private String lastName;
    private boolean profileCompleted;
    
    public AuthResponse(String token, Long userId, String email, String firstName, String lastName, boolean profileCompleted) {
        this.token = token;
        this.userId = userId;
        this.email = email;
        this.firstName = firstName;
        this.lastName = lastName;
        this.profileCompleted = profileCompleted;
    }
} 