package com.stayz.repository;

import com.stayz.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByUserIdOrderByCreationDateDesc(Long userId);

    List<Notification> findByUserIdAndIsReadFalseOrderByCreationDateDesc(Long userId);

    long countByUserIdAndIsReadFalse(Long userId);
}