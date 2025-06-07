package com.matchme.server.dto;

import com.matchme.server.entity.User;
import lombok.Data;

@Data
public class UserBioResponse {
    private Long id;
    private String interests;
    private String hobbies;
    private String musicPreferences;
    private String foodPreferences;
    private String lifestyle;
    private String gender;
    private String lookingFor;
    private Integer age;
    
    public static UserBioResponse fromUser(User user) {
        UserBioResponse response = new UserBioResponse();
        response.setId(user.getId());
        response.setInterests(user.getInterests());
        response.setHobbies(user.getHobbies());
        response.setMusicPreferences(user.getMusicPreferences());
        response.setFoodPreferences(user.getFoodPreferences());
        response.setLifestyle(user.getLifestyle());
        response.setGender(user.getGender() != null ? user.getGender().toString() : null);
        response.setLookingFor(user.getLookingFor() != null ? user.getLookingFor().toString() : null);
        response.setAge(user.getAge());
        return response;
    }
} 