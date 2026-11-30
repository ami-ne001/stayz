package com.stayz.dto.response;

import com.stayz.enums.HostApplicationStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class HostApplicationResponse {
    private Long id;
    private Long userId;
    private String userFirstName;
    private String userLastName;
    private String userEmail;
    private String userPhone;
    private String userAvatarUrl;
    private LocalDateTime userRegistrationDate;
    private String identityDocumentUrl;
    private String documentType;
    private Boolean acceptTerms;
    private HostApplicationStatus status;
    private String rejectionReason;
    private LocalDateTime creationDate;
    private LocalDateTime reviewedAt;
}
