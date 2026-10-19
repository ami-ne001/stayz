package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccommodationReviewResponse {

    private Long id;
    private Long bookingId;
    private Long guestId;
    private String guestName;
    private Integer rating;
    private String comment;
    private LocalDateTime creationDate;
}
