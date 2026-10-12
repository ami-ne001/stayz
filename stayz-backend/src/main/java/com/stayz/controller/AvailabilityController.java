package com.stayz.controller;

import com.stayz.dto.request.AvailabilityRequest;
import com.stayz.dto.response.AvailabilityResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.AvailabilityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accommodations/{accId}/availabilities")
@RequiredArgsConstructor
@CrossOrigin
public class AvailabilityController {

    private final AvailabilityService availabilityService;

    @PostMapping
    public ResponseEntity<AvailabilityResponse> create(
            @PathVariable Long accId,
            @Valid @RequestBody AvailabilityRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(availabilityService.create(accId, request, principal.getUser()));
    }

    @GetMapping
    public ResponseEntity<List<AvailabilityResponse>> getByAccommodation(@PathVariable Long accId) {
        return ResponseEntity.ok(availabilityService.getByAccommodation(accId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AvailabilityResponse> update(
            @PathVariable Long accId,
            @PathVariable Long id,
            @Valid @RequestBody AvailabilityRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(availabilityService.update(accId, id, request, principal.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long accId,
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        availabilityService.delete(accId, id, principal.getUser());
        return ResponseEntity.noContent().build();
    }
}
