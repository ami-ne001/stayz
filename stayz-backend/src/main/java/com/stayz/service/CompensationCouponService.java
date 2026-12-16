package com.stayz.service;

import com.stayz.dto.response.CompensationCouponResponse;
import com.stayz.dto.response.SuggestedAlternativeResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Booking;
import com.stayz.entity.CompensationCoupon;
import com.stayz.entity.Photo;
import com.stayz.entity.User;
import com.stayz.enums.CouponStatus;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.CompensationCouponRepository;
import com.stayz.repository.ReviewRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CompensationCouponService {

    public static final int DEFAULT_DISCOUNT_PERCENT = 10;
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_SUGGESTIONS = 3;

    private final CompensationCouponRepository couponRepository;
    private final AccommodationRepository accommodationRepository;
    private final ReviewRepository reviewRepository;

    @Transactional
    public CompensationCoupon issueForCancelledBooking(Booking booking, String reason) {
        Optional<CompensationCoupon> existing = couponRepository.findBySourceBookingId(booking.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        Accommodation acc = booking.getAccommodation();
        String code = generateUniqueCode();

        CompensationCoupon coupon = CompensationCoupon.builder()
                .code(code)
                .guest(booking.getGuest())
                .sourceBooking(booking)
                .discountPercent(DEFAULT_DISCOUNT_PERCENT)
                .originalCity(acc.getCity())
                .originalCheckInDate(booking.getCheckInDate())
                .originalCheckOutDate(booking.getCheckOutDate())
                .reason(reason)
                .status(CouponStatus.ACTIVE)
                .expiresAt(LocalDateTime.now().plusDays(60))
                .build();

        return couponRepository.save(coupon);
    }

    @Transactional(readOnly = true)
    public List<SuggestedAlternativeResponse> findSuggestedAlternatives(Booking cancelledBooking, int discountPercent) {
        Accommodation original = cancelledBooking.getAccommodation();
        LocalDate checkIn = cancelledBooking.getCheckInDate();
        LocalDate checkOut = cancelledBooking.getCheckOutDate();

        if (checkIn == null || checkOut == null || !checkIn.isAfter(LocalDate.now())) {
            return List.of();
        }

        long nights = ChronoUnit.DAYS.between(checkIn, checkOut);
        if (nights <= 0) {
            return List.of();
        }

        int countedGuests = (cancelledBooking.getAdults() != null ? cancelledBooking.getAdults() : 1)
                + (cancelledBooking.getChildren() != null ? cancelledBooking.getChildren() : 0);
        boolean requiresPets = cancelledBooking.getPets() != null && cancelledBooking.getPets() > 0;

        List<Accommodation> candidates = accommodationRepository.search(
                original.getCity(),
                Math.max(1, countedGuests),
                null,
                null,
                null,
                requiresPets ? Boolean.TRUE : null,
                checkIn,
                checkOut
        );

        LocalDate today = LocalDate.now();
        BigDecimal originalRate = original.getPricePerNight() != null ? original.getPricePerNight() : BigDecimal.ZERO;
        BigDecimal discountMultiplier = BigDecimal.valueOf(100 - discountPercent)
                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);

        return candidates.stream()
                .filter(a -> !a.getId().equals(original.getId()))
                .filter(a -> !a.getHost().getId().equals(original.getHost().getId()))
                .filter(a -> !a.getHost().getId().equals(cancelledBooking.getGuest().getId()))
                .filter(a -> BookingService.isWithinMaxMonthsWindow(a, checkOut))
                .filter(a -> {
                    LocalDate earliest = today.plusDays(a.getAdvanceNoticeDays() != null ? a.getAdvanceNoticeDays() : 0);
                    return !checkIn.isBefore(earliest);
                })
                .filter(a -> (a.getMinNights() == null || nights >= a.getMinNights())
                        && (a.getMaxNights() == null || nights <= a.getMaxNights()))
                .sorted(Comparator
                        .comparing((Accommodation a) -> !Boolean.TRUE.equals(a.getInstantBook()))
                        .thenComparing(a -> a.getPricePerNight().subtract(originalRate).abs()))
                .limit(MAX_SUGGESTIONS)
                .map(a -> {
                    BigDecimal originalTotal = a.getPricePerNight()
                            .multiply(BigDecimal.valueOf(nights))
                            .setScale(2, RoundingMode.HALF_UP);
                    BigDecimal discountedTotal = originalTotal
                            .multiply(discountMultiplier)
                            .setScale(2, RoundingMode.HALF_UP);

                    Double avg = reviewRepository.findAverageRatingByAccommodationId(a.getId());
                    Double roundedAvg = avg != null ? Math.round(avg * 10.0) / 10.0 : null;

                    String primaryPhoto = a.getPhotos().stream()
                            .sorted(Comparator.comparing(Photo::getDisplayOrder))
                            .map(Photo::getUrl)
                            .findFirst()
                            .orElse(null);

                    return SuggestedAlternativeResponse.builder()
                            .id(a.getId())
                            .title(a.getTitle())
                            .city(a.getCity())
                            .country(a.getCountry())
                            .propertyType(a.getPropertyType())
                            .pricePerNight(a.getPricePerNight())
                            .originalTotal(originalTotal)
                            .discountedTotal(discountedTotal)
                            .instantBook(Boolean.TRUE.equals(a.getInstantBook()))
                            .averageRating(roundedAvg)
                            .primaryPhotoUrl(primaryPhoto)
                            .maxCapacity(a.getMaxCapacity())
                            .build();
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public CompensationCoupon validateCouponForGuest(String code, User guest) {
        if (code == null || code.isBlank()) {
            return null;
        }
        CompensationCoupon coupon = couponRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new BadRequestException("Invalid coupon code: " + code.trim()));

        if (!coupon.getGuest().getId().equals(guest.getId())) {
            throw new BadRequestException("This apology coupon does not belong to your account");
        }
        if (coupon.getStatus() == CouponStatus.USED) {
            throw new BadRequestException("This apology coupon has already been used");
        }
        if (coupon.getStatus() == CouponStatus.EXPIRED || coupon.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("This apology coupon has expired");
        }
        return coupon;
    }

    @Transactional
    public void redeemCoupon(CompensationCoupon coupon, Booking booking) {
        if (coupon == null) {
            return;
        }
        coupon.setStatus(CouponStatus.USED);
        coupon.setUsedBooking(booking);
        coupon.setUsedAt(LocalDateTime.now());
        couponRepository.save(coupon);
    }

    @Transactional
    public void releaseCoupon(String couponCode) {
        if (couponCode == null || couponCode.isBlank()) {
            return;
        }
        couponRepository.findByCodeIgnoreCase(couponCode.trim()).ifPresent(coupon -> {
            if (coupon.getStatus() == CouponStatus.USED) {
                if (coupon.getExpiresAt().isAfter(LocalDateTime.now())) {
                    coupon.setStatus(CouponStatus.ACTIVE);
                } else {
                    coupon.setStatus(CouponStatus.EXPIRED);
                }
                coupon.setUsedBooking(null);
                coupon.setUsedAt(null);
                couponRepository.save(coupon);
            }
        });
    }

    @Transactional
    public List<CompensationCouponResponse> getActiveCouponsForGuest(Long guestId) {
        LocalDateTime now = LocalDateTime.now();
        List<CompensationCoupon> active = couponRepository
                .findByGuestIdAndStatusOrderByCreationDateDesc(guestId, CouponStatus.ACTIVE);

        return active.stream()
                .filter(c -> {
                    if (c.getExpiresAt().isBefore(now)) {
                        c.setStatus(CouponStatus.EXPIRED);
                        couponRepository.save(c);
                        return false;
                    }
                    return true;
                })
                .map(this::toResponse)
                .toList();
    }

    public CompensationCouponResponse toResponse(CompensationCoupon coupon) {
        if (coupon == null) {
            return null;
        }
        CouponStatus effectiveStatus = coupon.getStatus();
        if (effectiveStatus == CouponStatus.ACTIVE && coupon.getExpiresAt().isBefore(LocalDateTime.now())) {
            effectiveStatus = CouponStatus.EXPIRED;
        }
        return CompensationCouponResponse.builder()
                .id(coupon.getId())
                .code(coupon.getCode())
                .discountPercent(coupon.getDiscountPercent())
                .originalCity(coupon.getOriginalCity())
                .originalCheckInDate(coupon.getOriginalCheckInDate())
                .originalCheckOutDate(coupon.getOriginalCheckOutDate())
                .reason(coupon.getReason())
                .status(effectiveStatus)
                .expiresAt(coupon.getExpiresAt())
                .usedAt(coupon.getUsedAt())
                .usedBookingId(coupon.getUsedBooking() != null ? coupon.getUsedBooking().getId() : null)
                .build();
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 10; attempt++) {
            StringBuilder sb = new StringBuilder("SORRY-");
            for (int i = 0; i < 6; i++) {
                sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            if (couponRepository.findByCodeIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
        }
        return "SORRY-" + System.currentTimeMillis();
    }
}
