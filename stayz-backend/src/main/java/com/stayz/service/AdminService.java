package com.stayz.service;

import com.stayz.dto.response.AdminStatsResponse;
import com.stayz.dto.response.UserResponse;
import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.ReportStatus;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.ReportRepository;
import com.stayz.repository.ReviewRepository;
import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final AccommodationRepository accommodationRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;
    private final ReportRepository reportRepository;

    // ── STATS ───────────────────────────────────────────────────

    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        // Users
        long totalUsers = userRepository.count();
        long activeUsers = userRepository.countByAccountStatus(AccountStatus.ACTIVE);
        long suspendedUsers = userRepository.countByAccountStatus(AccountStatus.SUSPENDED);
        long pendingUsers = userRepository.countByAccountStatus(AccountStatus.PENDING_VERIFICATION);
        long totalGuests = userRepository.countByRole(Role.GUEST);
        long totalHosts = userRepository.countByRole(Role.HOST);

        // Accommodations
        long totalAccommodations = accommodationRepository.count();
        long published = accommodationRepository.countByPublicationStatus(PublicationStatus.PUBLISHED);
        long drafts = accommodationRepository.countByPublicationStatus(PublicationStatus.DRAFT);
        long suspendedAcc = accommodationRepository.countByPublicationStatus(PublicationStatus.SUSPENDED);

        // Bookings
        long totalBookings = bookingRepository.count();
        long pending = bookingRepository.countByStatus(BookingStatus.PENDING);
        long confirmed = bookingRepository.countByStatus(BookingStatus.CONFIRMED);
        long cancelled = bookingRepository.countByStatus(BookingStatus.CANCELLED);
        long rejected = bookingRepository.countByStatus(BookingStatus.REJECTED);
        BigDecimal totalRevenue = bookingRepository.sumConfirmedRevenue();

        // Reviews
        long totalReviews = reviewRepository.count();

        // Reports
        long totalReports = reportRepository.count();
        long openReports = reportRepository.countByStatus(ReportStatus.OPEN);
        long resolvedReports = reportRepository.countByStatus(ReportStatus.RESOLVED);
        long dismissedReports = reportRepository.countByStatus(ReportStatus.DISMISSED);

        return AdminStatsResponse.builder()
                .totalUsers(totalUsers)
                .activeUsers(activeUsers)
                .suspendedUsers(suspendedUsers)
                .pendingVerificationUsers(pendingUsers)
                .totalGuests(totalGuests)
                .totalHosts(totalHosts)
                .totalAccommodations(totalAccommodations)
                .publishedAccommodations(published)
                .draftAccommodations(drafts)
                .suspendedAccommodations(suspendedAcc)
                .totalBookings(totalBookings)
                .pendingBookings(pending)
                .confirmedBookings(confirmed)
                .cancelledBookings(cancelled)
                .rejectedBookings(rejected)
                .totalRevenue(totalRevenue)
                .totalReviews(totalReviews)
                .totalReports(totalReports)
                .openReports(openReports)
                .resolvedReports(resolvedReports)
                .dismissedReports(dismissedReports)
                .build();
    }

    // ── USER MANAGEMENT ─────────────────────────────────────────

    @Transactional(readOnly = true)
    public Page<UserResponse> getUsers(String search, Role role, AccountStatus status, Pageable pageable) {
        return userRepository.searchUsers(search, role, status, pageable)
                .map(this::toUserResponse);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = findUserOrThrow(id);
        return toUserResponse(user);
    }

    @Transactional
    public UserResponse updateUserStatus(Long userId, AccountStatus newStatus) {
        User user = findUserOrThrow(userId);

        if (user.getRole() == Role.ADMIN) {
            throw new BadRequestException("Cannot change the status of another admin account.");
        }

        if (user.getAccountStatus() == newStatus) {
            throw new BadRequestException("User is already " + newStatus.name() + ".");
        }

        // Only allow transitions to ACTIVE, SUSPENDED, or ARCHIVED
        if (newStatus == AccountStatus.PENDING_VERIFICATION) {
            throw new BadRequestException("Cannot set a user back to PENDING_VERIFICATION.");
        }

        user.setAccountStatus(newStatus);
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long userId) {
        User user = findUserOrThrow(userId);

        if (user.getRole() == Role.ADMIN) {
            throw new BadRequestException("Cannot delete an admin account.");
        }

        // Soft-delete: archive the account instead of hard-deleting
        user.setAccountStatus(AccountStatus.ARCHIVED);
        userRepository.save(user);
    }

    // ── ACCOMMODATION MODERATION ────────────────────────────────

    @Transactional
    public void suspendAccommodation(Long accommodationId) {
        var accommodation = accommodationRepository.findById(accommodationId)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + accommodationId));

        if (accommodation.getPublicationStatus() == PublicationStatus.SUSPENDED) {
            throw new BadRequestException("Accommodation is already suspended.");
        }

        accommodation.setPublicationStatus(PublicationStatus.SUSPENDED);
        accommodationRepository.save(accommodation);
    }

    @Transactional
    public void restoreAccommodation(Long accommodationId) {
        var accommodation = accommodationRepository.findById(accommodationId)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + accommodationId));

        if (accommodation.getPublicationStatus() != PublicationStatus.SUSPENDED) {
            throw new BadRequestException("Accommodation is not currently suspended.");
        }

        accommodation.setPublicationStatus(PublicationStatus.PUBLISHED);
        accommodationRepository.save(accommodation);
    }

    // ── REVIEW MODERATION ───────────────────────────────────────

    @Transactional
    public void deleteReview(Long reviewId) {
        var review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found: " + reviewId));
        reviewRepository.delete(review);
    }

    // ── Helpers ─────────────────────────────────────────────────

    private User findUserOrThrow(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
    }

    private UserResponse toUserResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .location(user.getLocation())
                .occupation(user.getOccupation())
                .languages(user.getLanguages())
                .role(user.getRole())
                .accountStatus(user.getAccountStatus())
                .registrationDate(user.getRegistrationDate())
                .build();
    }
}
