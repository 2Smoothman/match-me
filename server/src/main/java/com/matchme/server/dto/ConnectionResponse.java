package com.matchme.server.dto;

import com.matchme.server.entity.Connection;
import lombok.Data;

@Data
public class ConnectionResponse {
    private Long id;
    private UserSummary requester;
    private UserSummary receiver;
    private String status;
    private String createdAt;
    
    public static ConnectionResponse fromConnection(Connection connection) {
        ConnectionResponse response = new ConnectionResponse();
        response.setId(connection.getId());
        response.setRequester(UserSummary.fromUser(connection.getRequester()));
        response.setReceiver(UserSummary.fromUser(connection.getReceiver()));
        response.setStatus(connection.getStatus().toString());
        response.setCreatedAt(connection.getCreatedAt().toString());
        return response;
    }
    
    @Data
    public static class UserSummary {
        private Long id;
        private String firstName;
        private String lastName;
        private String profilePictureUrl;
        private String about;
        private Integer age;
        private String gender;
        private String lookingFor;
        private String location;
        private Boolean isOnline;
        
        public static UserSummary fromUser(com.matchme.server.entity.User user) {
            UserSummary summary = new UserSummary();
            summary.setId(user.getId());
            summary.setFirstName(user.getFirstName());
            summary.setLastName(user.getLastName());
            summary.setProfilePictureUrl(user.getProfilePictureUrl());
            summary.setAbout(user.getAbout());
            summary.setAge(user.getAge());
            summary.setGender(user.getGender() != null ? user.getGender().toString() : null);
            summary.setLookingFor(user.getLookingFor() != null ? user.getLookingFor().toString() : null);
            summary.setLocation(user.getLocation());
            summary.setIsOnline(user.isOnline());
            return summary;
        }
    }
}
