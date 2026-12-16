package com.stayz.dto.response;

import com.stayz.enums.CouponStatus;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Builder
public class CompensationCouponResponse {
    private Long id;
    private String code;
    private Integer discountPercent;
    private String originalCity;
    private LocalDate originalCheckInDate;
    private LocalDate originalCheckOutDate;
    private String reason;
    private CouponStatus status;
    private LocalDateTime expiresAt;
    private LocalDateTime usedAt;
    private Long usedBookingId;
}
