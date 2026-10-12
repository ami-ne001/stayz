package com.stayz.controller;

import com.stayz.dto.request.UpdateProfileRequest;
import com.stayz.dto.response.AuthResponse;
import com.stayz.dto.response.UserResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final AuthService authService;

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getOwnProfile(
            @AuthenticationPrincipal SecurityUser currentUser
    ) {
        return ResponseEntity.ok(authService.getCurrentUserProfile(currentUser.getUser().getId()));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> updateOwnProfile(
            @AuthenticationPrincipal SecurityUser currentUser,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(authService.updateProfile(currentUser.getUser().getId(), request));
    }

    @PostMapping("/become-host")
    public ResponseEntity<AuthResponse> becomeHost(
            @AuthenticationPrincipal SecurityUser currentUser
    ) {
        return ResponseEntity.ok(authService.becomeHost(currentUser.getUser().getId()));
    }
}