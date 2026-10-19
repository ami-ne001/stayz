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

    /** Find overlapping opposite-type intervals to carve out / rework */
    @Query("""
            SELECT a FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = :type
              AND a.startDate <= :endDate
              AND a.endDate >= :startDate
            """)
    List<Availability> findOverlapping(
            @Param("accommodationId") Long accommodationId,
            @Param("type") AvailabilityType type,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );

    /** Periods to merge when saving a new OPEN/BLOCKED period (includes adjacent days). */
    @Query("""
            SELECT a FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = :type
              AND a.startDate <= :adjacentEnd
              AND a.endDate >= :adjacentStart
              AND (:excludeId IS NULL OR a.id <> :excludeId)
            """)
    List<Availability> findOverlappingOrAdjacent(
            @Param("accommodationId") Long accommodationId,
            @Param("type") AvailabilityType type,
            @Param("adjacentStart") LocalDate adjacentStart,
            @Param("adjacentEnd") LocalDate adjacentEnd,
            @Param("excludeId") Long excludeId
    );

    /** True if a BLOCKED period overlaps the requested stay (checkOut exclusive). */
    @Query("""
            SELECT COUNT(a) > 0 FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.type = com.stayz.enums.AvailabilityType.BLOCKED
              AND a.startDate < :checkOut
              AND a.endDate >= :checkIn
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

    /** Active/future availabilities (BLOCKED or OPEN) on or after fromDate. */
    @Query("""
            SELECT a FROM Availability a
            WHERE a.accommodation.id = :accommodationId
              AND a.endDate >= :fromDate
            ORDER BY a.startDate ASC
            """)
    List<Availability> findAvailabilitiesFrom(
            @Param("accommodationId") Long accommodationId,
            @Param("fromDate") LocalDate fromDate
    );
}