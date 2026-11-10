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

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.booking b
            JOIN FETCH b.guest g
            WHERE b.accommodation.id = :accommodationId
              AND r.rating IS NOT NULL
            ORDER BY r.creationDate DESC
            """)
    java.util.List<Review> findAccommodationReviews(@Param("accommodationId") Long accommodationId);

    @Query("""
            SELECT COUNT(r) FROM Review r
            WHERE r.booking.accommodation.id = :accommodationId
              AND r.rating IS NOT NULL
            """)
    int countReviewsByAccommodationId(@Param("accommodationId") Long accommodationId);

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.booking b
            JOIN FETCH b.accommodation a
            JOIN FETCH a.host h
            WHERE b.guest.id = :guestId
              AND r.guestComment IS NOT NULL
            ORDER BY r.creationDate DESC
            """)
    java.util.List<Review> findHostReviewsForGuest(@Param("guestId") Long guestId);

    @Query("""
            SELECT AVG(r.rating) FROM Review r
            WHERE r.booking.accommodation.host.id = :hostId AND r.rating IS NOT NULL
            """)
    Double findAverageRatingByHostId(@Param("hostId") Long hostId);

    @Query("""
            SELECT COUNT(r) FROM Review r
            WHERE r.booking.accommodation.host.id = :hostId AND r.rating IS NOT NULL
            """)
    int countReviewsByHostId(@Param("hostId") Long hostId);

    @Query("""
            SELECT r FROM Review r
            JOIN FETCH r.booking b
            JOIN FETCH b.guest g
            JOIN FETCH b.accommodation a
            WHERE a.host.id = :hostId
              AND r.rating IS NOT NULL
            ORDER BY r.creationDate DESC
            """)
    java.util.List<Review> findGuestReviewsForHost(@Param("hostId") Long hostId);
}
