package com.stayz.repository;

import com.stayz.entity.Booking;
import com.stayz.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByGuestIdOrderByCreationDateDesc(Long guestId);

    List<Booking> findByAccommodationIdAndStatus(Long accommodationId, BookingStatus status);

    List<Booking> findByAccommodationIdOrderByCheckInDateAsc(Long accommodationId);

    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status = com.stayz.enums.BookingStatus.CONFIRMED
              AND b.checkInDate < :checkOut
              AND b.checkOutDate > :checkIn
            """)
    boolean existsConfirmedOverlap(
            @Param("accommodationId") Long accommodationId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut
    );

    @Query("""
            SELECT b FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status = com.stayz.enums.BookingStatus.PENDING
              AND b.id <> :excludeBookingId
              AND b.checkInDate < :checkOut
              AND b.checkOutDate > :checkIn
            """)
    List<Booking> findOverlappingPending(
            @Param("accommodationId") Long accommodationId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut,
            @Param("excludeBookingId") Long excludeBookingId
    );
}