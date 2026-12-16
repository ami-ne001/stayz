package com.stayz.entity;

import com.stayz.enums.CouponStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "compensation_coupons")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CompensationCoupon {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "guest_id", nullable = false)
    private User guest;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_booking_id")
    private Booking sourceBooking;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "used_booking_id")
    private Booking usedBooking;

    @Column(nullable = false)
    @Builder.Default
    private Integer discountPercent = 10;

    private String originalCity;

    private LocalDate originalCheckInDate;

    private LocalDate originalCheckOutDate;

    private String reason;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CouponStatus status = CouponStatus.ACTIVE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime creationDate;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    private LocalDateTime usedAt;

    @PrePersist
    protected void onCreate() {
        this.creationDate = LocalDateTime.now();
        if (this.expiresAt == null) {
            this.expiresAt = this.creationDate.plusDays(60);
        }
    }
}
