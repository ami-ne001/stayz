package com.stayz.dto.response;

import com.stayz.enums.PropertyType;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@Builder
public class SuggestedAlternativeResponse {
    private Long id;
    private String title;
    private String city;
    private String country;
    private PropertyType propertyType;
    private BigDecimal pricePerNight;
    private BigDecimal originalTotal;
    private BigDecimal discountedTotal;
    private Boolean instantBook;
    private Double averageRating;
    private String primaryPhotoUrl;
    private Integer maxCapacity;
}
