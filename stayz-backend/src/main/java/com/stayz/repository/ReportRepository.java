package com.stayz.repository;

import com.stayz.entity.Report;
import com.stayz.enums.ReportStatus;
import com.stayz.enums.ReportTargetType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findByStatus(ReportStatus status);

    List<Report> findByTargetTypeAndTargetId(ReportTargetType targetType, Long targetId);

    List<Report> findByReporterId(Long reporterId);

    boolean existsByReporterIdAndTargetTypeAndTargetIdAndStatus(Long reporterId, ReportTargetType targetType, Long targetId, ReportStatus status);

    long countByStatus(ReportStatus status);

    List<Report> findAllByOrderByCreationDateDesc();
}
