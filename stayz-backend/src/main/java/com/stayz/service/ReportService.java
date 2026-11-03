package com.stayz.service;

import com.stayz.dto.request.ReportRequest;
import com.stayz.dto.response.ReportResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.Report;
import com.stayz.entity.Review;
import com.stayz.entity.User;
import com.stayz.enums.ReportStatus;
import com.stayz.enums.ReportTargetType;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.ReportRepository;
import com.stayz.repository.ReviewRepository;
import com.stayz.repository.UserRepository;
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
    private final UserRepository userRepository;

    // ── USER: Submit a report ───────────────────────────────────

    @Transactional
    public ReportResponse create(ReportRequest request, User reporter) {
        // Validate target existence & ownership
        validateTargetAndOwnership(request.getTargetType(), request.getTargetId(), reporter);

        // Check if this user already has an OPEN report on this target
        if (reportRepository.existsByReporterIdAndTargetTypeAndTargetIdAndStatus(
                reporter.getId(), request.getTargetType(), request.getTargetId(), ReportStatus.OPEN)) {
            throw new BadRequestException("You have already submitted a pending report for this "
                    + request.getTargetType().name().toLowerCase().replace('_', ' ') + ".");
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

    private void validateTargetAndOwnership(ReportTargetType type, Long targetId, User reporter) {
        Long reporterId = reporter.getId();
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

                Booking booking = rev.getBooking();
                if (booking == null) {
                    throw new BadRequestException("Review is not associated with a booking.");
                }

                User host = (booking.getAccommodation() != null) ? booking.getAccommodation().getHost() : null;
                User guest = booking.getGuest();

                boolean isHost = host != null && host.getId().equals(reporterId);
                boolean isGuest = guest != null && guest.getId().equals(reporterId);

                if (!isHost && !isGuest) {
                    throw new BadRequestException("Only the listing owner can dispute an accommodation review, and only the booked guest can report a host review.");
                }

                if (isHost) {
                    // Host can only dispute a review left by the guest on the listing
                    if (rev.getRating() == null && (rev.getComment() == null || rev.getComment().isBlank())) {
                        throw new BadRequestException("This review does not contain a guest review to dispute.");
                    }
                } else {
                    // Guest can only report a review/evaluation left by the host on them
                    if (rev.getGuestRating() == null && (rev.getGuestComment() == null || rev.getGuestComment().isBlank())) {
                        throw new BadRequestException("This review does not contain a host evaluation to report.");
                    }
                }
            }
            case USER_PROFILE -> {
                User targetUser = userRepository.findById(targetId)
                        .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetId));

                if (targetUser.getId().equals(reporterId)) {
                    throw new BadRequestException("You cannot report your own profile.");
                }

                if (targetUser.getRole() == Role.ADMIN) {
                    throw new BadRequestException("Admin profiles cannot be reported.");
                }

                if (reporter.getRole() == Role.GUEST && targetUser.getRole() != Role.HOST) {
                    throw new BadRequestException("Guests can only report host profiles.");
                }

                if (reporter.getRole() == Role.HOST && targetUser.getRole() != Role.GUEST) {
                    throw new BadRequestException("Hosts can only report guest profiles.");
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

                User host = (rev.getBooking() != null && rev.getBooking().getAccommodation() != null)
                        ? rev.getBooking().getAccommodation().getHost()
                        : null;
                User guest = (rev.getBooking() != null) ? rev.getBooking().getGuest() : null;

                boolean isDisputedByHost = host != null && host.getId().equals(r.getReporter().getId());

                if (isDisputedByHost) {
                    String guestName = guest != null ? guest.getFirstName() + " " + guest.getLastName() : "Guest";
                    String guestEmail = guest != null ? " (" + guest.getEmail() + ")" : "";
                    builder.targetTitle("Disputed Guest Review on \"" + accTitle + "\"");
                    builder.targetSubtitle("Listing: " + accTitle);
                    builder.targetAuthor(guestName + guestEmail);
                    builder.targetRating(rev.getRating());
                    builder.targetContent(rev.getComment() != null && !rev.getComment().isBlank()
                            ? rev.getComment()
                            : "(Rating only, no written comment)");
                } else {
                    String hostName = host != null ? host.getFirstName() + " " + host.getLastName() : "Host";
                    String hostEmail = host != null ? " (" + host.getEmail() + ")" : "";
                    builder.targetTitle("Reported Host Evaluation for \"" + accTitle + "\"");
                    builder.targetSubtitle("Reservation at: " + accTitle);
                    builder.targetAuthor(hostName + hostEmail);
                    builder.targetRating(rev.getGuestRating());
                    builder.targetContent(rev.getGuestComment() != null && !rev.getGuestComment().isBlank()
                            ? rev.getGuestComment()
                            : "(Rating only, no written comment)");
                }
            }, () -> {
                builder.targetTitle("Deleted Review #" + r.getTargetId());
            });
        } else if (r.getTargetType() == ReportTargetType.USER_PROFILE) {
            userRepository.findById(r.getTargetId()).ifPresentOrElse(targetUser -> {
                String roleLabel = targetUser.getRole() == Role.HOST ? "Host" : "Guest";
                builder.targetTitle(roleLabel + " Profile: " + targetUser.getFirstName() + " " + targetUser.getLastName());
                builder.targetAuthor(targetUser.getFirstName() + " " + targetUser.getLastName() + " (" + targetUser.getEmail() + ")");
                builder.targetSubtitle("Role: " + targetUser.getRole() + " • Status: " + targetUser.getAccountStatus());
                builder.targetContent("User ID: " + targetUser.getId()
                        + " • Email: " + targetUser.getEmail()
                        + (targetUser.getPhone() != null && !targetUser.getPhone().isBlank() ? " • Phone: " + targetUser.getPhone() : "")
                        + " • Registered: " + (targetUser.getRegistrationDate() != null ? targetUser.getRegistrationDate().toLocalDate() : "N/A"));
            }, () -> {
                builder.targetTitle("Deleted User #" + r.getTargetId());
            });
        }

        return builder.build();
    }
}
