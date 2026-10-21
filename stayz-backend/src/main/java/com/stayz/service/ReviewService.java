package com.stayz.service;

import com.stayz.dto.request.AccommodationReviewRequest;
import com.stayz.dto.request.GuestReviewRequest;
import com.stayz.dto.response.*;
import com.stayz.entity.Booking;
import com.stayz.entity.Review;
import com.stayz.entity.User;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.Role;
import com.stayz.exception.ApiException;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.ReviewRepository;
import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // ──────────────────────── CREATE ACCOMMODATION REVIEW (GUEST) ────────────────────────

    @Transactional
    public AccommodationReviewResponse createAccommodationReview(Long bookingId,
                                                                  AccommodationReviewRequest request,
                                                                  User guest) {
        Booking booking = findBookingOrThrow(bookingId);

        if (!booking.getGuest().getId().equals(guest.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the guest who booked can review this accommodation");
        }

        validateStayCompleted(booking);

        Optional<Review> existingOpt = reviewRepository.findByBookingId(bookingId);
        if (existingOpt.isPresent() && existingOpt.get().getRating() != null) {
            throw new BadRequestException("You have already reviewed this accommodation for this stay");
        }

        Review review = existingOpt.orElseGet(() -> Review.builder().booking(booking).build());
        review.setRating(request.getRating());
        review.setComment(request.getComment() != null ? request.getComment().trim() : null);

        Review saved = reviewRepository.save(review);

        notificationService.createNotification(
                booking.getAccommodation().getHost(),
                NotificationType.NEW_REVIEW,
                booking.getGuest().getFirstName() + " left a " + request.getRating() + "-star review for '" + booking.getAccommodation().getTitle() + "'.",
                "/accommodations/" + booking.getAccommodation().getId()
        );

        return toAccommodationReviewResponse(saved);
    }

    // ──────────────────────── CREATE GUEST REVIEW (HOST) ────────────────────────

    @Transactional
    public void createGuestReview(Long bookingId, GuestReviewRequest request, User host) {
        Booking booking = findBookingOrThrow(bookingId);

        if (!booking.getAccommodation().getHost().getId().equals(host.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only the host of this accommodation can review this guest");
        }

        validateStayCompleted(booking);

        Optional<Review> existingOpt = reviewRepository.findByBookingId(bookingId);
        if (existingOpt.isPresent() && existingOpt.get().getGuestRating() != null) {
            throw new BadRequestException("You have already evaluated this guest for this stay");
        }

        Review review = existingOpt.orElseGet(() -> Review.builder().booking(booking).build());
        review.setGuestRating(request.getGuestRating());
        review.setGuestComment(request.getGuestComment() != null ? request.getGuestComment().trim() : null);

        reviewRepository.save(review);

        notificationService.createNotification(
                booking.getGuest(),
                NotificationType.NEW_REVIEW,
                "Your host evaluated your stay at '" + booking.getAccommodation().getTitle() + "' (" + request.getGuestRating() + "/5 stars).",
                "/profile"
        );
    }

    // ──────────────────────── READ ACCOMMODATION REVIEWS ────────────────────────

    @Transactional(readOnly = true)
    public AccommodationReviewsSummaryResponse getAccommodationReviews(Long accommodationId) {
        Double avgRating = reviewRepository.findAverageRatingByAccommodationId(accommodationId);
        Double roundedAvg = avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : null;

        List<AccommodationReviewResponse> reviews = reviewRepository.findAccommodationReviews(accommodationId)
                .stream()
                .map(this::toAccommodationReviewResponse)
                .toList();

        return AccommodationReviewsSummaryResponse.builder()
                .accommodationId(accommodationId)
                .averageRating(roundedAvg)
                .totalReviews(reviews.size())
                .reviews(reviews)
                .build();
    }

    // ──────────────────────── READ BOOKING REVIEW STATUS ────────────────────────

    @Transactional(readOnly = true)
    public BookingReviewStatusResponse getBookingReviewStatus(Long bookingId, User currentUser) {
        Booking booking = findBookingOrThrow(bookingId);

        boolean isGuest = booking.getGuest().getId().equals(currentUser.getId());
        boolean isHost = booking.getAccommodation().getHost().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;

        if (!isGuest && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied to review status for this booking");
        }

        boolean isStayEnded = (booking.getStatus() == BookingStatus.CONFIRMED || booking.getStatus() == BookingStatus.COMPLETED)
                && !booking.getCheckOutDate().isAfter(LocalDate.now());

        Optional<Review> reviewOpt = reviewRepository.findByBookingId(bookingId);

        boolean hasGuestReviewed = reviewOpt.map(r -> r.getRating() != null).orElse(false);
        boolean hasHostReviewed = reviewOpt.map(r -> r.getGuestRating() != null).orElse(false);

        Integer guestRating = reviewOpt.map(Review::getRating).orElse(null);
        String guestComment = reviewOpt.map(Review::getComment).orElse(null);

        // Host numeric rating of guest is only visible to the host, never to the guest
        Integer hostRating = isHost ? reviewOpt.map(Review::getGuestRating).orElse(null) : null;
        String hostComment = reviewOpt.map(Review::getGuestComment).orElse(null);

        return BookingReviewStatusResponse.builder()
                .bookingId(bookingId)
                .canGuestReview(isStayEnded && isGuest && !hasGuestReviewed)
                .hasGuestReviewed(hasGuestReviewed)
                .guestRating(guestRating)
                .guestComment(guestComment)
                .canHostReview(isStayEnded && isHost && !hasHostReviewed)
                .hasHostReviewed(hasHostReviewed)
                .hostRating(hostRating)
                .hostComment(hostComment)
                .build();
    }

    // ──────────────────────── READ GUEST PUBLIC PROFILE ────────────────────────

    @Transactional(readOnly = true)
    public GuestPublicProfileResponse getGuestPublicProfile(Long guestId, User currentUser) {
        User guest = userRepository.findById(guestId)
                .orElseThrow(() -> new ResourceNotFoundException("Guest not found: " + guestId));

        // RG-V04: Average guest rating is only accessible to hosts who have received a booking from this guest
        boolean isEligibleHost = currentUser != null
                && currentUser.getRole() == Role.HOST
                && bookingRepository.hasBookingFromGuest(currentUser.getId(), guestId);

        Double avgGuestRating = null;
        if (isEligibleHost) {
            Double raw = reviewRepository.findAverageGuestRatingByGuestId(guestId);
            avgGuestRating = raw != null ? Math.round(raw * 10.0) / 10.0 : null;
        }

        List<GuestCommentResponse> hostComments = reviewRepository.findHostReviewsForGuest(guestId)
                .stream()
                .map(r -> {
                    User host = r.getBooking().getAccommodation().getHost();
                    return GuestCommentResponse.builder()
                            .hostId(host.getId())
                            .hostName(host.getFirstName() + " " + host.getLastName())
                            .comment(r.getGuestComment())
                            .date(r.getCreationDate())
                            .build();
                })
                .toList();

        return GuestPublicProfileResponse.builder()
                .guestId(guest.getId())
                .firstName(guest.getFirstName())
                .lastName(guest.getLastName())
                .registrationDate(guest.getRegistrationDate())
                .averageGuestRating(avgGuestRating)
                .hostComments(hostComments)
                .build();
    }

    // ──────────────────────── DELETE REVIEW (ADMIN) ────────────────────────

    @Transactional
    public void deleteReview(Long reviewId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found: " + reviewId));
        reviewRepository.delete(review);
    }

    // ──────────────────────── HELPERS ────────────────────────

    private Booking findBookingOrThrow(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));
    }

    private void validateStayCompleted(Booking booking) {
        if (booking.getStatus() != BookingStatus.CONFIRMED && booking.getStatus() != BookingStatus.COMPLETED) {
            throw new BadRequestException("Can only review confirmed or completed bookings");
        }

        if (booking.getCheckOutDate().isAfter(LocalDate.now())) {
            throw new BadRequestException("Cannot leave a review before the stay has ended");
        }
    }

    private AccommodationReviewResponse toAccommodationReviewResponse(Review r) {
        User guest = r.getBooking().getGuest();
        return AccommodationReviewResponse.builder()
                .id(r.getId())
                .bookingId(r.getBooking().getId())
                .guestId(guest.getId())
                .guestName(guest.getFirstName() + " " + guest.getLastName())
                .rating(r.getRating())
                .comment(r.getComment())
                .creationDate(r.getCreationDate())
                .build();
    }
}
