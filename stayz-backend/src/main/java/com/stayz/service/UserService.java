package com.stayz.service;

import com.stayz.dto.response.AccommodationReviewResponse;
import com.stayz.dto.response.GuestCommentResponse;
import com.stayz.dto.response.HostListingCardResponse;
import com.stayz.dto.response.PublicProfileResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Photo;
import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.Role;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.ReviewRepository;
import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final AccommodationRepository accommodationRepository;
    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public PublicProfileResponse getPublicProfile(Long targetUserId, User currentUser) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + targetUserId));

        if (user.getAccountStatus() == AccountStatus.ARCHIVED) {
            throw new ResourceNotFoundException("This user profile is no longer available.");
        }

        PublicProfileResponse.PublicProfileResponseBuilder builder = PublicProfileResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .avatarUrl(user.getAvatarUrl())
                .role(user.getRole())
                .bio(user.getBio())
                .location(user.getLocation())
                .occupation(user.getOccupation())
                .languages(user.getLanguages())
                .registrationDate(user.getRegistrationDate());

        // ── Host profile details (if user has HOST role) ───────────────
        if (user.getRole() == Role.HOST) {
            List<Accommodation> publishedListings = accommodationRepository
                    .findByHostIdAndPublicationStatus(targetUserId, PublicationStatus.PUBLISHED);

            List<HostListingCardResponse> listingCards = publishedListings.stream().map(a -> {
                Double rawAvg = reviewRepository.findAverageRatingByAccommodationId(a.getId());
                Double avgRating = rawAvg != null ? Math.round(rawAvg * 10.0) / 10.0 : null;
                String primaryPhoto = a.getPhotos().stream()
                        .sorted(Comparator.comparing(Photo::getDisplayOrder))
                        .map(Photo::getUrl)
                        .findFirst()
                        .orElse(null);

                return HostListingCardResponse.builder()
                        .id(a.getId())
                        .title(a.getTitle())
                        .city(a.getCity())
                        .country(a.getCountry())
                        .propertyType(a.getPropertyType())
                        .pricePerNight(a.getPricePerNight())
                        .averageRating(avgRating)
                        .primaryPhotoUrl(primaryPhoto)
                        .build();
            }).toList();

            Double rawHostAvg = reviewRepository.findAverageRatingByHostId(targetUserId);
            Double avgHostRating = rawHostAvg != null ? Math.round(rawHostAvg * 10.0) / 10.0 : null;
            int totalReviews = reviewRepository.countReviewsByHostId(targetUserId);

            List<AccommodationReviewResponse> guestReviews = reviewRepository.findGuestReviewsForHost(targetUserId)
                    .stream()
                    .map(r -> AccommodationReviewResponse.builder()
                            .id(r.getId())
                            .bookingId(r.getBooking().getId())
                            .guestId(r.getBooking().getGuest().getId())
                            .guestName(r.getBooking().getGuest().getFirstName() + " " + r.getBooking().getGuest().getLastName())
                            .rating(r.getRating())
                            .comment(r.getComment())
                            .creationDate(r.getCreationDate())
                            .build())
                    .toList();

            builder.totalListings(listingCards.size())
                    .averageHostRating(avgHostRating)
                    .totalHostReviews(totalReviews)
                    .listings(listingCards)
                    .guestReviews(guestReviews);
        }

        // ── Guest profile details (available for any user who has traveled as a guest) ──
        boolean isEligibleHost = currentUser != null
                && currentUser.getRole() == Role.HOST
                && bookingRepository.hasBookingFromGuest(currentUser.getId(), targetUserId);

        Double avgGuestRating = null;
        if (isEligibleHost) {
            Double rawGuestAvg = reviewRepository.findAverageGuestRatingByGuestId(targetUserId);
            avgGuestRating = rawGuestAvg != null ? Math.round(rawGuestAvg * 10.0) / 10.0 : null;
        }

        List<GuestCommentResponse> hostReviews = reviewRepository.findHostReviewsForGuest(targetUserId)
                .stream()
                .map(r -> {
                    User host = r.getBooking().getAccommodation().getHost();
                    return GuestCommentResponse.builder()
                            .hostId(host.getId())
                            .hostName(host.getFirstName() + " " + host.getLastName())
                            .comment(r.getGuestComment())
                            .date(r.getCreationDate())
                            .build();
                })
                .toList();

        builder.averageGuestRating(avgGuestRating)
                .hostReviews(hostReviews);

        return builder.build();
    }
}
