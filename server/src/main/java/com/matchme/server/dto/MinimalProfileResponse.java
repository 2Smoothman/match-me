package com.matchme.server.dto;

import com.matchme.server.entity.User;
import lombok.Data;

@Data
public class MinimalProfileResponse {
    private Long id;
    private String about;
    
    public static MinimalProfileResponse fromUser(User user) {
        MinimalProfileResponse response = new MinimalProfileResponse();
        response.setId(user.getId());
        response.setAbout(user.getAbout());
        return response;
    }
}
