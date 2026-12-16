package com.stayz.service;

import com.stayz.dto.request.BookingRequest;
import com.stayz.dto.response.BookingResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.User;
import com.stayz.enums.AvailabilityWindow;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.CouponStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.PropertyType;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.AvailabilityRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.CompensationCouponRepository;
import com.stayz.repository.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock private BookingRepository bookingRepository;
    @Mock private AccommodationRepository accommodationRepository;
    @Mock private AvailabilityRepository availabilityRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private NotificationService notificationService;
    @Mock private CompensationCouponRepository compensationCouponRepository;
    @Mock private CompensationCouponService compensationCouponService;

    @InjectMocks
    private BookingService bookingService;

    private User host;
    private User guest;
    private Accommodation accommodation;

    @BeforeEach
    void setUp() {
        host = User.builder()
                .id(10L)
                .firstName("Amine")
                .lastName("Host")
                .email("host@stayz.com")
                .role(Role.HOST)
                .build();

        guest = User.builder()
                .id(20L)
                .firstName("Sara")
                .lastName("Guest")
                .email("guest@stayz.com")
                .role(Role.GUEST)
                .build();

        accommodation = Accommodation.builder()
                .id(100L)
                .host(host)
                .title("Riad Atlas")
                .city("Marrakech")
                .country("Morocco")
                .address("12 Medina St")
                .propertyType(PropertyType.VILLA)
                .pricePerNight(new BigDecimal("100.00"))
                .maxCapacity(4)
                .minNights(1)
                .maxNights(30)
                .advanceNoticeDays(0)
                .availabilityWindow(AvailabilityWindow.MONTHS_12)
                .instantBook(true)
                .petsAllowed(false)
                .nonRefundableOptionEnabled(true)
                .cancellationPolicy(CancellationPolicy.MODERATE)
                .publicationStatus(PublicationStatus.PUBLISHED)
                .build();
    }

    @Test
    void calculatePricing_standardBooking_computes10PercentFeeAnd90PercentHostPayout() {
        BookingService.PricingBreakdown pricing = BookingService.calculatePricing(accommodation, 3, false);

        assertEquals(new BigDecimal("300.00"), pricing.originalPrice());
        assertEquals(new BigDecimal("300.00"), pricing.totalPrice());
        assertEquals(new BigDecimal("30.00"), pricing.platformFee());
        assertEquals(new BigDecimal("270.00"), pricing.hostPayout());
        assertEquals(BigDecimal.ZERO, pricing.discountAmount());
        assertFalse(pricing.nonRefundable());
    }

    @Test
    void calculatePricing_with10PercentApologyCoupon_deductsFromPlatformFeeAndKeepsHostPayout() {
        BookingService.PricingBreakdown pricing = BookingService.calculatePricing(accommodation, 3, false, 10);

        assertEquals(new BigDecimal("300.00"), pricing.originalPrice());
        assertEquals(new BigDecimal("270.00"), pricing.totalPrice());
        assertEquals(new BigDecimal("30.00"), pricing.discountAmount());
        assertEquals(new BigDecimal("0.00"), pricing.platformFee());
        // Host still receives the full 90% ($270.00)
        assertEquals(new BigDecimal("270.00"), pricing.hostPayout());
    }

    @Test
    void calculatePricing_nonRefundableDisabled_throwsBadRequest() {
        accommodation.setNonRefundableOptionEnabled(false);

        assertThrows(BadRequestException.class,
                () -> BookingService.calculatePricing(accommodation, 2, true));
    }

    @Test
    void calculateRefundAmount_respectsPoliciesAndHostCancel() {
        Booking flexibleFuture = Booking.builder()
                .accommodation(accommodation)
                .totalPrice(new BigDecimal("200.00"))
                .cancellationPolicy(CancellationPolicy.FLEXIBLE)
                .status(BookingStatus.CONFIRMED)
                .checkInDate(LocalDate.now().plusDays(3))
                .build();
        assertEquals(new BigDecimal("200.00"), BookingService.calculateRefundAmount(flexibleFuture, false));

        Booking moderateMidWindow = Booking.builder()
                .accommodation(accommodation)
                .totalPrice(new BigDecimal("200.00"))
                .cancellationPolicy(CancellationPolicy.MODERATE)
                .status(BookingStatus.CONFIRMED)
                .checkInDate(LocalDate.now().plusDays(3))
                .build();
        assertEquals(new BigDecimal("100.00"), BookingService.calculateRefundAmount(moderateMidWindow, false));

        Booking strictTooLate = Booking.builder()
                .accommodation(accommodation)
                .totalPrice(new BigDecimal("200.00"))
                .cancellationPolicy(CancellationPolicy.STRICT)
                .status(BookingStatus.CONFIRMED)
                .checkInDate(LocalDate.now().plusDays(4))
                .build();
        assertEquals(BigDecimal.ZERO, BookingService.calculateRefundAmount(strictTooLate, false));

        // Host cancellation always grants a 100% refund even on non-refundable/strict bookings
        strictTooLate.setNonRefundable(true);
        assertEquals(new BigDecimal("200.00"), BookingService.calculateRefundAmount(strictTooLate, true));
    }

    @Test
    void create_validInstantBookWithCoupon_savesDiscountedBookingAndRedeemsCoupon() {
        LocalDate checkIn = LocalDate.now().plusDays(10);
        LocalDate checkOut = LocalDate.now().plusDays(13);

        BookingRequest req = new BookingRequest();
        req.setAccommodationId(100L);
        req.setCheckInDate(checkIn);
        req.setCheckOutDate(checkOut);
        req.setAdults(2);
        req.setCouponCode("SORRY-ABC123");

        CompensationCoupon coupon = CompensationCoupon.builder()
                .id(5L)
                .code("SORRY-ABC123")
                .guest(guest)
                .discountPercent(10)
                .status(CouponStatus.ACTIVE)
                .expiresAt(LocalDateTime.now().plusDays(30))
                .build();

        when(accommodationRepository.findById(100L)).thenReturn(Optional.of(accommodation));
        when(availabilityRepository.existsBlockedOverlap(100L, checkIn, checkOut)).thenReturn(false);
        when(bookingRepository.existsConfirmedOverlap(100L, checkIn, checkOut, null)).thenReturn(false);
        when(compensationCouponService.validateCouponForGuest("SORRY-ABC123", guest)).thenReturn(coupon);
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> {
            Booking b = inv.getArgument(0);
            b.setId(55L);
            return b;
        });
        when(paymentRepository.existsByBookingId(55L)).thenReturn(false);

        BookingResponse response = bookingService.create(req, guest);

        assertEquals(BookingStatus.CONFIRMED, response.getStatus());
        assertEquals(new BigDecimal("270.00"), response.getTotalPrice());
        assertEquals(new BigDecimal("30.00"), response.getDiscountAmount());
        assertEquals(new BigDecimal("0.00"), response.getPlatformFee());
        assertEquals(new BigDecimal("270.00"), response.getHostPayout());
        assertEquals("SORRY-ABC123", response.getCouponCode());
        verify(compensationCouponService).redeemCoupon(eq(coupon), any(Booking.class));
        verify(notificationService, times(2)).createNotification(any(), eq(NotificationType.BOOKING_CONFIRMED), any(), any());
    }

    @Test
    void create_hostBooksOwnAccommodation_throwsBadRequest() {
        BookingRequest req = new BookingRequest();
        req.setAccommodationId(100L);
        req.setCheckInDate(LocalDate.now().plusDays(5));
        req.setCheckOutDate(LocalDate.now().plusDays(7));
        req.setAdults(1);

        when(accommodationRepository.findById(100L)).thenReturn(Optional.of(accommodation));

        assertThrows(BadRequestException.class, () -> bookingService.create(req, host));
        verify(bookingRepository, never()).save(any());
    }

    @Test
    void create_overlappingConfirmedBooking_throwsBadRequest() {
        LocalDate checkIn = LocalDate.now().plusDays(5);
        LocalDate checkOut = LocalDate.now().plusDays(7);

        BookingRequest req = new BookingRequest();
        req.setAccommodationId(100L);
        req.setCheckInDate(checkIn);
        req.setCheckOutDate(checkOut);
        req.setAdults(2);

        when(accommodationRepository.findById(100L)).thenReturn(Optional.of(accommodation));
        when(availabilityRepository.existsBlockedOverlap(100L, checkIn, checkOut)).thenReturn(false);
        when(bookingRepository.existsConfirmedOverlap(100L, checkIn, checkOut, null)).thenReturn(true);

        assertThrows(BadRequestException.class, () -> bookingService.create(req, guest));
    }

    @Test
    void reject_pendingBookingWithCoupon_releasesCoupon() {
        Booking pendingBooking = Booking.builder()
                .id(77L)
                .accommodation(accommodation)
                .guest(guest)
                .checkInDate(LocalDate.now().plusDays(10))
                .checkOutDate(LocalDate.now().plusDays(12))
                .numberOfGuests(2)
                .totalPrice(new BigDecimal("180.00"))
                .couponCode("SORRY-ABC123")
                .status(BookingStatus.PENDING)
                .build();

        when(bookingRepository.findById(77L)).thenReturn(Optional.of(pendingBooking));
        when(bookingRepository.save(any(Booking.class))).thenAnswer(inv -> inv.getArgument(0));
        when(paymentRepository.existsByBookingId(77L)).thenReturn(false);

        BookingResponse response = bookingService.reject(77L, host);

        assertEquals(BookingStatus.REJECTED, response.getStatus());
        verify(compensationCouponService).releaseCoupon("SORRY-ABC123");
        verify(notificationService).createNotification(eq(guest), eq(NotificationType.BOOKING_REJECTED), any(), eq("/bookings"));
    }
}
