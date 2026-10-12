package com.stayz.service;

import com.stayz.dto.request.AmenityRequest;
import com.stayz.dto.response.AmenityResponse;
import com.stayz.entity.Amenity;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AmenityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AmenityService {

    private final AmenityRepository amenityRepository;

    @Transactional
    public AmenityResponse create(AmenityRequest request) {
        // Check uniqueness
        amenityRepository.findByNameIgnoreCase(request.getName().trim())
                .ifPresent(existing -> {
                    throw new BadRequestException("Amenity already exists: " + existing.getName());
                });

        Amenity amenity = Amenity.builder()
                .name(request.getName().trim())
                .build();

        return toResponse(amenityRepository.save(amenity));
    }

    @Transactional(readOnly = true)
    public List<AmenityResponse> getAll() {
        return amenityRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AmenityResponse getById(Long id) {
        return toResponse(findOrThrow(id));
    }

    @Transactional
    public AmenityResponse update(Long id, AmenityRequest request) {
        Amenity amenity = findOrThrow(id);

        // Check uniqueness against other amenities
        amenityRepository.findByNameIgnoreCase(request.getName().trim())
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new BadRequestException("Amenity already exists: " + existing.getName());
                });

        amenity.setName(request.getName().trim());
        return toResponse(amenityRepository.save(amenity));
    }

    @Transactional
    public void delete(Long id) {
        Amenity amenity = findOrThrow(id);

        if (!amenity.getAccommodations().isEmpty()) {
            throw new BadRequestException(
                    "Cannot delete amenity '" + amenity.getName()
                            + "': it is used by " + amenity.getAccommodations().size() + " accommodation(s)");
        }

        amenityRepository.delete(amenity);
    }

    private Amenity findOrThrow(Long id) {
        return amenityRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Amenity not found: " + id));
    }

    private AmenityResponse toResponse(Amenity amenity) {
        return AmenityResponse.builder()
                .id(amenity.getId())
                .name(amenity.getName())
                .build();
    }
}
