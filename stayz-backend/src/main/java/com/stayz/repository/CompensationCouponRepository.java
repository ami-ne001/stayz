package com.stayz.repository;

import com.stayz.entity.CompensationCoupon;
import com.stayz.enums.CouponStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CompensationCouponRepository extends JpaRepository<CompensationCoupon, Long> {

    Optional<CompensationCoupon> findByCodeIgnoreCase(String code);

    Optional<CompensationCoupon> findBySourceBookingId(Long sourceBookingId);

    List<CompensationCoupon> findBySourceBookingIdIn(Collection<Long> sourceBookingIds);

    List<CompensationCoupon> findByGuestIdAndStatusOrderByCreationDateDesc(Long guestId, CouponStatus status);

    List<CompensationCoupon> findByGuestIdOrderByCreationDateDesc(Long guestId);
}
