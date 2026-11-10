package com.stayz.dto.response;

import com.stayz.enums.Role;
import lombok.*;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PublicProfileResponse {

    private Long id;
    private String firstName;
    private String lastName;
    private String avatarUrl;
    private Role role;
    private String bio;
    private String location;
    private String occupation;
    private String languages;
    private LocalDateTime registrationDate;

    // Host specific fields (when role == HOST)
    private Integer totalListings;
    private Double averageHostRating;
    private Integer totalHostReviews;
    private List<HostListingCardResponse> listings;
    private List<AccommodationReviewResponse> guestReviews;

    // Guest specific fields (when role == GUEST)
    private Double averageGuestRating;
    private List<GuestCommentResponse> hostReviews;
}
