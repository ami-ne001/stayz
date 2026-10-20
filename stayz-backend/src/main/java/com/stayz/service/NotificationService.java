package com.stayz.service;

import com.stayz.dto.response.NotificationResponse;
import com.stayz.entity.Notification;
import com.stayz.entity.User;
import com.stayz.enums.NotificationType;
import com.stayz.exception.ApiException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMyNotifications(User user) {
        return notificationRepository.findByUserIdOrderByCreationDateDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(User user) {
        return notificationRepository.countByUserIdAndIsReadFalse(user.getId());
    }

    @Transactional
    public NotificationResponse markAsRead(Long id, User user) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not own this notification");
        }

        notification.setIsRead(true);
        return toResponse(notificationRepository.save(notification));
    }

    @Transactional
    public void markAllAsRead(User user) {
        notificationRepository.markAllAsReadByUserId(user.getId());
    }

    @Transactional
    public void delete(Long id, User user) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));

        if (!notification.getUser().getId().equals(user.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not own this notification");
        }

        notificationRepository.delete(notification);
    }

    @Transactional
    public void createNotification(User recipient, NotificationType type, String message, String link) {
        if (recipient == null) {
            log.warn("Attempted to send notification to null recipient: {}", message);
            return;
        }

        Notification notification = Notification.builder()
                .user(recipient)
                .type(type)
                .message(message)
                .link(link)
                .isRead(false)
                .build();

        notificationRepository.save(notification);
        log.info("Created notification for user {}: [{}] {}", recipient.getId(), type, message);
    }

    private NotificationResponse toResponse(Notification n) {
        return NotificationResponse.builder()
                .id(n.getId())
                .type(n.getType())
                .message(n.getMessage())
                .link(n.getLink())
                .isRead(n.getIsRead())
                .creationDate(n.getCreationDate())
                .build();
    }
}
