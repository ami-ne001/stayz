package com.stayz.controller;

import com.stayz.dto.response.CompensationCouponResponse;
import com.stayz.entity.CompensationCoupon;
import com.stayz.security.SecurityUser;
import com.stayz.service.CompensationCouponService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/coupons")
@RequiredArgsConstructor
@CrossOrigin
public class CouponController {

    private final CompensationCouponService couponService;

    @GetMapping("/my-active")
    public ResponseEntity<List<CompensationCouponResponse>> getMyActiveCoupons(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(couponService.getActiveCouponsForGuest(principal.getUser().getId()));
    }

    @GetMapping("/validate")
    public ResponseEntity<CompensationCouponResponse> validateCoupon(
            @RequestParam String code,
            @AuthenticationPrincipal SecurityUser principal) {
        CompensationCoupon coupon = couponService.validateCouponForGuest(code, principal.getUser());
        return ResponseEntity.ok(couponService.toResponse(coupon));
    }
}
