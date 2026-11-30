package com.stayz.repository;

import com.stayz.entity.HostApplication;
import com.stayz.enums.HostApplicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HostApplicationRepository extends JpaRepository<HostApplication, Long> {

    Optional<HostApplication> findTopByUserIdOrderByCreationDateDesc(Long userId);

    List<HostApplication> findByStatusOrderByCreationDateDesc(HostApplicationStatus status);

    List<HostApplication> findAllByOrderByCreationDateDesc();

    long countByStatus(HostApplicationStatus status);
}
