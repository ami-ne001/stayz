package com.stayz.controller;

import com.stayz.dto.request.BookingRequest;
import com.stayz.dto.response.BookingResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.BookingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
@CrossOrigin
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public ResponseEntity<BookingResponse> create(
            @Valid @RequestBody BookingRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.create(request, principal.getUser()));
    }

    @GetMapping("/my-bookings")
    public ResponseEntity<List<BookingResponse>> getMyBookings(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.getMyBookings(principal.getUser()));
    }

    @GetMapping("/host")
    public ResponseEntity<List<BookingResponse>> getHostBookings(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.getHostBookings(principal.getUser()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BookingResponse> getById(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.getById(id, principal.getUser()));
    }

    @PutMapping("/{id}/confirm")
    public ResponseEntity<BookingResponse> confirm(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.confirm(id, principal.getUser()));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<BookingResponse> reject(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.reject(id, principal.getUser()));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<BookingResponse> cancel(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(bookingService.cancel(id, principal.getUser()));
    }
}
