package com.stayz.service;

import com.stayz.dto.response.AccommodationResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Amenity;
import com.stayz.entity.Photo;
import com.stayz.enums.PublicationStatus;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AccommodationService {

    private final AccommodationRepository accommodationRepository;
    @Transactional(readOnly = true)
    public List<AccommodationResponse> getPublishedAccommodations() {
        return accommodationRepository.findByPublicationStatus(PublicationStatus.PUBLISHED)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AccommodationResponse getById(Long id) {
        Accommodation accommodation = accommodationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + id));

        if (accommodation.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new ResourceNotFoundException("Accommodation not found: " + id);
        }
        return toResponse(accommodation);
    }

    private AccommodationResponse toResponse(Accommodation a) {
        return AccommodationResponse.builder()
                .id(a.getId())
                .hostId(a.getHost().getId())
                .title(a.getTitle())
                .description(a.getDescription())
                .propertyType(a.getPropertyType())
                .address(a.getAddress())
                .city(a.getCity())
                .postalCode(a.getPostalCode())
                .country(a.getCountry())
                .latitude(a.getLatitude())
                .longitude(a.getLongitude())
                .maxCapacity(a.getMaxCapacity())
                .pricePerNight(a.getPricePerNight())
                .serviceFee(a.getServiceFee())
                .availabilityWindow(a.getAvailabilityWindow())
                .advanceNoticeDays(a.getAdvanceNoticeDays())
                .minNights(a.getMinNights())
                .maxNights(a.getMaxNights())
                .publicationStatus(a.getPublicationStatus())
                .creationDate(a.getCreationDate())
                .photoUrls(a.getPhotos().stream()
                        .sorted(Comparator.comparing(Photo::getDisplayOrder))
                        .map(Photo::getUrl)
                        .toList())
                .amenityNames(a.getAmenities().stream().map(Amenity::getName).toList())
                .averageRating(null)
                .build();
    }
}