package com.stayz.controller;

import com.stayz.dto.request.AmenityRequest;
import com.stayz.dto.response.AmenityResponse;
import com.stayz.service.AmenityService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/amenities")
@RequiredArgsConstructor
@CrossOrigin
public class AmenityController {

    private final AmenityService amenityService;

    @PostMapping
    public ResponseEntity<AmenityResponse> create(@Valid @RequestBody AmenityRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(amenityService.create(request));
    }

    @GetMapping
    public ResponseEntity<List<AmenityResponse>> getAll() {
        return ResponseEntity.ok(amenityService.getAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<AmenityResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(amenityService.getById(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<AmenityResponse> update(@PathVariable Long id,
                                                   @Valid @RequestBody AmenityRequest request) {
        return ResponseEntity.ok(amenityService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        amenityService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
