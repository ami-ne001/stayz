package com.stayz.entity;

import com.stayz.enums.AvailabilityWindow;
import com.stayz.enums.CancellationPolicy;
import com.stayz.enums.PropertyType;
import com.stayz.enums.PublicationStatus;
import com.stayz.enums.SpaceType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "accommodations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Accommodation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private PropertyType propertyType;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    @Builder.Default
    private SpaceType spaceType = SpaceType.ENTIRE_PLACE;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String city;

    private String postalCode;

    @Column(nullable = false)
    private String country;

    @Column(precision = 9, scale = 6)
    private BigDecimal latitude;

    @Column(precision = 9, scale = 6)
    private BigDecimal longitude;

    @Column(nullable = false)
    private Integer maxCapacity;

    @Builder.Default
    private Integer bedrooms = 1;

    @Builder.Default
    private Integer beds = 1;

    @Column(precision = 3, scale = 1)
    @Builder.Default
    private BigDecimal bathrooms = BigDecimal.ONE;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal pricePerNight;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private AvailabilityWindow availabilityWindow;

    @Column(nullable = false)
    @Builder.Default
    private Integer advanceNoticeDays = 0;

    @Column(nullable = false)
    @Builder.Default
    private Boolean instantBook = false;

    @Column(nullable = false)
    @Builder.Default
    private Boolean petsAllowed = false;

    @Builder.Default
    private Boolean smokingAllowed = false;

    @Builder.Default
    private Boolean eventsAllowed = false;

    @Column(length = 10)
    @Builder.Default
    private String checkInTime = "15:00";

    @Column(length = 10)
    @Builder.Default
    private String checkOutTime = "11:00";

    @Column(columnDefinition = "TEXT")
    private String additionalRules;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    @Builder.Default
    private CancellationPolicy cancellationPolicy = CancellationPolicy.FLEXIBLE;

    @Builder.Default
    private Boolean nonRefundableOptionEnabled = false;

    @Column(nullable = false)
    @Builder.Default
    private Integer minNights = 1;

    @Column(nullable = false)
    private Integer maxNights;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private PublicationStatus publicationStatus = PublicationStatus.DRAFT;

    @Column(nullable = false, updatable = false)
    private LocalDateTime creationDate;

    @OneToMany(mappedBy = "accommodation", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<Photo> photos = new HashSet<>();

    @ManyToMany
    @JoinTable(
            name = "accommodation_amenity",
            joinColumns = @JoinColumn(name = "accommodation_id"),
            inverseJoinColumns = @JoinColumn(name = "amenity_id")
    )
    @Builder.Default
    private Set<Amenity> amenities = new HashSet<>();

    @OneToMany(mappedBy = "accommodation", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<Availability> availabilities = new HashSet<>();

    @OneToMany(mappedBy = "accommodation")
    @Builder.Default
    private Set<Booking> bookings = new HashSet<>();

    @PrePersist
    protected void onCreate() {
        this.creationDate = LocalDateTime.now();
    }
}