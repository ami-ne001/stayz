package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WishlistSummaryResponse {

    private Long id;
    private String name;
    private int itemCount;
    private String coverPhotoUrl;
    private Boolean containsAccommodation;
    private LocalDateTime creationDate;
}
