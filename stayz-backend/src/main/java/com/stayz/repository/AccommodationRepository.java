package com.stayz.repository;

import com.stayz.entity.Accommodation;
import com.stayz.enums.PublicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AccommodationRepository extends JpaRepository<Accommodation, Long> {

    List<Accommodation> findByPublicationStatus(PublicationStatus status);
}