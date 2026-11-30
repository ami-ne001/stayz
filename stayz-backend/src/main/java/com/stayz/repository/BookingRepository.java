package com.stayz.repository;

import com.stayz.entity.Booking;
import com.stayz.enums.BookingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByGuestIdOrderByCreationDateDesc(Long guestId);

    List<Booking> findByAccommodationHostIdOrderByCreationDateDesc(Long hostId);

    List<Booking> findByAccommodationIdOrderByCheckInDateDesc(Long accommodationId);

    long countByStatus(BookingStatus status);

    @Query("SELECT COALESCE(SUM(b.totalPrice), 0) FROM Booking b WHERE b.status = com.stayz.enums.BookingStatus.CONFIRMED")
    BigDecimal sumConfirmedRevenue();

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

    @Query("""
            SELECT b FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status IN (com.stayz.enums.BookingStatus.PENDING, com.stayz.enums.BookingStatus.CONFIRMED)
              AND b.checkOutDate >= :currentDate
            ORDER BY b.checkInDate ASC
            """)
    List<Booking> findActiveBookings(
            @Param("accommodationId") Long accommodationId,
            @Param("currentDate") LocalDate currentDate
    );

    /**
     * Confirmed bookings active on or after fromDate for calendar blocking.
     */
    @Query("""
            SELECT b FROM Booking b
            WHERE b.accommodation.id = :accommodationId
              AND b.status = com.stayz.enums.BookingStatus.CONFIRMED
              AND b.checkOutDate >= :fromDate
            ORDER BY b.checkInDate ASC
            """)
    List<Booking> findConfirmedBookingsFrom(
            @Param("accommodationId") Long accommodationId,
            @Param("fromDate") LocalDate fromDate
    );

    /**
     * Checks if a host has received a booking request or booking from a specific guest (RG-V04).
     */
    @Query("""
            SELECT COUNT(b) > 0 FROM Booking b
            WHERE b.accommodation.host.id = :hostId
              AND b.guest.id = :guestId
            """)
    boolean hasBookingFromGuest(
            @Param("hostId") Long hostId,
            @Param("guestId") Long guestId
    );

    @Query("""
            SELECT b.accommodation.id, b.hostPayout, b.totalPrice
            FROM Booking b
            WHERE b.accommodation.host.id = :hostId
              AND (
                b.status IN (com.stayz.enums.BookingStatus.CONFIRMED, com.stayz.enums.BookingStatus.COMPLETED)
                OR (b.status = com.stayz.enums.BookingStatus.CANCELLED AND b.nonRefundable = true AND (b.refundAmount IS NULL OR b.refundAmount = 0))
              )
            """)
    List<Object[]> findHostEarningRows(@Param("hostId") Long hostId);
}
