package com.stayz.dto.response;

import com.stayz.enums.AccountStatus;
import com.stayz.enums.Role;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class UserResponse {
    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    private String phone;
    private String avatarUrl;
    private String bio;
    private String location;
    private String occupation;
    private String languages;
    private String identityDocumentUrl;
    private Boolean termsAccepted;
    private Role role;
    private AccountStatus accountStatus;
    private LocalDateTime registrationDate;
}
