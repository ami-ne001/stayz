package com.stayz.dto.response;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingReviewStatusResponse {

    private Long bookingId;
    private Boolean canGuestReview;
    private Boolean hasGuestReviewed;
    private Integer guestRating;
    private String guestComment;

    private Boolean canHostReview;
    private Boolean hasHostReviewed;
    private Integer hostRating;
    private String hostComment;
}
