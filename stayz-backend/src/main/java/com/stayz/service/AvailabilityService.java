package com.stayz.service;

import com.stayz.dto.request.AvailabilityRequest;
import com.stayz.dto.response.AccommodationCalendarResponse;
import com.stayz.dto.response.AvailabilityResponse;
import com.stayz.dto.response.DateRangeResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Availability;
import com.stayz.entity.Booking;
import com.stayz.entity.User;
import com.stayz.enums.AvailabilityType;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AvailabilityRepository;
import com.stayz.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AvailabilityService {

    private final AvailabilityRepository availabilityRepository;
    private final AccommodationService accommodationService;
    private final BookingRepository bookingRepository;

    @Transactional
    public AvailabilityResponse create(Long accommodationId, AvailabilityRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);
        validateDates(request.getStartDate(), request.getEndDate());

        // Host cannot block dates covered by a confirmed booking
        if (request.getType() == AvailabilityType.BLOCKED &&
                bookingRepository.existsConfirmedOverlap(accommodationId, request.getStartDate(), request.getEndDate(), null)) {
            throw new BadRequestException("Cannot block dates that overlap with a confirmed booking (RG-R01)");
        }

        // Merge overlapping/adjacent periods of same type
        List<Availability> overlapping = availabilityRepository.findOverlappingOrAdjacent(
                accommodationId, request.getType(), request.getStartDate(), request.getEndDate(), null);

        LocalDate mergedStart = request.getStartDate();
        LocalDate mergedEnd = request.getEndDate();

        for (Availability existing : overlapping) {
            if (existing.getStartDate().isBefore(mergedStart)) {
                mergedStart = existing.getStartDate();
            }
            if (existing.getEndDate().isAfter(mergedEnd)) {
                mergedEnd = existing.getEndDate();
            }
        }

        // Delete the overlapping periods
        availabilityRepository.deleteAll(overlapping);

        Availability availability = Availability.builder()
                .accommodation(accommodation)
                .startDate(mergedStart)
                .endDate(mergedEnd)
                .type(request.getType())
                .build();

        return toResponse(availabilityRepository.save(availability));
    }

    @Transactional(readOnly = true)
    public List<AvailabilityResponse> getByAccommodation(Long accommodationId) {
        accommodationService.findOrThrow(accommodationId);
        return availabilityRepository.findByAccommodationIdOrderByStartDateAsc(accommodationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Public calendar endpoint returning all blocked/booked date ranges
     * and booking constraint parameters for guests and hosts.
     */
    @Transactional(readOnly = true)
    public AccommodationCalendarResponse getCalendar(Long accommodationId) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        LocalDate today = LocalDate.now();

        // 1. Earliest check-in based on advanceNoticeDays
        int noticeDays = accommodation.getAdvanceNoticeDays() != null ? accommodation.getAdvanceNoticeDays() : 0;
        LocalDate earliestCheckIn = today.plusDays(noticeDays);

        // 2. Max selectable date based on availabilityWindow
        LocalDate maxSelectableDate = null;
        if (accommodation.getAvailabilityWindow() != null) {
            maxSelectableDate = switch (accommodation.getAvailabilityWindow()) {
                case MONTHS_3 -> today.plusMonths(3);
                case MONTHS_6 -> today.plusMonths(6);
                case MONTHS_9 -> today.plusMonths(9);
                case MONTHS_12 -> today.plusMonths(12);
                case UNAVAILABLE_BY_DEFAULT -> null;
            };
        }

        // 3. Blocked ranges (host BLOCKED exceptions + CONFIRMED bookings)
        List<DateRangeResponse> blockedRanges = new ArrayList<>();

        List<Availability> availabilities = availabilityRepository.findAvailabilitiesFrom(accommodationId, today);
        for (Availability a : availabilities) {
            if (a.getType() == AvailabilityType.BLOCKED) {
                blockedRanges.add(DateRangeResponse.builder()
                        .startDate(a.getStartDate())
                        .endDate(a.getEndDate())
                        .reason("BLOCKED")
                        .build());
            }
        }

        List<Booking> confirmedBookings = bookingRepository.findConfirmedBookingsFrom(accommodationId, today);
        for (Booking b : confirmedBookings) {
            blockedRanges.add(DateRangeResponse.builder()
                    .startDate(b.getCheckInDate())
                    .endDate(b.getCheckOutDate())
                    .reason("RESERVED")
                    .build());
        }

        // 4. Open ranges (if host defines OPEN periods, e.g. for UNAVAILABLE_BY_DEFAULT)
        List<DateRangeResponse> openRanges = availabilities.stream()
                .filter(a -> a.getType() == AvailabilityType.OPEN)
                .map(a -> DateRangeResponse.builder()
                        .startDate(a.getStartDate())
                        .endDate(a.getEndDate())
                        .reason("OPEN")
                        .build())
                .toList();

        return AccommodationCalendarResponse.builder()
                .accommodationId(accommodationId)
                .advanceNoticeDays(noticeDays)
                .minNights(accommodation.getMinNights())
                .maxNights(accommodation.getMaxNights())
                .availabilityWindow(accommodation.getAvailabilityWindow())
                .earliestCheckIn(earliestCheckIn)
                .maxSelectableDate(maxSelectableDate)
                .blockedRanges(blockedRanges)
                .openRanges(openRanges)
                .build();
    }

    @Transactional
    public AvailabilityResponse update(Long accommodationId, Long availabilityId,
                                        AvailabilityRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);
        validateDates(request.getStartDate(), request.getEndDate());

        // Host cannot block dates covered by a confirmed booking
        if (request.getType() == AvailabilityType.BLOCKED &&
                bookingRepository.existsConfirmedOverlap(accommodationId, request.getStartDate(), request.getEndDate(), null)) {
            throw new BadRequestException("Cannot block dates that overlap with a confirmed booking");
        }

        Availability availability = findAvailabilityOrThrow(availabilityId, accommodationId);

        // Merge overlapping/adjacent periods of same type (excluding current)
        List<Availability> overlapping = availabilityRepository.findOverlappingOrAdjacent(
                accommodationId, request.getType(), request.getStartDate(), request.getEndDate(), availabilityId);

        LocalDate mergedStart = request.getStartDate();
        LocalDate mergedEnd = request.getEndDate();

        for (Availability existing : overlapping) {
            if (existing.getStartDate().isBefore(mergedStart)) {
                mergedStart = existing.getStartDate();
            }
            if (existing.getEndDate().isAfter(mergedEnd)) {
                mergedEnd = existing.getEndDate();
            }
        }

        availabilityRepository.deleteAll(overlapping);

        availability.setStartDate(mergedStart);
        availability.setEndDate(mergedEnd);
        availability.setType(request.getType());

        return toResponse(availabilityRepository.save(availability));
    }

    @Transactional
    public void delete(Long accommodationId, Long availabilityId, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        Availability availability = findAvailabilityOrThrow(availabilityId, accommodationId);
        availabilityRepository.delete(availability);
    }

    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (!endDate.isAfter(startDate)) {
            throw new BadRequestException("End date must be after start date");
        }
    }

    private Availability findAvailabilityOrThrow(Long availabilityId, Long accommodationId) {
        Availability availability = availabilityRepository.findById(availabilityId)
                .orElseThrow(() -> new ResourceNotFoundException("Availability not found: " + availabilityId));

        if (!availability.getAccommodation().getId().equals(accommodationId)) {
            throw new ResourceNotFoundException(
                    "Availability " + availabilityId + " does not belong to accommodation " + accommodationId);
        }
        return availability;
    }

    private AvailabilityResponse toResponse(Availability a) {
        return AvailabilityResponse.builder()
                .id(a.getId())
                .accommodationId(a.getAccommodation().getId())
                .startDate(a.getStartDate())
                .endDate(a.getEndDate())
                .type(a.getType())
                .build();
    }
}
