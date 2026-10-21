package com.stayz.controller;

import com.stayz.dto.response.NotificationResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
@CrossOrigin
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<NotificationResponse>> getMyNotifications(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(notificationService.getMyNotifications(principal.getUser()));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(
            @AuthenticationPrincipal SecurityUser principal) {
        long count = notificationService.getUnreadCount(principal.getUser());
        return ResponseEntity.ok(Map.of("unreadCount", count));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationResponse> markAsRead(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(notificationService.markAsRead(id, principal.getUser()));
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @AuthenticationPrincipal SecurityUser principal) {
        notificationService.markAllAsRead(principal.getUser());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        notificationService.delete(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }
}
