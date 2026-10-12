package com.stayz.service;

import com.stayz.dto.request.AvailabilityRequest;
import com.stayz.dto.response.AvailabilityResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Availability;
import com.stayz.entity.User;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AvailabilityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AvailabilityService {

    private final AvailabilityRepository availabilityRepository;
    private final AccommodationService accommodationService;

    @Transactional
    public AvailabilityResponse create(Long accommodationId, AvailabilityRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);
        validateDates(request.getStartDate(), request.getEndDate());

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

    @Transactional
    public AvailabilityResponse update(Long accommodationId, Long availabilityId,
                                        AvailabilityRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);
        validateDates(request.getStartDate(), request.getEndDate());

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
