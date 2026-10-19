package com.stayz.controller;

import com.stayz.dto.request.AccommodationReviewRequest;
import com.stayz.dto.request.GuestReviewRequest;
import com.stayz.dto.response.AccommodationReviewResponse;
import com.stayz.dto.response.AccommodationReviewsSummaryResponse;
import com.stayz.dto.response.BookingReviewStatusResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
@CrossOrigin
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping("/accommodation/{bookingId}")
    public ResponseEntity<AccommodationReviewResponse> createAccommodationReview(
            @PathVariable Long bookingId,
            @Valid @RequestBody AccommodationReviewRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reviewService.createAccommodationReview(bookingId, request, principal.getUser()));
    }

    @PostMapping("/guest/{bookingId}")
    public ResponseEntity<Void> createGuestReview(
            @PathVariable Long bookingId,
            @Valid @RequestBody GuestReviewRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        reviewService.createGuestReview(bookingId, request, principal.getUser());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/accommodation/{accommodationId}")
    public ResponseEntity<AccommodationReviewsSummaryResponse> getAccommodationReviews(
            @PathVariable Long accommodationId) {
        return ResponseEntity.ok(reviewService.getAccommodationReviews(accommodationId));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<BookingReviewStatusResponse> getBookingReviewStatus(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(reviewService.getBookingReviewStatus(bookingId, principal.getUser()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id) {
        reviewService.deleteReview(id);
        return ResponseEntity.noContent().build();
    }
}
