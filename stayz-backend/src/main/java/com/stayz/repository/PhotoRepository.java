package com.stayz.repository;

import com.stayz.entity.Photo;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PhotoRepository extends JpaRepository<Photo, Long> {

    List<Photo> findByAccommodationIdOrderByDisplayOrderAsc(Long accommodationId);

    long countByAccommodationId(Long accommodationId);
}