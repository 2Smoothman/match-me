package com.matchme.server.dto;

import com.matchme.server.entity.User;
import lombok.Data;

@Data
public class UserProfileResponse {
    private Long id;
    private String email;
    private String firstName;
    private String lastName;
    private String about;
    private String profilePictureUrl;
    private Integer age;
    private String gender;
    private String lookingFor;
    private String location;
    private Double latitude;
    private Double longitude;
    private Integer maxDistance;
    private boolean isOnline;
    private boolean profileCompleted;

    public static UserProfileResponse fromUser(User user) {
        UserProfileResponse response = new UserProfileResponse();
        response.setId(user.getId());
        response.setEmail(user.getEmail()); // Email will be set by service layer based on context
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setAbout(user.getAbout());
        response.setProfilePictureUrl(user.getProfilePictureUrl() != null ? user.getProfilePictureUrl() : "👤");
        response.setAge(user.getAge());
        response.setGender(user.getGender() != null ? user.getGender().toString() : null);
        response.setLookingFor(user.getLookingFor() != null ? user.getLookingFor().toString() : null);
        response.setLocation(user.getLocation());
        response.setLatitude(user.getLatitude());
        response.setLongitude(user.getLongitude());
        response.setMaxDistance(user.getMaxDistance());
        response.setOnline(user.isOnline());
        response.setProfileCompleted(user.isProfileCompleted());
        return response;
    }

    public static UserProfileResponse fromUserForOther(User user) {
        UserProfileResponse response = fromUser(user);
        response.setEmail(null); // Hide email from other users
        return response;
    }
}