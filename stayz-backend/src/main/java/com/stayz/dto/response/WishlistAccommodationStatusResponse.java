package com.stayz.dto.response;

import lombok.*;

import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WishlistAccommodationStatusResponse {

    private Long accommodationId;
    private Boolean isSaved;
    private List<Long> savedWishlistIds;
    private List<WishlistSummaryResponse> wishlists;
}
