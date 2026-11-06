package com.stayz.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateProfileRequest {
    private String firstName;
    private String lastName;
    private String phone;
    private String avatarUrl;
    private String bio;
    private String location;
    private String occupation;
    private String languages;
    private String currentPassword;
    private String newPassword;
}
