package com.stayz.service;

import com.stayz.dto.response.SuggestedAlternativeResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.User;
import com.stayz.enums.AvailabilityWindow;
import com.stayz.enums.CouponStatus;
import com.stayz.enums.PropertyType;
import com.stayz.enums.PublicationStatus;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.CompensationCouponRepository;
import com.stayz.repository.ReviewRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CompensationCouponServiceTest {

    @Mock private CompensationCouponRepository couponRepository;
    @Mock private AccommodationRepository accommodationRepository;
    @Mock private ReviewRepository reviewRepository;

    @InjectMocks
    private CompensationCouponService couponService;

    private User guest;
    private User otherGuest;
    private User suspendedHost;
    private User innocentHost;
    private Accommodation suspendedListing;
    private Booking cancelledBooking;

    @BeforeEach
    void setUp() {
        guest = User.builder().id(1L).firstName("Guest").lastName("One").build();
        otherGuest = User.builder().id(2L).firstName("Other").lastName("Guest").build();
        suspendedHost = User.builder().id(3L).firstName("Bad").lastName("Host").build();
        innocentHost = User.builder().id(4L).firstName("Good").lastName("Host").build();

        suspendedListing = Accommodation.builder()
                .id(10L)
                .host(suspendedHost)
                .title("Suspended Villa")
                .city("Marrakech")
                .country("Morocco")
                .pricePerNight(new BigDecimal("200.00"))
                .maxCapacity(4)
                .minNights(1)
                .maxNights(30)
                .advanceNoticeDays(0)
                .availabilityWindow(AvailabilityWindow.MONTHS_12)
                .propertyType(PropertyType.VILLA)
                .publicationStatus(PublicationStatus.SUSPENDED)
                .build();

        cancelledBooking = Booking.builder()
                .id(100L)
                .accommodation(suspendedListing)
                .guest(guest)
                .checkInDate(LocalDate.now().plusDays(10))
                .checkOutDate(LocalDate.now().plusDays(13))
                .adults(2)
                .children(0)
                .pets(0)
                .totalPrice(new BigDecimal("600.00"))
                .build();
    }

    @Test
    void issueForCancelledBooking_newBooking_createsActive10PercentCoupon() {
        when(couponRepository.findBySourceBookingId(100L)).thenReturn(Optional.empty());
        when(couponRepository.findByCodeIgnoreCase(anyString())).thenReturn(Optional.empty());
        when(couponRepository.save(any(CompensationCoupon.class))).thenAnswer(inv -> inv.getArgument(0));

        CompensationCoupon coupon = couponService.issueForCancelledBooking(cancelledBooking, "Safety violation");

        assertNotNull(coupon);
        assertTrue(coupon.getCode().startsWith("SORRY-"));
        assertEquals(10, coupon.getDiscountPercent());
        assertEquals("Marrakech", coupon.getOriginalCity());
        assertEquals(CouponStatus.ACTIVE, coupon.getStatus());
        verify(couponRepository).save(any(CompensationCoupon.class));
    }

    @Test
    void issueForCancelledBooking_alreadyIssued_returnsExistingCoupon() {
        CompensationCoupon existing = CompensationCoupon.builder()
                .id(9L)
                .code("SORRY-EXIST1")
                .discountPercent(10)
                .status(CouponStatus.ACTIVE)
                .build();
        when(couponRepository.findBySourceBookingId(100L)).thenReturn(Optional.of(existing));

        CompensationCoupon result = couponService.issueForCancelledBooking(cancelledBooking, "Safety violation");

        assertSame(existing, result);
        verify(couponRepository, never()).save(any());
    }

    @Test
    void validateCouponForGuest_rejectsWrongGuestUsedOrExpired() {
        CompensationCoupon activeCoupon = CompensationCoupon.builder()
                .code("SORRY-TEST11")
                .guest(guest)
                .status(CouponStatus.ACTIVE)
                .expiresAt(LocalDateTime.now().plusDays(10))
                .build();

        when(couponRepository.findByCodeIgnoreCase("SORRY-TEST11")).thenReturn(Optional.of(activeCoupon));

        assertSame(activeCoupon, couponService.validateCouponForGuest("SORRY-TEST11", guest));
        assertThrows(BadRequestException.class,
                () -> couponService.validateCouponForGuest("SORRY-TEST11", otherGuest));

        activeCoupon.setStatus(CouponStatus.USED);
        assertThrows(BadRequestException.class,
                () -> couponService.validateCouponForGuest("SORRY-TEST11", guest));

        activeCoupon.setStatus(CouponStatus.ACTIVE);
        activeCoupon.setExpiresAt(LocalDateTime.now().minusDays(1));
        assertThrows(BadRequestException.class,
                () -> couponService.validateCouponForGuest("SORRY-TEST11", guest));
    }

    @Test
    void findSuggestedAlternatives_excludesSuspendedHostAndComputes10PercentDiscount() {
        Accommodation sameHostListing = Accommodation.builder()
                .id(11L)
                .host(suspendedHost)
                .title("Same Host Other Listing")
                .city("Marrakech")
                .country("Morocco")
                .pricePerNight(new BigDecimal("180.00"))
                .maxCapacity(4)
                .minNights(1)
                .maxNights(30)
                .advanceNoticeDays(0)
                .availabilityWindow(AvailabilityWindow.MONTHS_12)
                .propertyType(PropertyType.APARTMENT)
                .publicationStatus(PublicationStatus.PUBLISHED)
                .build();

        Accommodation validAlternative = Accommodation.builder()
                .id(12L)
                .host(innocentHost)
                .title("Sunny Marrakech Riad")
                .city("Marrakech")
                .country("Morocco")
                .pricePerNight(new BigDecimal("150.00"))
                .maxCapacity(4)
                .minNights(1)
                .maxNights(30)
                .advanceNoticeDays(0)
                .availabilityWindow(AvailabilityWindow.MONTHS_12)
                .instantBook(true)
                .propertyType(PropertyType.VILLA)
                .publicationStatus(PublicationStatus.PUBLISHED)
                .build();

        when(accommodationRepository.search(
                eq("Marrakech"), eq(2), isNull(), isNull(), isNull(), isNull(),
                eq(cancelledBooking.getCheckInDate()), eq(cancelledBooking.getCheckOutDate())
        )).thenReturn(List.of(suspendedListing, sameHostListing, validAlternative));
        when(reviewRepository.findAverageRatingByAccommodationId(12L)).thenReturn(4.86);

        List<SuggestedAlternativeResponse> suggestions = couponService.findSuggestedAlternatives(cancelledBooking, 10);

        assertEquals(1, suggestions.size());
        SuggestedAlternativeResponse alt = suggestions.get(0);
        assertEquals(12L, alt.getId());
        assertEquals(new BigDecimal("450.00"), alt.getOriginalTotal());
        assertEquals(new BigDecimal("405.00"), alt.getDiscountedTotal());
        assertEquals(4.9, alt.getAverageRating());
    }

    @Test
    void findSuggestedAlternatives_noMatchingListings_returnsEmptyList() {
        when(accommodationRepository.search(any(), any(), any(), any(), any(), any(), any(), any()))
                .thenReturn(List.of());

        List<SuggestedAlternativeResponse> suggestions = couponService.findSuggestedAlternatives(cancelledBooking, 10);

        assertTrue(suggestions.isEmpty());
    }
}
