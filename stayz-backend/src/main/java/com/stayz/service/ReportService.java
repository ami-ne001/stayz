package com.stayz.service;

import com.stayz.dto.request.ReportRequest;
import com.stayz.dto.response.ReportResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Report;
import com.stayz.entity.Review;
import com.stayz.entity.User;
import com.stayz.enums.ReportStatus;
import com.stayz.enums.ReportTargetType;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.ReportRepository;
import com.stayz.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportRepository reportRepository;
    private final AccommodationRepository accommodationRepository;
    private final ReviewRepository reviewRepository;

    // ── USER: Submit a report ───────────────────────────────────

    @Transactional
    public ReportResponse create(ReportRequest request, User reporter) {
        // Validate the target exists
        validateTarget(request.getTargetType(), request.getTargetId());

        Report report = Report.builder()
                .reporter(reporter)
                .targetType(request.getTargetType())
                .targetId(request.getTargetId())
                .reason(request.getReason())
                .status(ReportStatus.OPEN)
                .build();

        return toResponse(reportRepository.save(report));
    }

    // ── ADMIN: Get all reports ──────────────────────────────────

    @Transactional(readOnly = true)
    public List<ReportResponse> getAll() {
        return reportRepository.findAllByOrderByCreationDateDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // ── ADMIN: Get reports by status ────────────────────────────

    @Transactional(readOnly = true)
    public List<ReportResponse> getByStatus(ReportStatus status) {
        return reportRepository.findByStatus(status)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // ── ADMIN: Resolve a report ─────────────────────────────────

    @Transactional
    public ReportResponse resolve(Long reportId) {
        Report report = findOrThrow(reportId);

        if (report.getStatus() != ReportStatus.OPEN) {
            throw new BadRequestException("Report is already " + report.getStatus().name().toLowerCase() + ".");
        }

        report.setStatus(ReportStatus.RESOLVED);
        return toResponse(reportRepository.save(report));
    }

    // ── ADMIN: Dismiss a report ─────────────────────────────────

    @Transactional
    public ReportResponse dismiss(Long reportId) {
        Report report = findOrThrow(reportId);

        if (report.getStatus() != ReportStatus.OPEN) {
            throw new BadRequestException("Report is already " + report.getStatus().name().toLowerCase() + ".");
        }

        report.setStatus(ReportStatus.DISMISSED);
        return toResponse(reportRepository.save(report));
    }

    // ── Helpers ─────────────────────────────────────────────────

    private Report findOrThrow(Long id) {
        return reportRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found: " + id));
    }

    private void validateTarget(ReportTargetType type, Long targetId) {
        switch (type) {
            case ACCOMMODATION -> {
                if (!accommodationRepository.existsById(targetId)) {
                    throw new ResourceNotFoundException("Accommodation not found: " + targetId);
                }
            }
            case REVIEW -> {
                if (!reviewRepository.existsById(targetId)) {
                    throw new ResourceNotFoundException("Review not found: " + targetId);
                }
            }
        }
    }

    private String resolveTargetTitle(ReportTargetType type, Long targetId) {
        return switch (type) {
            case ACCOMMODATION -> accommodationRepository.findById(targetId)
                    .map(Accommodation::getTitle)
                    .orElse("Deleted accommodation #" + targetId);
            case REVIEW -> reviewRepository.findById(targetId)
                    .map(r -> "Review #" + r.getId() + " on booking #" + r.getBooking().getId())
                    .orElse("Deleted review #" + targetId);
        };
    }

    private ReportResponse toResponse(Report r) {
        return ReportResponse.builder()
                .id(r.getId())
                .reporterId(r.getReporter().getId())
                .reporterFirstName(r.getReporter().getFirstName())
                .reporterLastName(r.getReporter().getLastName())
                .reporterEmail(r.getReporter().getEmail())
                .targetType(r.getTargetType())
                .targetId(r.getTargetId())
                .targetTitle(resolveTargetTitle(r.getTargetType(), r.getTargetId()))
                .reason(r.getReason())
                .status(r.getStatus())
                .creationDate(r.getCreationDate())
                .build();
    }
}

