package com.matchme.server.dto;

import com.matchme.server.entity.User;
import lombok.Data;
import java.time.LocalDateTime;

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
        response.setOnline(isUserCurrentlyActive(user));
        response.setProfileCompleted(user.isProfileCompleted());
        return response;
    }

    private static boolean isUserCurrentlyActive(User user) {
        if (!user.isOnline()) {
            return false;
        }

        // Consider user online only if they were active within the last 5 minutes
        if (user.getLastActive() == null) {
            return false;
        }

        LocalDateTime fiveMinutesAgo = LocalDateTime.now().minusMinutes(5);
        return user.getLastActive().isAfter(fiveMinutesAgo);
    }

    public static UserProfileResponse fromUserForOther(User user) {
        UserProfileResponse response = fromUser(user);
        response.setEmail(null); // Hide email from other users
        return response;
    }

    public static UserProfileResponse fromUserLimited(User user) {
        UserProfileResponse response = new UserProfileResponse();
        response.setId(user.getId());
        response.setEmail(null); // Never show email to others
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setProfilePictureUrl(user.getProfilePictureUrl() != null ? user.getProfilePictureUrl() : "👤");
        response.setAge(user.getAge());
        response.setGender(user.getGender() != null ? user.getGender().toString() : null);
        response.setLocation(user.getLocation());
        response.setOnline(isUserCurrentlyActive(user));
        response.setProfileCompleted(user.isProfileCompleted());

        // Hide detailed information for non-connected users
        response.setAbout(null);
        response.setLookingFor(null);
        response.setLatitude(null);
        response.setLongitude(null);
        response.setMaxDistance(null);

        return response;
    }
}