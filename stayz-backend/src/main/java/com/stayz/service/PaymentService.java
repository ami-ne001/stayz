package com.stayz.service;

import com.stayz.dto.request.ConfirmBookingPaymentRequest;
import com.stayz.dto.request.CreatePaymentIntentRequest;
import com.stayz.dto.response.InvoiceResponse;
import com.stayz.dto.response.PaymentIntentResponse;
import com.stayz.dto.response.PaymentResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.Payment;
import com.stayz.entity.User;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.NotificationType;
import com.stayz.enums.PaymentMethod;
import com.stayz.enums.PaymentStatus;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.Role;
import com.stayz.exception.ApiException;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.AvailabilityRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final StripeService stripeService;
    private final AccommodationRepository accommodationRepository;
    private final AvailabilityRepository availabilityRepository;
    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final CompensationCouponService compensationCouponService;

    // ── 1. Create PaymentIntent for a pending reservation ────────────────────
    @Transactional(readOnly = true)
    public PaymentIntentResponse createPaymentIntent(CreatePaymentIntentRequest request, User guest) {
        if (request.getBookingId() != null) {
            Booking booking = bookingRepository.findById(request.getBookingId())
                    .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + request.getBookingId()));

            if (!booking.getGuest().getId().equals(guest.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to pay for this booking");
            }
            if (paymentRepository.existsByBookingId(booking.getId())) {
                throw new BadRequestException("This booking is already paid");
            }
            if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new BadRequestException("Only confirmed bookings can be paid");
            }

            BigDecimal amount = booking.getTotalPrice();
            BigDecimal discountAmt = booking.getDiscountAmount() != null ? booking.getDiscountAmount() : BigDecimal.ZERO;
            BigDecimal originalAmt = amount.add(discountAmt);
            Accommodation accommodation = booking.getAccommodation();
            long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());

            Map<String, String> metadata = new HashMap<>();
            metadata.put("bookingId", booking.getId().toString());
            metadata.put("accommodationId", accommodation.getId().toString());
            metadata.put("guestId", guest.getId().toString());
            metadata.put("guestEmail", guest.getEmail());

            StripeService.StripeIntentResult result = stripeService.createPaymentIntent(amount, "usd", metadata);

            return PaymentIntentResponse.builder()
                    .clientSecret(result.clientSecret())
                    .paymentIntentId(result.paymentIntentId())
                    .publishableKey(stripeService.getPublishableKey())
                    .amount(amount)
                    .originalAmount(originalAmt)
                    .discountAmount(discountAmt)
                    .couponCode(booking.getCouponCode())
                    .currency("usd")
                    .nights(nights)
                    .pricePerNight(accommodation.getPricePerNight())
                    .simulated(result.simulated())
                    .build();
        }

        int[] guestBreakdown = BookingService.resolveGuestCounts(
                request.getAdults(),
                request.getChildren(),
                request.getInfants(),
                request.getPets(),
                request.getNumberOfGuests()
        );
        int pets = guestBreakdown[3];
        int countedGuests = guestBreakdown[4];

        Accommodation accommodation = validateAndGetAccommodation(
                request.getAccommodationId(),
                request.getCheckInDate(),
                request.getCheckOutDate(),
                countedGuests,
                pets,
                guest
        );

        long nights = ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        CompensationCoupon coupon = compensationCouponService.validateCouponForGuest(request.getCouponCode(), guest);
        BookingService.PricingBreakdown pricing = BookingService.calculatePricing(
                accommodation,
                nights,
                request.getNonRefundable(),
                coupon != null ? coupon.getDiscountPercent() : null
        );
        BigDecimal amount = pricing.totalPrice();

        Map<String, String> metadata = new HashMap<>();
        metadata.put("accommodationId", accommodation.getId().toString());
        metadata.put("guestId", guest.getId().toString());
        metadata.put("guestEmail", guest.getEmail());
        metadata.put("checkIn", request.getCheckInDate().toString());
        metadata.put("checkOut", request.getCheckOutDate().toString());
        metadata.put("nights", String.valueOf(nights));

        StripeService.StripeIntentResult result = stripeService.createPaymentIntent(amount, "usd", metadata);

        return PaymentIntentResponse.builder()
                .clientSecret(result.clientSecret())
                .paymentIntentId(result.paymentIntentId())
                .publishableKey(stripeService.getPublishableKey())
                .amount(amount)
                .originalAmount(pricing.originalPrice())
                .discountAmount(pricing.discountAmount())
                .couponCode(coupon != null ? coupon.getCode() : null)
                .currency("usd")
                .nights(nights)
                .pricePerNight(accommodation.getPricePerNight())
                .simulated(result.simulated())
                .build();
    }

    // ── 2. Confirm booking and record payment ────────────────────────────────
    @Transactional
    public PaymentResponse confirmBookingPayment(ConfirmBookingPaymentRequest request, User guest) {
        if (request.getBookingId() != null) {
            Booking booking = bookingRepository.findById(request.getBookingId())
                    .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + request.getBookingId()));

            if (!booking.getGuest().getId().equals(guest.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to pay for this booking");
            }
            if (paymentRepository.existsByBookingId(booking.getId())) {
                throw new BadRequestException("This booking is already paid");
            }
            if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new BadRequestException("Only confirmed bookings can be paid");
            }

            Payment payment = Payment.builder()
                    .booking(booking)
                    .amount(booking.getTotalPrice())
                    .currency("usd")
                    .paymentMethod(PaymentMethod.STRIPE_CARD)
                    .paymentStatus(PaymentStatus.VALIDATED)
                    .stripePaymentIntentId(request.getPaymentIntentId())
                    .cardLast4(request.getCardLast4() != null && !request.getCardLast4().isBlank() ? request.getCardLast4() : "4242")
                    .transactionDate(LocalDateTime.now())
                    .build();

            Payment savedPayment = paymentRepository.save(payment);

            notificationService.createNotification(
                    booking.getAccommodation().getHost(),
                    NotificationType.BOOKING_CONFIRMED,
                    "Payment received for confirmed booking '" + booking.getAccommodation().getTitle() + "' from " + guest.getFirstName() + ".",
                    "/host/" + booking.getAccommodation().getId() + "/bookings"
            );
            notificationService.createNotification(
                    guest,
                    NotificationType.BOOKING_CONFIRMED,
                    "Payment confirmed for your trip to '" + booking.getAccommodation().getTitle() + "'!",
                    "/bookings"
            );

            return toPaymentResponse(savedPayment);
        }

        int[] guestBreakdown = BookingService.resolveGuestCounts(
                request.getAdults(),
                request.getChildren(),
                request.getInfants(),
                request.getPets(),
                request.getNumberOfGuests()
        );
        int adults = guestBreakdown[0];
        int children = guestBreakdown[1];
        int infants = guestBreakdown[2];
        int pets = guestBreakdown[3];
        int countedGuests = guestBreakdown[4];

        Accommodation accommodation = validateAndGetAccommodation(
                request.getAccommodationId(),
                request.getCheckInDate(),
                request.getCheckOutDate(),
                countedGuests,
                pets,
                guest
        );

        long nights = ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        CompensationCoupon coupon = compensationCouponService.validateCouponForGuest(request.getCouponCode(), guest);
        BookingService.PricingBreakdown pricing = BookingService.calculatePricing(
                accommodation,
                nights,
                request.getNonRefundable(),
                coupon != null ? coupon.getDiscountPercent() : null
        );

        BookingStatus initialStatus = Boolean.TRUE.equals(accommodation.getInstantBook())
                ? BookingStatus.CONFIRMED
                : BookingStatus.PENDING;

        Booking booking = Booking.builder()
                .accommodation(accommodation)
                .guest(guest)
                .checkInDate(request.getCheckInDate())
                .checkOutDate(request.getCheckOutDate())
                .numberOfGuests(countedGuests)
                .adults(adults)
                .children(children)
                .infants(infants)
                .pets(pets)
                .totalPrice(pricing.totalPrice())
                .platformFee(pricing.platformFee())
                .hostPayout(pricing.hostPayout())
                .discountAmount(pricing.discountAmount())
                .couponCode(coupon != null ? coupon.getCode() : null)
                .nonRefundable(pricing.nonRefundable())
                .cancellationPolicy(accommodation.getCancellationPolicy() != null ? accommodation.getCancellationPolicy() : CancellationPolicy.FLEXIBLE)
                .status(initialStatus)
                .build();

        Booking savedBooking = bookingRepository.save(booking);

        if (coupon != null) {
            compensationCouponService.redeemCoupon(coupon, savedBooking);
        }

        Payment payment = Payment.builder()
                .booking(savedBooking)
                .amount(pricing.totalPrice())
                .currency("usd")
                .paymentMethod(PaymentMethod.STRIPE_CARD)
                .paymentStatus(PaymentStatus.VALIDATED)
                .stripePaymentIntentId(request.getPaymentIntentId())
                .cardLast4(request.getCardLast4() != null && !request.getCardLast4().isBlank() ? request.getCardLast4() : "4242")
                .transactionDate(LocalDateTime.now())
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        // Notifications
        if (initialStatus == BookingStatus.CONFIRMED) {
            notificationService.createNotification(
                    accommodation.getHost(),
                    NotificationType.BOOKING_CONFIRMED,
                    "New instant booking confirmed for '" + accommodation.getTitle() + "' with payment received.",
                    "/host/" + accommodation.getId() + "/bookings"
            );
            notificationService.createNotification(
                    guest,
                    NotificationType.BOOKING_CONFIRMED,
                    "Your payment and booking for '" + accommodation.getTitle() + "' are confirmed!",
                    "/bookings"
            );
        } else {
            notificationService.createNotification(
                    accommodation.getHost(),
                    NotificationType.BOOKING_REQUEST,
                    guest.getFirstName() + " " + guest.getLastName() + " submitted a paid reservation request for '" + accommodation.getTitle() + "'.",
                    "/host/" + accommodation.getId() + "/bookings"
            );
            notificationService.createNotification(
                    guest,
                    NotificationType.BOOKING_REQUEST,
                    "Payment authorized! Reservation request for '" + accommodation.getTitle() + "' is pending host approval.",
                    "/bookings"
            );
        }

        return toPaymentResponse(savedPayment);
    }

    // ── 3. Get payment details by booking ID ─────────────────────────────────
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentByBookingId(Long bookingId, User user) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        boolean isGuest = booking.getGuest().getId().equals(user.getId());
        boolean isHost = booking.getAccommodation().getHost().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isGuest && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to view payment details for this booking");
        }

        Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("No payment found for booking: " + bookingId));

        return toPaymentResponse(payment);
    }

    // ── 4. Get invoice details by booking ID ─────────────────────────────────
    @Transactional(readOnly = true)
    public InvoiceResponse getInvoiceByBookingId(Long bookingId, User user) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + bookingId));

        boolean isGuest = booking.getGuest().getId().equals(user.getId());
        boolean isHost = booking.getAccommodation().getHost().getId().equals(user.getId());
        boolean isAdmin = user.getRole() == Role.ADMIN;

        if (!isGuest && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not authorized to view the invoice for this booking");
        }

        Payment payment = paymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("No payment record found for booking: " + bookingId));

        Accommodation acc = booking.getAccommodation();
        User guest = booking.getGuest();
        User host = acc.getHost();
        long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());

        String invoiceNumber = String.format("INV-%d-%06d", payment.getTransactionDate().getYear(), payment.getId());

        return InvoiceResponse.builder()
                .invoiceNumber(invoiceNumber)
                .issueDate(payment.getTransactionDate())
                .status(payment.getPaymentStatus())
                .amountPaid(payment.getAmount())
                .currency(payment.getCurrency() != null ? payment.getCurrency().toUpperCase() : "USD")
                .paymentMethod(payment.getPaymentMethod())
                .cardLast4(payment.getCardLast4())
                .transactionReference(payment.getStripePaymentIntentId())
                .bookingId(booking.getId())
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .nights(nights)
                .numberOfGuests(booking.getNumberOfGuests())
                .pricePerNight(acc.getPricePerNight())
                .platformFee(booking.getPlatformFee())
                .discountAmount(booking.getDiscountAmount())
                .couponCode(booking.getCouponCode())
                .nonRefundable(booking.getNonRefundable())
                .totalAmount(booking.getTotalPrice())
                .guestId(guest.getId())
                .guestName(guest.getFirstName() + " " + guest.getLastName())
                .guestEmail(guest.getEmail())
                .hostId(host.getId())
                .hostName(host.getFirstName() + " " + host.getLastName())
                .accommodationId(acc.getId())
                .accommodationTitle(acc.getTitle())
                .accommodationAddress(acc.getAddress())
                .accommodationCity(acc.getCity())
                .accommodationCountry(acc.getCountry())
                .build();
    }

    // ── Validation helper ───────────────────────────────────────────────────
    private Accommodation validateAndGetAccommodation(
            Long accommodationId,
            LocalDate checkIn,
            LocalDate checkOut,
            int numberOfGuests,
            int pets,
            User guest
    ) {
        Accommodation accommodation = accommodationRepository.findById(accommodationId)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + accommodationId));

        if (accommodation.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new BadRequestException("Accommodation is not available for booking");
        }

        if (accommodation.getHost().getId().equals(guest.getId())) {
            throw new BadRequestException("Host cannot book their own accommodation");
        }

        if (!checkOut.isAfter(checkIn)) {
            throw new BadRequestException("Check-out date must be after check-in date");
        }

        LocalDate earliestCheckIn = LocalDate.now().plusDays(accommodation.getAdvanceNoticeDays());
        if (checkIn.isBefore(earliestCheckIn)) {
            throw new BadRequestException("Check-in date requires at least " + accommodation.getAdvanceNoticeDays() + " days advance notice");
        }

        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        if (nights < accommodation.getMinNights()) {
            throw new BadRequestException("Stay duration must be at least " + accommodation.getMinNights() + " nights");
        }
        if (nights > accommodation.getMaxNights()) {
            throw new BadRequestException("Stay duration cannot exceed " + accommodation.getMaxNights() + " nights");
        }

        if (numberOfGuests > accommodation.getMaxCapacity()) {
            throw new BadRequestException("Number of guests exceeds accommodation capacity of " + accommodation.getMaxCapacity());
        }

        if (pets > 0 && !Boolean.TRUE.equals(accommodation.getPetsAllowed())) {
            throw new BadRequestException("This accommodation does not allow pets");
        }

        // Availability window
        LocalDate today = LocalDate.now();
        switch (accommodation.getAvailabilityWindow()) {
            case MONTHS_3 -> {
                if (checkOut.isAfter(today.plusMonths(3))) throw new BadRequestException("Booking exceeds the 3-month availability window");
            }
            case MONTHS_6 -> {
                if (checkOut.isAfter(today.plusMonths(6))) throw new BadRequestException("Booking exceeds the 6-month availability window");
            }
            case MONTHS_9 -> {
                if (checkOut.isAfter(today.plusMonths(9))) throw new BadRequestException("Booking exceeds the 9-month availability window");
            }
            case MONTHS_12 -> {
                if (checkOut.isAfter(today.plusMonths(12))) throw new BadRequestException("Booking exceeds the 12-month availability window");
            }
            case UNAVAILABLE_BY_DEFAULT -> {
                if (!availabilityRepository.existsOpenPeriodCovering(accommodation.getId(), checkIn, checkOut)) {
                    throw new BadRequestException("Requested dates are outside the host's open availability periods");
                }
            }
        }

        if (availabilityRepository.existsBlockedOverlap(accommodation.getId(), checkIn, checkOut)) {
            throw new BadRequestException("Requested dates overlap with a blocked period");
        }

        if (bookingRepository.existsConfirmedOverlap(accommodation.getId(), checkIn, checkOut, null)) {
            throw new BadRequestException("Requested dates are already booked");
        }

        return accommodation;
    }

    private PaymentResponse toPaymentResponse(Payment p) {
        return PaymentResponse.builder()
                .id(p.getId())
                .bookingId(p.getBooking().getId())
                .amount(p.getAmount())
                .currency(p.getCurrency())
                .paymentMethod(p.getPaymentMethod())
                .paymentStatus(p.getPaymentStatus())
                .stripePaymentIntentId(p.getStripePaymentIntentId())
                .cardLast4(p.getCardLast4())
                .transactionDate(p.getTransactionDate())
                .build();
    }
}
