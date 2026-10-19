package com.stayz.controller;

import com.stayz.dto.request.WishlistCreateRequest;
import com.stayz.dto.request.WishlistUpdateRequest;
import com.stayz.dto.response.*;
import com.stayz.security.SecurityUser;
import com.stayz.service.WishlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/wishlists")
@RequiredArgsConstructor
@CrossOrigin
public class WishlistController {

    private final WishlistService wishlistService;

    @GetMapping
    public ResponseEntity<List<WishlistSummaryResponse>> getMyWishlists(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.getMyWishlists(principal.getUser()));
    }

    @PostMapping
    public ResponseEntity<WishlistSummaryResponse> createWishlist(
            @Valid @RequestBody WishlistCreateRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(wishlistService.createWishlist(request, principal.getUser()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<WishlistDetailResponse> getWishlistDetail(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.getWishlistDetail(id, principal.getUser()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<WishlistSummaryResponse> updateWishlist(
            @PathVariable Long id,
            @Valid @RequestBody WishlistUpdateRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.updateWishlist(id, request, principal.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWishlist(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        wishlistService.deleteWishlist(id, principal.getUser());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/accommodations/{accommodationId}")
    public ResponseEntity<Void> addAccommodation(
            @PathVariable Long id,
            @PathVariable Long accommodationId,
            @AuthenticationPrincipal SecurityUser principal) {
        wishlistService.addAccommodation(id, accommodationId, principal.getUser());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}/accommodations/{accommodationId}")
    public ResponseEntity<Void> removeAccommodation(
            @PathVariable Long id,
            @PathVariable Long accommodationId,
            @AuthenticationPrincipal SecurityUser principal) {
        wishlistService.removeAccommodation(id, accommodationId, principal.getUser());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/accommodations/{accommodationId}/toggle")
    public ResponseEntity<WishlistToggleItemResponse> toggleAccommodation(
            @PathVariable Long id,
            @PathVariable Long accommodationId,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.toggleAccommodation(id, accommodationId, principal.getUser()));
    }

    @GetMapping("/accommodation/{accommodationId}/status")
    public ResponseEntity<WishlistAccommodationStatusResponse> getAccommodationStatus(
            @PathVariable Long accommodationId,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.getAccommodationStatus(accommodationId, principal.getUser()));
    }

    @GetMapping("/saved-ids")
    public ResponseEntity<List<Long>> getAllSavedAccommodationIds(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(wishlistService.getAllSavedAccommodationIds(principal.getUser()));
    }
}
