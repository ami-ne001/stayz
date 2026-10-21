package com.stayz.controller;

import com.stayz.dto.request.PhotoRequest;
import com.stayz.dto.response.PhotoResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.PhotoService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/accommodations/{accId}/photos")
@RequiredArgsConstructor
@CrossOrigin
public class PhotoController {

    private final PhotoService photoService;

    @PostMapping
    public ResponseEntity<PhotoResponse> create(
            @PathVariable Long accId,
            @Valid @RequestBody PhotoRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(photoService.create(accId, request, principal.getUser()));
    }

    @GetMapping
    public ResponseEntity<List<PhotoResponse>> getByAccommodation(@PathVariable Long accId) {
        return ResponseEntity.ok(photoService.getByAccommodation(accId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PhotoResponse> update(
            @PathVariable Long accId,
            @PathVariable Long id,
            @Valid @RequestBody PhotoRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(photoService.update(accId, id, request, principal.getUser()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(
            @PathVariable Long accId,
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser principal) {
        photoService.delete(accId, id, principal.getUser());
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/reorder")
    public ResponseEntity<List<PhotoResponse>> reorder(
            @PathVariable Long accId,
            @RequestBody List<Long> photoIds,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(photoService.reorder(accId, photoIds, principal.getUser()));
    }

    @PutMapping("/sync")
    public ResponseEntity<List<PhotoResponse>> sync(
            @PathVariable Long accId,
            @RequestBody List<String> urls,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(photoService.syncPhotos(accId, urls, principal.getUser()));
    }

    @PostMapping("/upload")
    public ResponseEntity<List<PhotoResponse>> upload(
            @PathVariable Long accId,
            @RequestParam("files") List<org.springframework.web.multipart.MultipartFile> files,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(photoService.uploadPhotos(accId, files, principal.getUser()));
    }
}
