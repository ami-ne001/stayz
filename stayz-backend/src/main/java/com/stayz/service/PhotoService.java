package com.stayz.service;

import com.stayz.dto.request.PhotoRequest;
import com.stayz.dto.response.PhotoResponse;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Photo;
import com.stayz.entity.User;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.PhotoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PhotoService {

    private final PhotoRepository photoRepository;
    private final AccommodationService accommodationService;

    @Transactional
    public PhotoResponse create(Long accommodationId, PhotoRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        Photo photo = Photo.builder()
                .accommodation(accommodation)
                .url(request.getUrl().trim())
                .displayOrder(request.getDisplayOrder())
                .build();

        return toResponse(photoRepository.save(photo));
    }

    @Transactional(readOnly = true)
    public List<PhotoResponse> getByAccommodation(Long accommodationId) {
        accommodationService.findOrThrow(accommodationId);
        return photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public PhotoResponse update(Long accommodationId, Long photoId, PhotoRequest request, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        Photo photo = findPhotoOrThrow(photoId, accommodationId);
        photo.setUrl(request.getUrl().trim());
        photo.setDisplayOrder(request.getDisplayOrder());

        return toResponse(photoRepository.save(photo));
    }

    @Transactional
    public void delete(Long accommodationId, Long photoId, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        long count = photoRepository.countByAccommodationId(accommodationId);
        if (count <= 1) {
            throw new BadRequestException("Cannot delete photo: accommodation must have at least one photo (RG-A03)");
        }

        Photo photo = findPhotoOrThrow(photoId, accommodationId);
        photoRepository.delete(photo);
    }

    private Photo findPhotoOrThrow(Long photoId, Long accommodationId) {
        Photo photo = photoRepository.findById(photoId)
                .orElseThrow(() -> new ResourceNotFoundException("Photo not found: " + photoId));

        if (!photo.getAccommodation().getId().equals(accommodationId)) {
            throw new ResourceNotFoundException("Photo " + photoId + " does not belong to accommodation " + accommodationId);
        }
        return photo;
    }

    private PhotoResponse toResponse(Photo photo) {
        return PhotoResponse.builder()
                .id(photo.getId())
                .accommodationId(photo.getAccommodation().getId())
                .url(photo.getUrl())
                .displayOrder(photo.getDisplayOrder())
                .build();
    }
}
