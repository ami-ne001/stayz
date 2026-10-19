package com.stayz.controller;

import com.stayz.dto.response.GuestPublicProfileResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/guests")
@RequiredArgsConstructor
@CrossOrigin
public class GuestController {

    private final ReviewService reviewService;

    @GetMapping("/{id}/profile")
    public ResponseEntity<GuestPublicProfileResponse> getGuestProfile(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(reviewService.getGuestPublicProfile(id, principal != null ? principal.getUser() : null));
    }
}
