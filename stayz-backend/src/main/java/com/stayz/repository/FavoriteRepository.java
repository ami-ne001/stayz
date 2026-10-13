package com.stayz.repository;

import com.stayz.entity.Favorite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    List<Favorite> findByUserIdOrderByCreationDateDesc(Long userId);

    Optional<Favorite> findByUserIdAndAccommodationId(Long userId, Long accommodationId);

    boolean existsByUserIdAndAccommodationId(Long userId, Long accommodationId);

    void deleteByUserIdAndAccommodationId(Long userId, Long accommodationId);
}