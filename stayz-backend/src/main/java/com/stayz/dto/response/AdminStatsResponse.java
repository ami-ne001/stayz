package com.stayz.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminStatsResponse {

    // ── Users ──
    private long totalUsers;
    private long activeUsers;
    private long suspendedUsers;
    private long pendingVerificationUsers;
    private long totalGuests;
    private long totalHosts;

    // ── Accommodations ──
    private long totalAccommodations;
    private long publishedAccommodations;
    private long draftAccommodations;
    private long suspendedAccommodations;

    // ── Bookings ──
    private long totalBookings;
    private long pendingBookings;
    private long confirmedBookings;
    private long cancelledBookings;
    private long rejectedBookings;
    private BigDecimal totalRevenue;

    // ── Reviews ──
    private long totalReviews;

    // ── Reports ──
    private long totalReports;
    private long openReports;
    private long resolvedReports;
    private long dismissedReports;

    // ── Host Applications ──
    private long pendingHostApplications;
}
