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
        // Validate target existence & ownership
        validateTargetAndOwnership(request.getTargetType(), request.getTargetId(), reporter.getId());

        // Check if this user already has an OPEN report on this target
        if (reportRepository.existsByReporterIdAndTargetTypeAndTargetIdAndStatus(
                reporter.getId(), request.getTargetType(), request.getTargetId(), ReportStatus.OPEN)) {
            throw new BadRequestException("You have already submitted a pending report for this "
                    + request.getTargetType().name().toLowerCase() + ".");
        }

        Report report = Report.builder()
                .reporter(reporter)
                .targetType(request.getTargetType())
                .targetId(request.getTargetId())
                .reason(request.getReason())
                .status(ReportStatus.OPEN)
                .build();

        return toResponse(reportRepository.save(report));
    }

    // ── USER: Get current user's reports ────────────────────────

    @Transactional(readOnly = true)
    public List<ReportResponse> getMyReports(User reporter) {
        return reportRepository.findByReporterId(reporter.getId())
                .stream()
                .map(this::toResponse)
                .toList();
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

    private void validateTargetAndOwnership(ReportTargetType type, Long targetId, Long reporterId) {
        switch (type) {
            case ACCOMMODATION -> {
                Accommodation acc = accommodationRepository.findById(targetId)
                        .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + targetId));
                if (acc.getHost() != null && acc.getHost().getId().equals(reporterId)) {
                    throw new BadRequestException("You cannot report your own accommodation.");
                }
            }
            case REVIEW -> {
                Review rev = reviewRepository.findById(targetId)
                        .orElseThrow(() -> new ResourceNotFoundException("Review not found: " + targetId));
                if (rev.getBooking() != null && rev.getBooking().getGuest() != null
                        && rev.getBooking().getGuest().getId().equals(reporterId)) {
                    throw new BadRequestException("You cannot report your own review.");
                }
            }
        }
    }

    private ReportResponse toResponse(Report r) {
        ReportResponse.ReportResponseBuilder builder = ReportResponse.builder()
                .id(r.getId())
                .reporterId(r.getReporter().getId())
                .reporterFirstName(r.getReporter().getFirstName())
                .reporterLastName(r.getReporter().getLastName())
                .reporterEmail(r.getReporter().getEmail())
                .targetType(r.getTargetType())
                .targetId(r.getTargetId())
                .reason(r.getReason())
                .status(r.getStatus())
                .creationDate(r.getCreationDate());

        if (r.getTargetType() == ReportTargetType.ACCOMMODATION) {
            accommodationRepository.findById(r.getTargetId()).ifPresentOrElse(acc -> {
                builder.targetTitle(acc.getTitle());
                if (acc.getHost() != null) {
                    builder.targetAuthor(acc.getHost().getFirstName() + " " + acc.getHost().getLastName()
                            + " (" + acc.getHost().getEmail() + ")");
                }
                builder.targetSubtitle(acc.getCity() + ", " + acc.getCountry() + " • $" + acc.getPricePerNight() + "/night");
                builder.targetContent(acc.getDescription());
            }, () -> {
                builder.targetTitle("Deleted Accommodation #" + r.getTargetId());
            });
        } else if (r.getTargetType() == ReportTargetType.REVIEW) {
            reviewRepository.findById(r.getTargetId()).ifPresentOrElse(rev -> {
                String accTitle = (rev.getBooking() != null && rev.getBooking().getAccommodation() != null)
                        ? rev.getBooking().getAccommodation().getTitle()
                        : "Property";

                String authorName = (rev.getBooking() != null && rev.getBooking().getGuest() != null)
                        ? rev.getBooking().getGuest().getFirstName() + " " + rev.getBooking().getGuest().getLastName()
                        : "Guest";

                builder.targetTitle("Review on \"" + accTitle + "\"");
                builder.targetSubtitle("Listing: " + accTitle);
                builder.targetAuthor(authorName);
                builder.targetRating(rev.getRating());
                builder.targetContent(rev.getComment() != null && !rev.getComment().isBlank()
                        ? rev.getComment()
                        : "(No text comment provided, rating only)");
            }, () -> {
                builder.targetTitle("Deleted Review #" + r.getTargetId());
            });
        }

        return builder.build();
    }
}
