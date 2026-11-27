package com.stayz.dto.response;

import com.stayz.enums.AvailabilityWindow;
import com.stayz.enums.PropertyType;
import com.stayz.enums.PublicationStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Builder
public class AccommodationResponse {
    private Long id;
    private Long hostId;
    private String hostFirstName;
    private String hostLastName;
    private String hostAvatarUrl;
    private String hostBio;
    private String hostLocation;
    private String hostOccupation;
    private String hostLanguages;
    private String hostMemberSince;
    private Double hostAverageRating;
    private Integer hostTotalReviews;
    private String title;
    private String description;
    private PropertyType propertyType;
    private String address;
    private String city;
    private String postalCode;
    private String country;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private Integer maxCapacity;
    private BigDecimal pricePerNight;
    private AvailabilityWindow availabilityWindow;
    private Integer advanceNoticeDays;
    private Boolean instantBook;
    private Boolean petsAllowed;
    private Integer minNights;
    private Integer maxNights;
    private PublicationStatus publicationStatus;
    private LocalDateTime creationDate;
    private List<String> photoUrls;
    private List<String> amenityNames;
    private List<AmenityResponse> amenities;
    private Double averageRating;
}