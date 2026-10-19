package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuestPublicProfileResponse {

    private Long guestId;
    private String firstName;
    private String lastName;
    private LocalDateTime registrationDate;
    private Double averageGuestRating;
    private List<GuestCommentResponse> hostComments;
}
