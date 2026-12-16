package com.stayz.service;

import com.stayz.dto.request.BookingRequest;
import com.stayz.dto.response.BookingResponse;
import com.stayz.dto.response.CompensationCouponResponse;
import com.stayz.dto.response.SuggestedAlternativeResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.User;
import com.stayz.enums.BookingStatus;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.CouponStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.Role;
import com.stayz.exception.ApiException;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.AvailabilityRepository;
import com.stayz.repository.BookingRepository;
import com.stayz.repository.CompensationCouponRepository;
import com.stayz.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final AccommodationRepository accommodationRepository;
    private final AvailabilityRepository availabilityRepository;
    private final PaymentRepository paymentRepository;
    private final NotificationService notificationService;
    private final CompensationCouponRepository compensationCouponRepository;
    private final CompensationCouponService compensationCouponService;

    // ──────────────────────── CREATE ────────────────────────

    @Transactional
    public BookingResponse create(BookingRequest request, User guest) {
        Accommodation accommodation = accommodationRepository.findById(request.getAccommodationId())
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + request.getAccommodationId()));

        if (accommodation.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new BadRequestException("Accommodation is not available for booking");
        }

        if (accommodation.getHost().getId().equals(guest.getId())) {
            throw new BadRequestException("Host cannot book their own accommodation");
        }

        if (!request.getCheckOutDate().isAfter(request.getCheckInDate())) {
            throw new BadRequestException("Check-out date must be after check-in date");
        }

        LocalDate earliestCheckIn = LocalDate.now().plusDays(accommodation.getAdvanceNoticeDays());
        if (request.getCheckInDate().isBefore(earliestCheckIn)) {
            throw new BadRequestException("Check-in date requires at least " + accommodation.getAdvanceNoticeDays() + " days advance notice");
        }

        long nights = ChronoUnit.DAYS.between(request.getCheckInDate(), request.getCheckOutDate());
        if (nights < accommodation.getMinNights()) {
            throw new BadRequestException("Stay duration must be at least " + accommodation.getMinNights() + " nights");
        }
        if (nights > accommodation.getMaxNights()) {
            throw new BadRequestException("Stay duration cannot exceed " + accommodation.getMaxNights() + " nights");
        }

        int[] guestBreakdown = resolveGuestCounts(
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

        if (countedGuests > accommodation.getMaxCapacity()) {
            throw new BadRequestException("Number of guests (" + countedGuests + ") exceeds accommodation capacity of " + accommodation.getMaxCapacity());
        }

        if (pets > 0 && !Boolean.TRUE.equals(accommodation.getPetsAllowed())) {
            throw new BadRequestException("This accommodation does not allow pets");
        }

        validateAvailabilityWindow(accommodation, request.getCheckInDate(), request.getCheckOutDate());

        if (availabilityRepository.existsBlockedOverlap(accommodation.getId(), request.getCheckInDate(), request.getCheckOutDate())) {
            throw new BadRequestException("Requested dates overlap with a blocked period");
        }

        if (bookingRepository.existsConfirmedOverlap(accommodation.getId(), request.getCheckInDate(), request.getCheckOutDate(), null)) {
            throw new BadRequestException("Requested dates are already booked");
        }

        CompensationCoupon coupon = compensationCouponService.validateCouponForGuest(request.getCouponCode(), guest);
        PricingBreakdown pricing = calculatePricing(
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

        Booking saved = bookingRepository.save(booking);

        if (coupon != null) {
            compensationCouponService.redeemCoupon(coupon, saved);
        }

        if (initialStatus == BookingStatus.CONFIRMED) {
            notificationService.createNotification(
                    accommodation.getHost(),
                    NotificationType.BOOKING_CONFIRMED,
                    "New instant booking confirmed for '" + accommodation.getTitle() + "' by " + guest.getFirstName() + " " + guest.getLastName() + ".",
                    "/host/" + accommodation.getId() + "/bookings"
            );
            notificationService.createNotification(
                    guest,
                    NotificationType.BOOKING_CONFIRMED,
                    "Your reservation at '" + accommodation.getTitle() + "' is confirmed!",
                    "/bookings"
            );
        } else {
            notificationService.createNotification(
                    accommodation.getHost(),
                    NotificationType.BOOKING_REQUEST,
                    "New booking request received for '" + accommodation.getTitle() + "' from " + guest.getFirstName() + " " + guest.getLastName() + ".",
                    "/host/" + accommodation.getId() + "/bookings"
            );
        }

        return toResponse(saved);
    }

    // ──────────────────────── READ ────────────────────────

    @Transactional(readOnly = true)
    public BookingResponse getById(Long id, User currentUser) {
        Booking booking = findOrThrow(id);

        boolean isGuest = booking.getGuest().getId().equals(currentUser.getId());
        boolean isHost = booking.getAccommodation().getHost().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;

        if (!isGuest && !isHost && !isAdmin) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied to this booking");
        }

        return toResponse(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(User guest) {
        List<Booking> bookings = bookingRepository.findByGuestIdOrderByCreationDateDesc(guest.getId());
        List<Long> bookingIds = bookings.stream().map(Booking::getId).toList();
        Map<Long, CompensationCoupon> couponByBookingId = bookingIds.isEmpty()
                ? Map.of()
                : compensationCouponRepository.findBySourceBookingIdIn(bookingIds).stream()
                        .collect(Collectors.toMap(c -> c.getSourceBooking().getId(), Function.identity()));

        return bookings.stream()
                .map(b -> toResponse(b, couponByBookingId.get(b.getId()), true))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getHostBookings(User host) {
        return bookingRepository.findByAccommodationHostIdOrderByCreationDateDesc(host.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getAccommodationBookings(Long accommodationId, User host) {
        Accommodation accommodation = accommodationRepository.findById(accommodationId)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + accommodationId));

        if (!accommodation.getHost().getId().equals(host.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not own this accommodation");
        }

        return bookingRepository.findByAccommodationIdOrderByCheckInDateDesc(accommodationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // ──────────────────────── HOST ACTIONS ────────────────────────

    @Transactional
    public BookingResponse confirm(Long bookingId, User host) {
        Booking booking = findOrThrow(bookingId);

        if (!booking.getAccommodation().getHost().getId().equals(host.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only confirm bookings for your own accommodations");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Only pending bookings can be confirmed. Current status: " + booking.getStatus());
        }

        if (bookingRepository.existsConfirmedOverlap(
                booking.getAccommodation().getId(),
                booking.getCheckInDate(),
                booking.getCheckOutDate(),
                booking.getId())) {
            throw new BadRequestException("Cannot confirm: dates now conflict with another confirmed booking");
        }

        booking.setStatus(BookingStatus.CONFIRMED);
        Booking saved = bookingRepository.save(booking);

        notificationService.createNotification(
                booking.getGuest(),
                NotificationType.BOOKING_CONFIRMED,
                "Your booking request for '" + booking.getAccommodation().getTitle() + "' has been confirmed by the host! Please complete payment to finalize your reservation.",
                "/bookings"
        );

        return toResponse(saved);
    }

    @Transactional
    public BookingResponse reject(Long bookingId, User host) {
        Booking booking = findOrThrow(bookingId);

        if (!booking.getAccommodation().getHost().getId().equals(host.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only reject bookings for your own accommodations");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BadRequestException("Only pending bookings can be rejected. Current status: " + booking.getStatus());
        }

        booking.setStatus(BookingStatus.REJECTED);
        Booking saved = bookingRepository.save(booking);

        if (booking.getCouponCode() != null) {
            compensationCouponService.releaseCoupon(booking.getCouponCode());
        }

        notificationService.createNotification(
                booking.getGuest(),
                NotificationType.BOOKING_REJECTED,
                "Your booking request for '" + booking.getAccommodation().getTitle() + "' was declined.",
                "/bookings"
        );

        return toResponse(saved);
    }

    // ──────────────────────── CANCELLATION ────────────────────────

    @Transactional
    public BookingResponse cancel(Long bookingId, User user) {
        Booking booking = findOrThrow(bookingId);

        boolean isGuest = booking.getGuest().getId().equals(user.getId());
        boolean isHost = booking.getAccommodation().getHost().getId().equals(user.getId());

        if (!isGuest && !isHost) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You are not authorized to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED || booking.getStatus() == BookingStatus.REJECTED) {
            throw new BadRequestException("Booking is already " + booking.getStatus());
        }

        if (booking.getStatus() == BookingStatus.COMPLETED) {
            throw new BadRequestException("Cannot cancel a completed booking");
        }

        if (booking.getStatus() == BookingStatus.CONFIRMED && !booking.getCheckInDate().isAfter(LocalDate.now())) {
            throw new BadRequestException("Cannot cancel a booking that has already started or passed");
        }

        BigDecimal refundAmount = calculateRefundAmount(booking, isHost);
        booking.setRefundAmount(refundAmount);
        booking.setStatus(BookingStatus.CANCELLED);
        Booking saved = bookingRepository.save(booking);

        if (!isGuest && booking.getCouponCode() != null) {
            compensationCouponService.releaseCoupon(booking.getCouponCode());
        }

        if (isGuest) {
            notificationService.createNotification(
                    booking.getAccommodation().getHost(),
                    NotificationType.BOOKING_CANCELLED,
                    booking.getGuest().getFirstName() + " " + booking.getGuest().getLastName()
                            + " cancelled their reservation for '" + booking.getAccommodation().getTitle()
                            + "' (Refund issued: $" + refundAmount + ").",
                    "/host/" + booking.getAccommodation().getId() + "/bookings"
            );
        } else {
            notificationService.createNotification(
                    booking.getGuest(),
                    NotificationType.BOOKING_CANCELLED,
                    "Your reservation for '" + booking.getAccommodation().getTitle()
                            + "' was cancelled by the host (Full refund: $" + refundAmount + ").",
                    "/bookings"
            );
        }

        return toResponse(saved);
    }

    // ──────────────────────── HELPERS ────────────────────────

    private Booking findOrThrow(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + id));
    }

    private void validateAvailabilityWindow(Accommodation accommodation, LocalDate checkIn, LocalDate checkOut) {
        LocalDate today = LocalDate.now();
        switch (accommodation.getAvailabilityWindow()) {
            case MONTHS_3 -> {
                if (checkOut.isAfter(today.plusMonths(3))) {
                    throw new BadRequestException("Booking exceeds the 3-month availability window");
                }
            }
            case MONTHS_6 -> {
                if (checkOut.isAfter(today.plusMonths(6))) {
                    throw new BadRequestException("Booking exceeds the 6-month availability window");
                }
            }
            case MONTHS_9 -> {
                if (checkOut.isAfter(today.plusMonths(9))) {
                    throw new BadRequestException("Booking exceeds the 9-month availability window");
                }
            }
            case MONTHS_12 -> {
                if (checkOut.isAfter(today.plusMonths(12))) {
                    throw new BadRequestException("Booking exceeds the 12-month availability window");
                }
            }
            case UNAVAILABLE_BY_DEFAULT -> {
                if (!availabilityRepository.existsOpenPeriodCovering(accommodation.getId(), checkIn, checkOut)) {
                    throw new BadRequestException("Requested dates are outside the host's open availability periods");
                }
            }
        }
    }

    public static boolean isWithinMaxMonthsWindow(Accommodation accommodation, LocalDate checkOut) {
        LocalDate today = LocalDate.now();
        return switch (accommodation.getAvailabilityWindow()) {
            case MONTHS_3 -> !checkOut.isAfter(today.plusMonths(3));
            case MONTHS_6 -> !checkOut.isAfter(today.plusMonths(6));
            case MONTHS_9 -> !checkOut.isAfter(today.plusMonths(9));
            case MONTHS_12 -> !checkOut.isAfter(today.plusMonths(12));
            case UNAVAILABLE_BY_DEFAULT -> true;
        };
    }

    private BookingResponse toResponse(Booking booking) {
        return toResponse(booking, null, false);
    }

    private BookingResponse toResponse(Booking booking, CompensationCoupon coupon, boolean includeSuggestions) {
        long nights = ChronoUnit.DAYS.between(booking.getCheckInDate(), booking.getCheckOutDate());
        Accommodation acc = booking.getAccommodation();
        User guest = booking.getGuest();
        User host = acc.getHost();

        CompensationCouponResponse couponResponse = compensationCouponService.toResponse(coupon);
        List<SuggestedAlternativeResponse> suggestions = List.of();
        if (includeSuggestions
                && couponResponse != null
                && couponResponse.getStatus() == CouponStatus.ACTIVE) {
            suggestions = compensationCouponService.findSuggestedAlternatives(booking, couponResponse.getDiscountPercent());
        }

        return BookingResponse.builder()
                .id(booking.getId())
                .accommodationId(acc.getId())
                .accommodationTitle(acc.getTitle())
                .accommodationCity(acc.getCity())
                .hostId(host.getId())
                .hostName(host.getFirstName() + " " + host.getLastName())
                .guestId(guest.getId())
                .guestName(guest.getFirstName() + " " + guest.getLastName())
                .guestEmail(guest.getEmail())
                .checkInDate(booking.getCheckInDate())
                .checkOutDate(booking.getCheckOutDate())
                .numberOfGuests(booking.getNumberOfGuests())
                .adults(booking.getAdults())
                .children(booking.getChildren())
                .infants(booking.getInfants())
                .pets(booking.getPets())
                .nights(nights)
                .pricePerNight(acc.getPricePerNight())
                .totalPrice(booking.getTotalPrice())
                .platformFee(booking.getPlatformFee() != null
                        ? booking.getPlatformFee()
                        : booking.getTotalPrice().multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP))
                .hostPayout(booking.getHostPayout() != null
                        ? booking.getHostPayout()
                        : booking.getTotalPrice().multiply(new BigDecimal("0.90")).setScale(2, RoundingMode.HALF_UP))
                .discountAmount(booking.getDiscountAmount())
                .couponCode(booking.getCouponCode())
                .nonRefundable(Boolean.TRUE.equals(booking.getNonRefundable()))
                .cancellationPolicy(booking.getCancellationPolicy() != null
                        ? booking.getCancellationPolicy()
                        : (acc.getCancellationPolicy() != null ? acc.getCancellationPolicy() : CancellationPolicy.FLEXIBLE))
                .refundAmount(booking.getRefundAmount())
                .cancellationReason(booking.getCancellationReason())
                .status(booking.getStatus())
                .creationDate(booking.getCreationDate())
                .paid(paymentRepository.existsByBookingId(booking.getId()))
                .compensationCoupon(couponResponse)
                .suggestedAlternatives(suggestions)
                .build();
    }

    public static int[] resolveGuestCounts(
            Integer reqAdults,
            Integer reqChildren,
            Integer reqInfants,
            Integer reqPets,
            Integer fallbackNumberOfGuests
    ) {
        int adults;
        int children;
        int infants;
        int pets;

        if (reqAdults != null) {
            if (reqAdults < 1) {
                throw new BadRequestException("At least 1 adult guest is required");
            }
            adults = reqAdults;
            children = reqChildren != null ? reqChildren : 0;
            infants = reqInfants != null ? reqInfants : 0;
            pets = reqPets != null ? reqPets : 0;
        } else if (fallbackNumberOfGuests != null && fallbackNumberOfGuests >= 1) {
            adults = fallbackNumberOfGuests;
            children = 0;
            infants = 0;
            pets = 0;
        } else {
            throw new BadRequestException("At least 1 adult guest is required");
        }

        if (children < 0 || infants < 0 || pets < 0) {
            throw new BadRequestException("Guest counts cannot be negative");
        }
        if (infants > 5) {
            throw new BadRequestException("Maximum 5 infants allowed per booking");
        }
        if (pets > 5) {
            throw new BadRequestException("Maximum 5 pets allowed per booking");
        }

        int countedGuests = adults + children; // Infants and pets do not count toward maxCapacity
        return new int[]{adults, children, infants, pets, countedGuests};
    }

    public record PricingBreakdown(
            BigDecimal originalPrice,
            BigDecimal totalPrice,
            BigDecimal platformFee,
            BigDecimal hostPayout,
            BigDecimal discountAmount,
            boolean nonRefundable
    ) {}

    public static PricingBreakdown calculatePricing(Accommodation acc, long nights, Boolean nonRefundableReq) {
        return calculatePricing(acc, nights, nonRefundableReq, null);
    }

    public static PricingBreakdown calculatePricing(
            Accommodation acc,
            long nights,
            Boolean nonRefundableReq,
            Integer couponDiscountPercent
    ) {
        boolean isNonRefundable = Boolean.TRUE.equals(nonRefundableReq);
        if (isNonRefundable && !Boolean.TRUE.equals(acc.getNonRefundableOptionEnabled())) {
            throw new BadRequestException("This property does not offer a non-refundable discount option");
        }

        BigDecimal baseTotal = acc.getPricePerNight().multiply(BigDecimal.valueOf(nights));
        BigDecimal listTotal = isNonRefundable
                ? baseTotal.multiply(new BigDecimal("0.90")).setScale(2, RoundingMode.HALF_UP)
                : baseTotal.setScale(2, RoundingMode.HALF_UP);

        // Host payout is always based on the standard 90% share so Stayz absorbs the apology promo
        BigDecimal standardPlatformFee = listTotal.multiply(new BigDecimal("0.10")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal hostPayout = listTotal.subtract(standardPlatformFee);

        BigDecimal discountAmount = BigDecimal.ZERO;
        if (couponDiscountPercent != null && couponDiscountPercent > 0) {
            discountAmount = listTotal
                    .multiply(BigDecimal.valueOf(couponDiscountPercent))
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        }

        BigDecimal finalTotal = listTotal.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal effectivePlatformFee = standardPlatformFee.subtract(discountAmount).max(BigDecimal.ZERO);

        return new PricingBreakdown(listTotal, finalTotal, effectivePlatformFee, hostPayout, discountAmount, isNonRefundable);
    }

    public static BigDecimal calculateRefundAmount(Booking booking, boolean cancelledByHost) {
        BigDecimal total = booking.getTotalPrice() != null ? booking.getTotalPrice() : BigDecimal.ZERO;
        if (cancelledByHost || booking.getStatus() == BookingStatus.PENDING) {
            return total;
        }
        if (Boolean.TRUE.equals(booking.getNonRefundable())) {
            return BigDecimal.ZERO;
        }

        CancellationPolicy policy = booking.getCancellationPolicy() != null
                ? booking.getCancellationPolicy()
                : (booking.getAccommodation().getCancellationPolicy() != null
                    ? booking.getAccommodation().getCancellationPolicy()
                    : CancellationPolicy.FLEXIBLE);

        long daysBefore = ChronoUnit.DAYS.between(LocalDate.now(), booking.getCheckInDate());

        return switch (policy) {
            case FLEXIBLE -> daysBefore >= 1 ? total : BigDecimal.ZERO;
            case MODERATE -> {
                if (daysBefore >= 5) yield total;
                if (daysBefore >= 1) yield total.multiply(new BigDecimal("0.50")).setScale(2, RoundingMode.HALF_UP);
                yield BigDecimal.ZERO;
            }
            case STRICT -> daysBefore >= 7
                    ? total.multiply(new BigDecimal("0.50")).setScale(2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
        };
    }
}
