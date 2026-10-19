package com.stayz.repository;

import com.stayz.entity.WishlistItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WishlistItemRepository extends JpaRepository<WishlistItem, Long> {

    Optional<WishlistItem> findByWishlistIdAndAccommodationId(Long wishlistId, Long accommodationId);

    boolean existsByWishlistIdAndAccommodationId(Long wishlistId, Long accommodationId);

    void deleteByWishlistIdAndAccommodationId(Long wishlistId, Long accommodationId);

    List<WishlistItem> findByWishlistIdOrderByCreationDateDesc(Long wishlistId);

    /**
     * Returns all distinct accommodation IDs saved in any wishlist of this user.
     */
    @Query("""
            SELECT DISTINCT i.accommodation.id FROM WishlistItem i
            WHERE i.wishlist.user.id = :userId
            """)
    List<Long> findAccommodationIdsByUserId(@Param("userId") Long userId);

    /**
     * Returns all wishlist IDs belonging to this user that contain the specified accommodation.
     */
    @Query("""
            SELECT i.wishlist.id FROM WishlistItem i
            WHERE i.wishlist.user.id = :userId
              AND i.accommodation.id = :accommodationId
            """)
    List<Long> findWishlistIdsByUserIdAndAccommodationId(
            @Param("userId") Long userId,
            @Param("accommodationId") Long accommodationId
    );
}
