package com.stayz.repository;

import com.stayz.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    Optional<Review> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    @Query("""
            SELECT AVG(r.rating) FROM Review r
            WHERE r.booking.accommodation.id = :accommodationId AND r.rating IS NOT NULL
            """)
    Double findAverageRatingByAccommodationId(@Param("accommodationId") Long accommodationId);

    @Query("""
            SELECT AVG(r.guestRating) FROM Review r
            WHERE r.booking.guest.id = :guestId AND r.guestRating IS NOT NULL
            """)
    Double findAverageGuestRatingByGuestId(@Param("guestId") Long guestId);

    @Query("""
            SELECT r.guestComment FROM Review r
            WHERE r.booking.guest.id = :guestId AND r.guestComment IS NOT NULL
            """)
    java.util.List<String> findPublicGuestCommentsByGuestId(@Param("guestId") Long guestId);
}