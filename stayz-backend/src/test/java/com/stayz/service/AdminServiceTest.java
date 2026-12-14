package com.stayz.service;

import com.stayz.dto.response.SuggestedAlternativeResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.Payment;
import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.CouponStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.PaymentStatus;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.HostApplicationRepository;
import com.stayz.repository.PaymentRepository;
import com.stayz.repository.ReportRepository;
import com.stayz.repository.ReviewRepository;
import com.stayz.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private AccommodationRepository accommodationRepository;
    @Mock private BookingRepository bookingRepository;
    @Mock private ReviewRepository reviewRepository;
    @Mock private ReportRepository reportRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private StripeService stripeService;
    @Mock private NotificationService notificationService;
    @Mock private HostApplicationRepository hostApplicationRepository;
    @Mock private CompensationCouponService compensationCouponService;

    @InjectMocks
    private AdminService adminService;

    private User host;
    private User guest;
    private Accommodation accommodation;
    private Booking activeBooking;

    @BeforeEach
    void setUp() {
        host = User.builder().id(1L).firstName("Host").lastName("User").role(Role.HOST).build();
        guest = User.builder().id(2L).firstName("Guest").lastName("User").role(Role.GUEST).build();
        accommodation = Accommodation.builder()
                .id(50L)
                .host(host)
                .title("Luxury Atlas Villa")
                .city("Marrakech")
                .publicationStatus(PublicationStatus.PUBLISHED)
                .build();
        activeBooking = Booking.builder()
                .id(18L)
                .accommodation(accommodation)
                .guest(guest)
                .checkInDate(LocalDate.now().plusDays(15))
                .checkOutDate(LocalDate.now().plusDays(18))
                .totalPrice(new BigDecimal("1050.00"))
                .status(BookingStatus.CONFIRMED)
                .build();
    }

    @Test
    void suspendAccommodation_cancelsActiveBookingRefundsStripeIssuesCouponAndNotifies() {
        Payment payment = Payment.builder()
                .id(300L)
                .booking(activeBooking)
                .amount(new BigDecimal("1050.00"))
                .paymentStatus(PaymentStatus.VALIDATED)
                .stripePaymentIntentId("pi_test_123")
                .build();

        CompensationCoupon coupon = CompensationCoupon.builder()
                .code("SORRY-XYZ123")
                .discountPercent(10)
                .status(CouponStatus.ACTIVE)
                .build();

        SuggestedAlternativeResponse alt = SuggestedAlternativeResponse.builder()
                .id(99L)
                .title("Alternative Riad")
                .city("Marrakech")
                .build();

        when(accommodationRepository.findById(50L)).thenReturn(Optional.of(accommodation));
        when(bookingRepository.findActiveBookings(eq(50L), any(LocalDate.class))).thenReturn(List.of(activeBooking));
        when(paymentRepository.findByBookingId(18L)).thenReturn(Optional.of(payment));
        when(compensationCouponService.issueForCancelledBooking(activeBooking, "Safety violation")).thenReturn(coupon);
        when(compensationCouponService.findSuggestedAlternatives(activeBooking, 10)).thenReturn(List.of(alt));

        adminService.suspendAccommodation(50L, "Safety violation");

        assertEquals(PublicationStatus.SUSPENDED, accommodation.getPublicationStatus());
        assertEquals(BookingStatus.CANCELLED, activeBooking.getStatus());
        assertEquals(new BigDecimal("1050.00"), activeBooking.getRefundAmount());
        assertEquals("Safety violation", activeBooking.getCancellationReason());
        assertEquals(PaymentStatus.REFUNDED, payment.getPaymentStatus());

        verify(stripeService).refund("pi_test_123");

        ArgumentCaptor<String> msgCaptor = ArgumentCaptor.forClass(String.class);
        verify(notificationService).createNotification(eq(guest), eq(NotificationType.BOOKING_CANCELLED), msgCaptor.capture(), eq("/bookings"));
        String guestMessage = msgCaptor.getValue();
        assertTrue(guestMessage.contains("Safety violation"));
        assertTrue(guestMessage.contains("SORRY-XYZ123"));
        assertTrue(guestMessage.contains("1 available stay(s) in Marrakech"));

        verify(notificationService).createNotification(eq(host), eq(NotificationType.BOOKING_CANCELLED), any(), any());
    }

    @Test
    void suspendAccommodation_alreadySuspended_throwsBadRequest() {
        accommodation.setPublicationStatus(PublicationStatus.SUSPENDED);
        when(accommodationRepository.findById(50L)).thenReturn(Optional.of(accommodation));

        assertThrows(BadRequestException.class, () -> adminService.suspendAccommodation(50L, "Duplicate"));
        verify(bookingRepository, never()).findActiveBookings(any(), any());
    }

    @Test
    void updateUserStatus_targetIsAdmin_throwsBadRequest() {
        User adminUser = User.builder().id(99L).role(Role.ADMIN).accountStatus(AccountStatus.ACTIVE).build();
        when(userRepository.findById(99L)).thenReturn(Optional.of(adminUser));

        assertThrows(BadRequestException.class,
                () -> adminService.updateUserStatus(99L, AccountStatus.SUSPENDED));
        verify(userRepository, never()).save(any());
    }
}
