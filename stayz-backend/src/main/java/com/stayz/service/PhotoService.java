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
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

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

    @Transactional
    public List<PhotoResponse> reorder(Long accommodationId, List<Long> photoIds, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        List<Photo> photos = photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId);
        java.util.Map<Long, Photo> photoMap = photos.stream()
                .collect(java.util.stream.Collectors.toMap(Photo::getId, p -> p));

        for (int i = 0; i < photoIds.size(); i++) {
            Long photoId = photoIds.get(i);
            Photo p = photoMap.get(photoId);
            if (p != null) {
                p.setDisplayOrder(i);
            }
        }
        photoRepository.saveAll(photos);

        return photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<PhotoResponse> syncPhotos(Long accommodationId, List<String> urls, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        List<Photo> existing = photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId);
        if (!existing.isEmpty()) {
            photoRepository.deleteAll(existing);
        }

        if (urls != null && !urls.isEmpty()) {
            List<Photo> toSave = new java.util.ArrayList<>();
            for (int i = 0; i < urls.size(); i++) {
                String url = urls.get(i);
                if (url != null && !url.trim().isEmpty()) {
                    toSave.add(Photo.builder()
                            .accommodation(accommodation)
                            .url(url.trim())
                            .displayOrder(i)
                            .build());
                }
            }
            photoRepository.saveAll(toSave);
        }

        return photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId)
                .stream()
                .map(this::toResponse)
                .toList();
    }


    private static final String UPLOAD_DIR = "uploads/photos";

    @Transactional
    public List<PhotoResponse> uploadPhotos(Long accommodationId, List<MultipartFile> files, User host) {
        Accommodation accommodation = accommodationService.findOrThrow(accommodationId);
        accommodationService.checkOwnership(accommodation, host);

        if (files == null || files.isEmpty()) {
            throw new BadRequestException("No files were provided for upload");
        }

        try {
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            int currentMaxOrder = photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId)
                    .stream()
                    .mapToInt(Photo::getDisplayOrder)
                    .max()
                    .orElse(-1);

            List<Photo> toSave = new java.util.ArrayList<>();
            for (MultipartFile file : files) {
                if (file == null || file.isEmpty()) continue;

                String originalName = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg");
                String ext = "";
                int dotIndex = originalName.lastIndexOf(".");
                if (dotIndex > 0) {
                    ext = originalName.substring(dotIndex);
                }
                String filename = UUID.randomUUID().toString() + ext;
                Path targetLocation = uploadPath.resolve(filename);
                Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

                String fileUrl = "http://localhost:8888/uploads/photos/" + filename;
                currentMaxOrder++;
                toSave.add(Photo.builder()
                        .accommodation(accommodation)
                        .url(fileUrl)
                        .displayOrder(currentMaxOrder)
                        .build());
            }

            if (toSave.isEmpty()) {
                throw new BadRequestException("No valid image files could be processed");
            }

            photoRepository.saveAll(toSave);

            return photoRepository.findByAccommodationIdOrderByDisplayOrderAsc(accommodationId)
                    .stream()
                    .map(this::toResponse)
                    .toList();
        } catch (IOException ex) {
            throw new BadRequestException("Could not store image files: " + ex.getMessage());
        }
    }

    public String saveFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is empty");
        }
        try {
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }
            String originalName = StringUtils.cleanPath(file.getOriginalFilename() != null ? file.getOriginalFilename() : "photo.jpg");
            String ext = "";
            int dotIndex = originalName.lastIndexOf(".");
            if (dotIndex > 0) {
                ext = originalName.substring(dotIndex);
            }
            String filename = UUID.randomUUID().toString() + ext;
            Path targetLocation = uploadPath.resolve(filename);
            Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);
            return "http://localhost:8888/uploads/photos/" + filename;
        } catch (IOException ex) {
            throw new BadRequestException("Could not store image file: " + ex.getMessage());
        }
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
