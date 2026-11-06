package com.stayz.dto.response;

import com.stayz.enums.PropertyType;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HostListingCardResponse {
    private Long id;
    private String title;
    private String city;
    private String country;
    private PropertyType propertyType;
    private BigDecimal pricePerNight;
    private Double averageRating;
    private String primaryPhotoUrl;
}

