package com.stayz.repository;

import com.stayz.entity.Accommodation;
import com.stayz.enums.PublicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface AccommodationRepository extends JpaRepository<Accommodation, Long> {

    List<Accommodation> findByHostId(Long hostId);

    List<Accommodation> findByHostIdAndPublicationStatus(Long hostId, PublicationStatus status);

    List<Accommodation> findByPublicationStatus(PublicationStatus status);

    long countByPublicationStatus(PublicationStatus status);

    @Query("""
            SELECT a FROM Accommodation a
            WHERE a.publicationStatus = com.stayz.enums.PublicationStatus.PUBLISHED
              AND (:city IS NULL OR :city = '' OR LOWER(a.city) = LOWER(:city) OR LOWER(a.city) LIKE LOWER(CONCAT('%', :city, '%')))
              AND (:numberOfGuests IS NULL OR a.maxCapacity >= :numberOfGuests)
              AND (:minPrice IS NULL OR a.pricePerNight >= :minPrice)
              AND (:maxPrice IS NULL OR a.pricePerNight <= :maxPrice)
              AND (:instantBook IS NULL OR a.instantBook = :instantBook)
              AND (:petsAllowed IS NULL OR a.petsAllowed = :petsAllowed)
              AND (
                    :checkIn IS NULL OR :checkOut IS NULL OR (
                        (
                            a.availabilityWindow <> com.stayz.enums.AvailabilityWindow.UNAVAILABLE_BY_DEFAULT
                        )
                        OR (
                            a.availabilityWindow = com.stayz.enums.AvailabilityWindow.UNAVAILABLE_BY_DEFAULT
                            AND EXISTS (
                                SELECT 1 FROM Availability open
                                WHERE open.accommodation = a
                                  AND open.type = com.stayz.enums.AvailabilityType.OPEN
                                  AND open.startDate <= :checkIn
                                  AND open.endDate >= :checkOut
                            )
                        )
                    )
                    AND NOT EXISTS (
                        SELECT 1 FROM Availability blocked
                        WHERE blocked.accommodation = a
                        AND blocked.type = com.stayz.enums.AvailabilityType.BLOCKED
                        AND blocked.startDate < :checkOut
                        AND blocked.endDate >= :checkIn
                    )
                    AND NOT EXISTS (
                        SELECT 1 FROM Booking b
                        WHERE b.accommodation = a
                        AND b.status = com.stayz.enums.BookingStatus.CONFIRMED
                        AND b.checkInDate < :checkOut
                        AND b.checkOutDate > :checkIn
                    )
              )
            """)
    List<Accommodation> search(
            @Param("city") String city,
            @Param("numberOfGuests") Integer numberOfGuests,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("instantBook") Boolean instantBook,
            @Param("petsAllowed") Boolean petsAllowed,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut
    );
}
