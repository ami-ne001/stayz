package com.stayz.dto.response;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccommodationReviewsSummaryResponse {

    private Long accommodationId;
    private Double averageRating;
    private Integer totalReviews;
    private List<AccommodationReviewResponse> reviews;
}
