package com.stayz.service;

import com.stayz.dto.request.AccommodationRequest;
import com.stayz.dto.response.AccommodationResponse;
import com.stayz.dto.response.AmenityResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Amenity;
import com.stayz.entity.Photo;
import com.stayz.entity.User;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.SpaceType;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.AmenityRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AccommodationService {

    private final AccommodationRepository accommodationRepository;
    private final AmenityRepository amenityRepository;
    private final BookingRepository bookingRepository;
    private final ReviewRepository reviewRepository;

    // ──────────────────────── READ (public) ────────────────────────

    @Transactional(readOnly = true)
    public List<AccommodationResponse> getPublishedAccommodations() {
        return accommodationRepository.findByPublicationStatus(PublicationStatus.PUBLISHED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AccommodationResponse getById(Long id) {
        return getById(id, null);
    }

    @Transactional(readOnly = true)
    public AccommodationResponse getById(Long id, User currentUser) {
        Accommodation accommodation = findOrThrow(id);

        boolean isOwner = currentUser != null && accommodation.getHost().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser != null && currentUser.getRole() == com.stayz.enums.Role.ADMIN;

        if (accommodation.getPublicationStatus() != PublicationStatus.PUBLISHED && !isOwner && !isAdmin) {
            throw new ResourceNotFoundException("Accommodation not found: " + id);
        }
        return toResponse(accommodation);
    }

    // ──────────────────────── READ (host) ────────────────────────

    @Transactional(readOnly = true)
    public List<AccommodationResponse> getMyListings(User host) {
        Map<Long, BigDecimal> earningsByAcc = new HashMap<>();
        for (Object[] row : bookingRepository.findHostEarningRows(host.getId())) {
            Long accId = (Long) row[0];
            BigDecimal payout = (BigDecimal) row[1];
            BigDecimal total = (BigDecimal) row[2];
            BigDecimal amount = payout != null
                    ? payout
                    : (total != null ? total.multiply(new BigDecimal("0.90")).setScale(2, RoundingMode.HALF_UP) : BigDecimal.ZERO);
            earningsByAcc.merge(accId, amount, BigDecimal::add);
        }

        return accommodationRepository.findByHostId(host.getId())
                .stream()
                .map(a -> toResponse(a, earningsByAcc.getOrDefault(a.getId(), BigDecimal.ZERO)))
                .toList();
    }

    // ──────────────────────── CREATE ────────────────────────

    @Transactional
    public AccommodationResponse create(AccommodationRequest request, User host) {
        validateMinMaxNights(request);

        Set<Amenity> amenities = resolveAmenities(request.getAmenityIds());

        Accommodation accommodation = Accommodation.builder()
                .host(host)
                .title(request.getTitle().trim())
                .description(request.getDescription())
                .propertyType(request.getPropertyType())
                .spaceType(request.getSpaceType() != null ? request.getSpaceType() : SpaceType.ENTIRE_PLACE)
                .address(request.getAddress().trim())
                .city(request.getCity().trim())
                .postalCode(request.getPostalCode())
                .country(request.getCountry().trim())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .maxCapacity(request.getMaxCapacity())
                .bedrooms(request.getBedrooms() != null ? request.getBedrooms() : 1)
                .beds(request.getBeds() != null ? request.getBeds() : 1)
                .bathrooms(request.getBathrooms() != null ? request.getBathrooms() : BigDecimal.ONE)
                .pricePerNight(request.getPricePerNight())
                .availabilityWindow(request.getAvailabilityWindow())
                .advanceNoticeDays(request.getAdvanceNoticeDays())
                .instantBook(Boolean.TRUE.equals(request.getInstantBook()))
                .petsAllowed(Boolean.TRUE.equals(request.getPetsAllowed()))
                .smokingAllowed(Boolean.TRUE.equals(request.getSmokingAllowed()))
                .eventsAllowed(Boolean.TRUE.equals(request.getEventsAllowed()))
                .checkInTime(request.getCheckInTime() != null && !request.getCheckInTime().isBlank() ? request.getCheckInTime().trim() : "15:00")
                .checkOutTime(request.getCheckOutTime() != null && !request.getCheckOutTime().isBlank() ? request.getCheckOutTime().trim() : "11:00")
                .additionalRules(request.getAdditionalRules() != null && !request.getAdditionalRules().isBlank() ? request.getAdditionalRules().trim() : null)
                .cancellationPolicy(request.getCancellationPolicy() != null ? request.getCancellationPolicy() : CancellationPolicy.FLEXIBLE)
                .nonRefundableOptionEnabled(Boolean.TRUE.equals(request.getNonRefundableOptionEnabled()))
                .minNights(request.getMinNights())
                .maxNights(request.getMaxNights())
                .publicationStatus(request.getPublicationStatus() != null ? request.getPublicationStatus() : PublicationStatus.PUBLISHED)
                .amenities(amenities)
                .build();

        return toResponse(accommodationRepository.save(accommodation));
    }

    // ──────────────────────── UPDATE ────────────────────────

    @Transactional
    public AccommodationResponse update(Long id, AccommodationRequest request, User host) {
        Accommodation accommodation = findOrThrow(id);
        checkOwnership(accommodation, host);
        validateMinMaxNights(request);

        Set<Amenity> amenities = resolveAmenities(request.getAmenityIds());

        accommodation.setTitle(request.getTitle().trim());
        accommodation.setDescription(request.getDescription());
        accommodation.setPropertyType(request.getPropertyType());
        accommodation.setSpaceType(request.getSpaceType() != null ? request.getSpaceType() : SpaceType.ENTIRE_PLACE);
        accommodation.setAddress(request.getAddress().trim());
        accommodation.setCity(request.getCity().trim());
        accommodation.setPostalCode(request.getPostalCode());
        accommodation.setCountry(request.getCountry().trim());
        accommodation.setLatitude(request.getLatitude());
        accommodation.setLongitude(request.getLongitude());
        accommodation.setMaxCapacity(request.getMaxCapacity());
        accommodation.setBedrooms(request.getBedrooms() != null ? request.getBedrooms() : 1);
        accommodation.setBeds(request.getBeds() != null ? request.getBeds() : 1);
        accommodation.setBathrooms(request.getBathrooms() != null ? request.getBathrooms() : BigDecimal.ONE);
        accommodation.setPricePerNight(request.getPricePerNight());
        accommodation.setAvailabilityWindow(request.getAvailabilityWindow());
        accommodation.setAdvanceNoticeDays(request.getAdvanceNoticeDays());
        accommodation.setInstantBook(Boolean.TRUE.equals(request.getInstantBook()));
        accommodation.setPetsAllowed(Boolean.TRUE.equals(request.getPetsAllowed()));
        accommodation.setSmokingAllowed(Boolean.TRUE.equals(request.getSmokingAllowed()));
        accommodation.setEventsAllowed(Boolean.TRUE.equals(request.getEventsAllowed()));
        accommodation.setCheckInTime(request.getCheckInTime() != null && !request.getCheckInTime().isBlank() ? request.getCheckInTime().trim() : "15:00");
        accommodation.setCheckOutTime(request.getCheckOutTime() != null && !request.getCheckOutTime().isBlank() ? request.getCheckOutTime().trim() : "11:00");
        accommodation.setAdditionalRules(request.getAdditionalRules() != null && !request.getAdditionalRules().isBlank() ? request.getAdditionalRules().trim() : null);
        accommodation.setCancellationPolicy(request.getCancellationPolicy() != null ? request.getCancellationPolicy() : CancellationPolicy.FLEXIBLE);
        accommodation.setNonRefundableOptionEnabled(Boolean.TRUE.equals(request.getNonRefundableOptionEnabled()));
        accommodation.setMinNights(request.getMinNights());
        accommodation.setMaxNights(request.getMaxNights());
        if (request.getPublicationStatus() != null) {
            accommodation.setPublicationStatus(request.getPublicationStatus());
        }
        accommodation.setAmenities(amenities);

        return toResponse(accommodationRepository.save(accommodation));
    }

    // ──────────────────────── DELETE ────────────────────────

    @Transactional
    public void delete(Long id, User host) {
        Accommodation accommodation = findOrThrow(id);
        checkOwnership(accommodation, host);

        if (bookingRepository.existsActiveBookings(id, LocalDate.now())) {
            throw new BadRequestException("Cannot delete accommodation with active or upcoming bookings (RG-A04)");
        }

        accommodationRepository.delete(accommodation);
    }

    // ──────────────────────── SEARCH ────────────────────────

    @Transactional(readOnly = true)
    public List<AccommodationResponse> search(String city, Integer guests,
                                               LocalDate checkIn, LocalDate checkOut,
                                               BigDecimal minPrice, BigDecimal maxPrice,
                                               Boolean instantBook, Boolean petsAllowed) {
        if (checkIn != null && checkOut != null) {
            if (!checkOut.isAfter(checkIn)) {
                throw new BadRequestException("Check-out date must be after check-in date");
            }
            if (checkIn.isBefore(LocalDate.now())) {
                throw new BadRequestException("Check-in date cannot be in the past");
            }
        }

        String trimmedCity = (city != null && !city.trim().isEmpty()) ? city.trim() : null;
        Integer effectiveGuests = (guests != null && guests > 0) ? guests : null;

        return accommodationRepository.search(trimmedCity, effectiveGuests, minPrice, maxPrice, instantBook, petsAllowed, checkIn, checkOut)
                .stream()
                .filter(a -> checkIn == null || checkOut == null || isAvailableForStay(a, checkIn, checkOut))
                .map(this::toResponse)
                .toList();
    }

    private boolean isAvailableForStay(Accommodation a, LocalDate checkIn, LocalDate checkOut) {
        LocalDate today = LocalDate.now();

        // 1. Advance notice days
        if (a.getAdvanceNoticeDays() != null && a.getAdvanceNoticeDays() > 0) {
            LocalDate earliestCheckIn = today.plusDays(a.getAdvanceNoticeDays());
            if (checkIn.isBefore(earliestCheckIn)) {
                return false;
            }
        }

        // 2. Minimum and maximum stay nights
        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        if (a.getMinNights() != null && nights < a.getMinNights()) {
            return false;
        }
        if (a.getMaxNights() != null && nights > a.getMaxNights()) {
            return false;
        }

        // 3. Rolling availability window
        if (a.getAvailabilityWindow() != null) {
            switch (a.getAvailabilityWindow()) {
                case MONTHS_3 -> {
                    if (checkOut.isAfter(today.plusMonths(3))) return false;
                }
                case MONTHS_6 -> {
                    if (checkOut.isAfter(today.plusMonths(6))) return false;
                }
                case MONTHS_9 -> {
                    if (checkOut.isAfter(today.plusMonths(9))) return false;
                }
                case MONTHS_12 -> {
                    if (checkOut.isAfter(today.plusMonths(12))) return false;
                }
                case UNAVAILABLE_BY_DEFAULT -> {
                    // Handled in SQL query via existsOpenPeriodCovering check
                }
            }
        }

        return true;
    }

    // ──────────────────────── Helpers ────────────────────────

    Accommodation findOrThrow(Long id) {
        return accommodationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + id));
    }

    void checkOwnership(Accommodation accommodation, User host) {
        if (!accommodation.getHost().getId().equals(host.getId())) {
            throw new BadRequestException("You are not the owner of this accommodation");
        }
    }

    private void validateMinMaxNights(AccommodationRequest request) {
        if (request.getMinNights() != null && request.getMaxNights() != null
                && request.getMinNights() > request.getMaxNights()) {
            throw new BadRequestException("minNights cannot be greater than maxNights");
        }
    }

    private Set<Amenity> resolveAmenities(Set<Long> amenityIds) {
        if (amenityIds == null || amenityIds.isEmpty()) {
            return new HashSet<>();
        }

        List<Amenity> found = amenityRepository.findAllById(amenityIds);
        if (found.size() != amenityIds.size()) {
            Set<Long> foundIds = found.stream().map(Amenity::getId).collect(Collectors.toSet());
            Set<Long> missing = new HashSet<>(amenityIds);
            missing.removeAll(foundIds);
            throw new ResourceNotFoundException("Amenities not found: " + missing);
        }

        return new HashSet<>(found);
    }

    private AccommodationResponse toResponse(Accommodation a) {
        return toResponse(a, null);
    }

    private AccommodationResponse toResponse(Accommodation a, BigDecimal totalEarnings) {
        Double avgRating = reviewRepository.findAverageRatingByAccommodationId(a.getId());
        Double roundedAvg = avgRating != null ? Math.round(avgRating * 10.0) / 10.0 : null;

        // Host summary info
        User host = a.getHost();
        Double hostAvgRating = reviewRepository.findAverageRatingByHostId(host.getId());
        Double roundedHostAvg = hostAvgRating != null ? Math.round(hostAvgRating * 10.0) / 10.0 : null;
        Integer hostTotalReviews = reviewRepository.countReviewsByHostId(host.getId());
        String hostMemberSince = host.getRegistrationDate() != null
                ? host.getRegistrationDate().format(DateTimeFormatter.ofPattern("MMMM yyyy"))
                : null;

        return AccommodationResponse.builder()
                .id(a.getId())
                .hostId(host.getId())
                .hostFirstName(host.getFirstName())
                .hostLastName(host.getLastName())
                .hostAvatarUrl(host.getAvatarUrl())
                .hostBio(host.getBio())
                .hostLocation(host.getLocation())
                .hostOccupation(host.getOccupation())
                .hostLanguages(host.getLanguages())
                .hostMemberSince(hostMemberSince)
                .hostAverageRating(roundedHostAvg)
                .hostTotalReviews(hostTotalReviews)
                .title(a.getTitle())
                .description(a.getDescription())
                .propertyType(a.getPropertyType())
                .spaceType(a.getSpaceType() != null ? a.getSpaceType() : SpaceType.ENTIRE_PLACE)
                .address(a.getAddress())
                .city(a.getCity())
                .postalCode(a.getPostalCode())
                .country(a.getCountry())
                .latitude(a.getLatitude())
                .longitude(a.getLongitude())
                .maxCapacity(a.getMaxCapacity())
                .bedrooms(a.getBedrooms() != null ? a.getBedrooms() : 1)
                .beds(a.getBeds() != null ? a.getBeds() : 1)
                .bathrooms(a.getBathrooms() != null ? a.getBathrooms() : BigDecimal.ONE)
                .pricePerNight(a.getPricePerNight())
                .availabilityWindow(a.getAvailabilityWindow())
                .advanceNoticeDays(a.getAdvanceNoticeDays())
                .instantBook(a.getInstantBook())
                .petsAllowed(Boolean.TRUE.equals(a.getPetsAllowed()))
                .smokingAllowed(Boolean.TRUE.equals(a.getSmokingAllowed()))
                .eventsAllowed(Boolean.TRUE.equals(a.getEventsAllowed()))
                .checkInTime(a.getCheckInTime() != null ? a.getCheckInTime() : "15:00")
                .checkOutTime(a.getCheckOutTime() != null ? a.getCheckOutTime() : "11:00")
                .additionalRules(a.getAdditionalRules())
                .cancellationPolicy(a.getCancellationPolicy() != null ? a.getCancellationPolicy() : CancellationPolicy.FLEXIBLE)
                .nonRefundableOptionEnabled(Boolean.TRUE.equals(a.getNonRefundableOptionEnabled()))
                .totalEarnings(totalEarnings)
                .minNights(a.getMinNights())
                .maxNights(a.getMaxNights())
                .publicationStatus(a.getPublicationStatus())
                .creationDate(a.getCreationDate())
                .photoUrls(a.getPhotos().stream()
                        .sorted(Comparator.comparing(Photo::getDisplayOrder))
                        .map(Photo::getUrl)
                        .toList())
                .amenityNames(a.getAmenities().stream().map(Amenity::getName).toList())
                .amenities(a.getAmenities().stream()
                        .sorted(Comparator.comparing(Amenity::getName))
                        .map(am -> AmenityResponse.builder()
                                .id(am.getId())
                                .name(am.getName())
                                .icon(am.getIcon())
                                .build())
                        .toList())
                .averageRating(roundedAvg)
                .build();
    }
}