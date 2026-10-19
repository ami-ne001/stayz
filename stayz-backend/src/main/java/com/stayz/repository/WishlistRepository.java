package com.stayz.repository;

import com.stayz.entity.Wishlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface WishlistRepository extends JpaRepository<Wishlist, Long> {

    List<Wishlist> findByUserIdOrderByCreationDateDesc(Long userId);

    Optional<Wishlist> findByIdAndUserId(Long id, Long userId);

    Optional<Wishlist> findFirstByUserIdAndName(Long userId, String name);

    boolean existsByUserIdAndName(Long userId, String name);

    @Query("""
            SELECT w FROM Wishlist w
            LEFT JOIN FETCH w.items i
            LEFT JOIN FETCH i.accommodation a
            WHERE w.id = :id AND w.user.id = :userId
            """)
    Optional<Wishlist> findByIdAndUserIdWithItems(
            @Param("id") Long id,
            @Param("userId") Long userId
    );
}
