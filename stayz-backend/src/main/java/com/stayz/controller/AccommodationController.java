package com.stayz.controller;

import com.stayz.dto.request.AccommodationRequest;
import com.stayz.dto.response.AccommodationCalendarResponse;
import com.stayz.dto.response.AccommodationResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.AccommodationService;
import com.stayz.service.AvailabilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/accommodations")
@RequiredArgsConstructor
@CrossOrigin
public class AccommodationController {

    private final AccommodationService accommodationService;
    private final AvailabilityService availabilityService;

    // ──────────────── Public READ ────────────────

    @GetMapping
    public ResponseEntity<List<AccommodationResponse>> getPublished() {
        return ResponseEntity.ok(accommodationService.getPublishedAccommodations());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AccommodationResponse> getById(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(accommodationService.getById(id, principal != null ? principal.getUser() : null));
    }

    @GetMapping("/{id}/calendar")
    public ResponseEntity<AccommodationCalendarResponse> getCalendar(@PathVariable Long id) {
        return ResponseEntity.ok(availabilityService.getCalendar(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<AccommodationResponse>> search(
            @RequestParam(required = false) String city,
            @RequestParam(required = false, defaultValue = "1") Integer guests,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkIn,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate checkOut,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean instantBook,
            @RequestParam(required = false) Boolean petsAllowed) {
        return ResponseEntity.ok(accommodationService.search(city, guests, checkIn, checkOut, minPrice, maxPrice, instantBook, petsAllowed));
    }

    // ──────────────── Host endpoints (authenticated) ────────────────

    @GetMapping("/my-listings")
    public ResponseEntity<List<AccommodationResponse>> getMyListings(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(accommodationService.getMyListings(principal.getUser()));
    }

    @PostMapping
    public ResponseEntity<AccommodationResponse> create(
            @Valid @RequestBody AccommodationRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(accommodationService.create(request, principal.getUser()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AccommodationResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody AccommodationRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(accommodationService.update(id, request, principal.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        accommodationService.delete(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }
}