package com.matchme.server.dto;

import com.matchme.server.entity.User;
import lombok.Data;

@Data
public class UserProfileResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String about;
    private String profilePictureUrl;
    private Integer age;
    private String gender;
    private String lookingFor;
    private String location;
    private boolean isOnline;
    
    public static UserProfileResponse fromUser(User user) {
        UserProfileResponse response = new UserProfileResponse();
        response.setId(user.getId());
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setAbout(user.getAbout());
        response.setProfilePictureUrl(user.getProfilePictureUrl() != null ? user.getProfilePictureUrl() : "👤");
        response.setAge(user.getAge());
        response.setGender(user.getGender() != null ? user.getGender().toString() : null);
        response.setLookingFor(user.getLookingFor() != null ? user.getLookingFor().toString() : null);
        response.setLocation(user.getLocation());
        response.setOnline(user.isOnline());
        return response;
    }
} 