package com.stayz.service;

import com.stayz.dto.request.WishlistCreateRequest;
import com.stayz.dto.request.WishlistUpdateRequest;
import com.stayz.dto.response.*;
import com.stayz.entity.Accommodation;
import com.stayz.entity.Photo;
import com.stayz.entity.User;
import com.stayz.entity.Wishlist;
import com.stayz.entity.WishlistItem;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.AccommodationRepository;
import com.stayz.repository.WishlistItemRepository;
import com.stayz.repository.WishlistRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final WishlistItemRepository wishlistItemRepository;
    private final AccommodationRepository accommodationRepository;
    private final AccommodationService accommodationService;

    @Transactional
    public List<WishlistSummaryResponse> getMyWishlists(User user) {
        getOrCreateDefaultWishlist(user);

        return wishlistRepository.findByUserIdOrderByCreationDateDesc(user.getId())
                .stream()
                .map(w -> toSummary(w, null))
                .toList();
    }

    @Transactional
    public WishlistSummaryResponse createWishlist(WishlistCreateRequest request, User user) {
        String trimmedName = request.getName().trim();

        if (wishlistRepository.existsByUserIdAndName(user.getId(), trimmedName)) {
            throw new BadRequestException("A wishlist with this name already exists");
        }

        Wishlist wishlist = Wishlist.builder()
                .user(user)
                .name(trimmedName)
                .build();

        return toSummary(wishlistRepository.save(wishlist), null);
    }

    @Transactional
    public WishlistSummaryResponse updateWishlist(Long wishlistId, WishlistUpdateRequest request, User user) {
        Wishlist wishlist = findWishlistOrThrow(wishlistId, user.getId());
        String trimmedName = request.getName().trim();

        if (!wishlist.getName().equalsIgnoreCase(trimmedName)
                && wishlistRepository.existsByUserIdAndName(user.getId(), trimmedName)) {
            throw new BadRequestException("A wishlist with this name already exists");
        }

        wishlist.setName(trimmedName);
        return toSummary(wishlistRepository.save(wishlist), null);
    }

    @Transactional
    public void deleteWishlist(Long wishlistId, User user) {
        Wishlist wishlist = findWishlistOrThrow(wishlistId, user.getId());
        wishlistRepository.delete(wishlist);
    }

    @Transactional(readOnly = true)
    public WishlistDetailResponse getWishlistDetail(Long wishlistId, User user) {
        Wishlist wishlist = wishlistRepository.findByIdAndUserIdWithItems(wishlistId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Wishlist not found: " + wishlistId));

        List<AccommodationResponse> accommodations = wishlist.getItems().stream()
                .sorted(Comparator.comparing(WishlistItem::getCreationDate).reversed())
                .map(item -> accommodationService.getById(item.getAccommodation().getId()))
                .toList();

        return WishlistDetailResponse.builder()
                .id(wishlist.getId())
                .name(wishlist.getName())
                .totalAccommodations(accommodations.size())
                .accommodations(accommodations)
                .creationDate(wishlist.getCreationDate())
                .build();
    }

    @Transactional
    public void addAccommodation(Long wishlistId, Long accommodationId, User user) {
        Wishlist wishlist = findWishlistOrThrow(wishlistId, user.getId());
        Accommodation accommodation = findAccommodationOrThrow(accommodationId);

        if (!wishlistItemRepository.existsByWishlistIdAndAccommodationId(wishlistId, accommodationId)) {
            WishlistItem item = WishlistItem.builder()
                    .wishlist(wishlist)
                    .accommodation(accommodation)
                    .build();
            wishlistItemRepository.save(item);
        }
    }

    @Transactional
    public void removeAccommodation(Long wishlistId, Long accommodationId, User user) {
        findWishlistOrThrow(wishlistId, user.getId());
        wishlistItemRepository.deleteByWishlistIdAndAccommodationId(wishlistId, accommodationId);
    }

    @Transactional
    public WishlistToggleItemResponse toggleAccommodation(Long wishlistId, Long accommodationId, User user) {
        Wishlist wishlist = findWishlistOrThrow(wishlistId, user.getId());
        Optional<WishlistItem> itemOpt = wishlistItemRepository.findByWishlistIdAndAccommodationId(wishlistId, accommodationId);

        if (itemOpt.isPresent()) {
            wishlistItemRepository.delete(itemOpt.get());
            return WishlistToggleItemResponse.builder()
                    .wishlistId(wishlistId)
                    .accommodationId(accommodationId)
                    .isSavedInWishlist(false)
                    .message("Removed from " + wishlist.getName())
                    .build();
        } else {
            Accommodation accommodation = findAccommodationOrThrow(accommodationId);
            WishlistItem item = WishlistItem.builder()
                    .wishlist(wishlist)
                    .accommodation(accommodation)
                    .build();
            wishlistItemRepository.save(item);

            return WishlistToggleItemResponse.builder()
                    .wishlistId(wishlistId)
                    .accommodationId(accommodationId)
                    .isSavedInWishlist(true)
                    .message("Saved to " + wishlist.getName())
                    .build();
        }
    }

    @Transactional
    public WishlistAccommodationStatusResponse getAccommodationStatus(Long accommodationId, User user) {
        getOrCreateDefaultWishlist(user);
        findAccommodationOrThrow(accommodationId);

        List<Wishlist> allWishlists = wishlistRepository.findByUserIdOrderByCreationDateDesc(user.getId());
        List<Long> savedWishlistIds = wishlistItemRepository.findWishlistIdsByUserIdAndAccommodationId(user.getId(), accommodationId);
        Set<Long> savedSet = new HashSet<>(savedWishlistIds);

        List<WishlistSummaryResponse> summaries = allWishlists.stream()
                .map(w -> toSummary(w, savedSet.contains(w.getId())))
                .toList();

        return WishlistAccommodationStatusResponse.builder()
                .accommodationId(accommodationId)
                .isSaved(!savedWishlistIds.isEmpty())
                .savedWishlistIds(savedWishlistIds)
                .wishlists(summaries)
                .build();
    }

    @Transactional(readOnly = true)
    public List<Long> getAllSavedAccommodationIds(User user) {
        return wishlistItemRepository.findAccommodationIdsByUserId(user.getId());
    }

    // ──────────────────────── HELPERS ────────────────────────

    public Wishlist getOrCreateDefaultWishlist(User user) {
        return wishlistRepository.findFirstByUserIdAndName(user.getId(), "My Favorites")
                .orElseGet(() -> wishlistRepository.save(Wishlist.builder()
                        .user(user)
                        .name("My Favorites")
                        .build()));
    }

    private Wishlist findWishlistOrThrow(Long wishlistId, Long userId) {
        return wishlistRepository.findByIdAndUserId(wishlistId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Wishlist not found: " + wishlistId));
    }

    private Accommodation findAccommodationOrThrow(Long accommodationId) {
        return accommodationRepository.findById(accommodationId)
                .orElseThrow(() -> new ResourceNotFoundException("Accommodation not found: " + accommodationId));
    }

    private WishlistSummaryResponse toSummary(Wishlist w, Boolean containsAccommodation) {
        List<WishlistItem> items = w.getItems();
        String coverPhoto = null;

        if (items != null && !items.isEmpty()) {
            // Get latest item's first photo
            WishlistItem latest = items.get(items.size() - 1);
            if (latest.getAccommodation() != null && latest.getAccommodation().getPhotos() != null) {
                coverPhoto = latest.getAccommodation().getPhotos().stream()
                        .sorted(Comparator.comparing(Photo::getDisplayOrder))
                        .map(Photo::getUrl)
                        .findFirst()
                        .orElse(null);
            }
        }

        return WishlistSummaryResponse.builder()
                .id(w.getId())
                .name(w.getName())
                .itemCount(items != null ? items.size() : 0)
                .coverPhotoUrl(coverPhoto)
                .containsAccommodation(containsAccommodation)
                .creationDate(w.getCreationDate())
                .build();
    }
}
