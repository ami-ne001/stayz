package com.stayz.repository;

import com.stayz.entity.Availability;
import com.stayz.enums.AvailabilityType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface AvailabilityRepository extends JpaRepository<Availability, Long> {

    List<Availability> findByAccommodationIdOrderByStartDateAsc(Long accommodationId);

    List<Availability> findByAccommodationIdAndType(Long accommodationId, AvailabilityType type);

    /** RG-R10: periods to merge when saving a new OPEN/BLOCKED period. */
    @Query("""
            SELECT a FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = :type
              AND a.startDate <= :endDate
              AND a.endDate >= :startDate
              AND (:excludeId IS NULL OR a.id <> :excludeId)
            """)
    List<Availability> findOverlappingOrAdjacent(
            @Param("accommodationId") Long accommodationId,
            @Param("type") AvailabilityType type,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate,
            @Param("excludeId") Long excludeId
    );

    /** RG-R01: true if a BLOCKED period overlaps the requested stay (checkOut exclusive). */
    @Query("""
            SELECT COUNT(a) > 0 FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = com.stayz.enums.AvailabilityType.BLOCKED
              AND a.startDate < :checkOut
              AND a.endDate > :checkIn
            """)
    boolean existsBlockedOverlap(
            @Param("accommodationId") Long accommodationId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut
    );

    /** For UNAVAILABLE_BY_DEFAULT mode: true if a single OPEN period fully covers the stay. */
    @Query("""
            SELECT COUNT(a) > 0 FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = com.stayz.enums.AvailabilityType.OPEN
              AND a.startDate <= :checkIn
              AND a.endDate >= :checkOut
            """)
    boolean existsOpenPeriodCovering(
            @Param("accommodationId") Long accommodationId,
            @Param("checkIn") LocalDate checkIn,
            @Param("checkOut") LocalDate checkOut
    );
}