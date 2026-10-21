package com.stayz.dto.response;

import com.stayz.enums.NotificationType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;

@Getter
@Builder
public class NotificationResponse {

    private Long id;
    private NotificationType type;
    private String message;
    private String link;
    private Boolean isRead;
    private LocalDateTime creationDate;
}
