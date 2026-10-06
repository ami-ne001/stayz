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
    private BigDecimal serviceFee;
    private AvailabilityWindow availabilityWindow;
    private Integer advanceNoticeDays;
    private Integer minNights;
    private Integer maxNights;
    private PublicationStatus publicationStatus;
    private LocalDateTime creationDate;
    private List<String> photoUrls;
    private List<String> amenityNames;
    private Double averageRating;
}