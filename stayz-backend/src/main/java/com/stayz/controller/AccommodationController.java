package com.stayz.controller;

import com.stayz.dto.response.AccommodationResponse;
import com.stayz.service.AccommodationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accommodations")
@RequiredArgsConstructor
@CrossOrigin
public class AccommodationController {

    private final AccommodationService accommodationService;

    @GetMapping
    public ResponseEntity<List<AccommodationResponse>> getPublished() {
        return ResponseEntity.ok(accommodationService.getPublishedAccommodations());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AccommodationResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(accommodationService.getById(id));
    }
}