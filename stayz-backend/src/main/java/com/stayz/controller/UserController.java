package com.stayz.controller;

import com.stayz.dto.request.BecomeHostRequest;
import com.stayz.dto.request.UpdateProfileRequest;
import com.stayz.dto.response.AuthResponse;
import com.stayz.dto.response.HostApplicationResponse;
import com.stayz.dto.response.PublicProfileResponse;
import com.stayz.dto.response.UserResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.AuthService;
import com.stayz.service.HostApplicationService;
import com.stayz.service.UserService;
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
    private final UserService userService;
    private final HostApplicationService hostApplicationService;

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
    public ResponseEntity<HostApplicationResponse> becomeHost(
            @AuthenticationPrincipal SecurityUser currentUser,
            @Valid @RequestBody BecomeHostRequest request
    ) {
        return ResponseEntity.ok(hostApplicationService.submitApplication(currentUser.getUser().getId(), request));
    }

    @GetMapping("/host-application/status")
    public ResponseEntity<HostApplicationResponse> getHostApplicationStatus(
            @AuthenticationPrincipal SecurityUser currentUser
    ) {
        return ResponseEntity.ok(hostApplicationService.getMyApplication(currentUser.getUser().getId()));
    }

    @GetMapping("/{id}/public-profile")
    public ResponseEntity<PublicProfileResponse> getPublicProfile(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal
    ) {
        return ResponseEntity.ok(userService.getPublicProfile(id, principal != null ? principal.getUser() : null));
    }
}
