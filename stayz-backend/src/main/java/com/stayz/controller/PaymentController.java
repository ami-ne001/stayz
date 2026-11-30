package com.stayz.controller;

import com.stayz.dto.request.ConfirmBookingPaymentRequest;
import com.stayz.dto.request.CreatePaymentIntentRequest;
import com.stayz.dto.response.InvoiceResponse;
import com.stayz.dto.response.PaymentIntentResponse;
import com.stayz.dto.response.PaymentResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-intent")
    public ResponseEntity<PaymentIntentResponse> createPaymentIntent(
            @Valid @RequestBody CreatePaymentIntentRequest request,
            @AuthenticationPrincipal SecurityUser principal
    ) {
        return ResponseEntity.ok(paymentService.createPaymentIntent(request, principal.getUser()));
    }

    @PostMapping("/confirm")
    public ResponseEntity<PaymentResponse> confirmBookingPayment(
            @Valid @RequestBody ConfirmBookingPaymentRequest request,
            @AuthenticationPrincipal SecurityUser principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.confirmBookingPayment(request, principal.getUser()));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentResponse> getPaymentByBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal SecurityUser principal
    ) {
        return ResponseEntity.ok(paymentService.getPaymentByBookingId(bookingId, principal.getUser()));
    }

    @GetMapping("/booking/{bookingId}/invoice")
    public ResponseEntity<InvoiceResponse> getInvoiceByBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal SecurityUser principal
    ) {
        return ResponseEntity.ok(paymentService.getInvoiceByBookingId(bookingId, principal.getUser()));
    }
}

