package com.stayz.repository;

import com.stayz.entity.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByGuestIdOrderByCreationDateDesc(Long guestId);

    List<Booking> findByAccommodationHostIdOrderByCreationDateDesc(Long hostId);

    List<Booking> findByAccommodationIdOrderByCheckInDateDesc(Long accommodationId);

    /**
     * Checks if a CONFIRMED booking overlaps the given date interval (checkOut exclusive).
     */
    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status = com.stayz.enums.BookingStatus.CONFIRMED
              AND (:excludeId IS NULL OR b.id <> :excludeId)
              AND b.checkInDate < :checkOut
              AND b.checkOutDate > :checkIn
            """)
    boolean existsConfirmedOverlap(
            @Param("accommodationId") Long accommodationId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("excludeId") Long excludeId
    );

    /**
     * RG-A04: true if there are pending or confirmed bookings active today or in the future.
     */
    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status IN (com.stayz.enums.BookingStatus.PENDING, com.stayz.enums.BookingStatus.CONFIRMED)
              AND b.checkOutDate >= :currentDate
            """)
    boolean existsActiveBookings(
            @Param("accommodationId") Long accommodationId,
            @Param("currentDate") LocalDate currentDate
    );
}