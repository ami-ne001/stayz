package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WishlistDetailResponse {

    private Long id;
    private String name;
    private int totalAccommodations;
    private List<AccommodationResponse> accommodations;
    private LocalDateTime creationDate;
}
