package com.stayz.dto.request;

import com.stayz.enums.AvailabilityWindow;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.PropertyType;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.SpaceType;
import jakarta.validation.constraints.*;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.util.Set;

@Getter
@Setter
public class AccommodationRequest {

    @NotBlank(message = "Title is required")
    private String title;

    private String description;

    @NotNull(message = "Property type is required")
    private PropertyType propertyType;

    private SpaceType spaceType = SpaceType.ENTIRE_PLACE;

    @NotBlank(message = "Address is required")
    private String address;

    @NotBlank(message = "City is required")
    private String city;

    private String postalCode;

    @NotBlank(message = "Country is required")
    private String country;

    private BigDecimal latitude;

    private BigDecimal longitude;

    @NotNull(message = "Max capacity is required")
    @Min(value = 1, message = "Max capacity must be at least 1")
    private Integer maxCapacity;

    @Min(value = 0, message = "Bedrooms cannot be negative")
    private Integer bedrooms = 1;

    @Min(value = 1, message = "Beds must be at least 1")
    private Integer beds = 1;

    @DecimalMin(value = "0.5", message = "Bathrooms must be at least 0.5")
    private BigDecimal bathrooms = BigDecimal.ONE;

    @NotNull(message = "Price per night is required")
    @DecimalMin(value = "0.01", message = "Price per night must be greater than 0")
    private BigDecimal pricePerNight;

    @NotNull(message = "Availability window is required")
    private AvailabilityWindow availabilityWindow;

    @Min(value = 0, message = "Advance notice days cannot be negative")
    private Integer advanceNoticeDays = 0;

    private Boolean instantBook = false;

    private Boolean petsAllowed = false;

    private Boolean smokingAllowed = false;

    private Boolean eventsAllowed = false;

    @Size(max = 10)
    private String checkInTime = "15:00";

    @Size(max = 10)
    private String checkOutTime = "11:00";

    private String additionalRules;

    private CancellationPolicy cancellationPolicy = CancellationPolicy.FLEXIBLE;

    private Boolean nonRefundableOptionEnabled = false;

    @Min(value = 1, message = "Minimum nights must be at least 1")
    private Integer minNights = 1;

    @NotNull(message = "Max nights is required")
    @Min(value = 1, message = "Max nights must be at least 1")
    private Integer maxNights;

    private PublicationStatus publicationStatus;

    private Set<Long> amenityIds;
}
