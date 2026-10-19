package com.stayz.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WishlistToggleItemResponse {

    private Long wishlistId;
    private Long accommodationId;
    private Boolean isSavedInWishlist;
    private String message;
}
