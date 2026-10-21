package com.stayz.repository;

import com.stayz.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreationDateDesc(Long userId);

    List<Notification> findByUserIdAndIsReadFalseOrderByCreationDateDesc(Long userId);

    long countByUserIdAndIsReadFalse(Long userId);

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("UPDATE Notification n SET n.isRead = true WHERE n.user.id = :userId AND n.isRead = false")
    int markAllAsReadByUserId(@org.springframework.data.repository.query.Param("userId") Long userId);
}