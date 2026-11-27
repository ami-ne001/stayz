package com.stayz.repository;

import com.stayz.entity.Amenity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface AmenityRepository extends JpaRepository<Amenity, Long> {

    Optional<Amenity> findByNameIgnoreCase(String name);

    @Query("SELECT a, COUNT(acc) FROM Amenity a LEFT JOIN a.accommodations acc GROUP BY a.id, a.name, a.icon ORDER BY a.name ASC")
    List<Object[]> findAllWithUsageCount();
}