package com.stayz.controller;

import com.stayz.dto.request.AdminStatusRequest;
import com.stayz.dto.request.ArchiveReasonRequest;
import com.stayz.dto.request.RejectHostApplicationRequest;
import com.stayz.dto.response.AdminStatsResponse;
import com.stayz.dto.response.HostApplicationResponse;
import com.stayz.dto.response.ReportResponse;
import com.stayz.dto.response.UserResponse;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.HostApplicationStatus;
import com.stayz.enums.ReportStatus;
import com.stayz.enums.Role;
import com.stayz.security.SecurityUser;
import com.stayz.service.AdminService;
import com.stayz.service.HostApplicationService;
import com.stayz.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;
    private final ReportService reportService;
    private final HostApplicationService hostApplicationService;

    // ══════════════════════════════════════════════════════════════
    //  STATS
    // ══════════════════════════════════════════════════════════════

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> getStats() {
        return ResponseEntity.ok(adminService.getStats());
    }

    // ══════════════════════════════════════════════════════════════
    //  USER MANAGEMENT
    // ══════════════════════════════════════════════════════════════

    @GetMapping("/users")
    public ResponseEntity<Page<UserResponse>> getUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) AccountStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, Math.min(size, 100));
        return ResponseEntity.ok(adminService.getUsers(search, role, status, pageable));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<UserResponse> getUserById(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.getUserById(id));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<UserResponse> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdminStatusRequest request) {
        return ResponseEntity.ok(adminService.updateUserStatus(id, request.getStatus()));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(@PathVariable Long id) {
        adminService.deleteUser(id);
        return ResponseEntity.noContent().build();
    }

    // ══════════════════════════════════════════════════════════════
    //  REPORT MODERATION
    // ══════════════════════════════════════════════════════════════

    @GetMapping("/reports")
    public ResponseEntity<List<ReportResponse>> getReports(
            @RequestParam(required = false) ReportStatus status) {
        if (status != null) {
            return ResponseEntity.ok(reportService.getByStatus(status));
        }
        return ResponseEntity.ok(reportService.getAll());
    }

    @PutMapping("/reports/{id}/resolve")
    public ResponseEntity<ReportResponse> resolveReport(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.resolve(id));
    }

    @PutMapping("/reports/{id}/dismiss")
    public ResponseEntity<ReportResponse> dismissReport(@PathVariable Long id) {
        return ResponseEntity.ok(reportService.dismiss(id));
    }

    // ══════════════════════════════════════════════════════════════
    //  ACCOMMODATION MODERATION
    // ══════════════════════════════════════════════════════════════

    @PutMapping("/accommodations/{id}/suspend")
    public ResponseEntity<Void> suspendAccommodation(
            @PathVariable Long id,
            @RequestBody(required = false) ArchiveReasonRequest request) {
        String reason = request != null ? request.getReason() : null;
        adminService.suspendAccommodation(id, reason);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/accommodations/{id}/restore")
    public ResponseEntity<Void> restoreAccommodation(@PathVariable Long id) {
        adminService.restoreAccommodation(id);
        return ResponseEntity.noContent().build();
    }

    // ══════════════════════════════════════════════════════════════
    //  REVIEW MODERATION
    // ══════════════════════════════════════════════════════════════

    @DeleteMapping("/reviews/{id}")
    public ResponseEntity<Void> deleteReview(@PathVariable Long id) {
        adminService.deleteReview(id);
        return ResponseEntity.noContent().build();
    }

    // ══════════════════════════════════════════════════════════════
    //  HOST APPLICATIONS MODERATION
    // ══════════════════════════════════════════════════════════════

    @GetMapping("/host-applications")
    public ResponseEntity<List<HostApplicationResponse>> getHostApplications(
            @RequestParam(required = false) HostApplicationStatus status) {
        return ResponseEntity.ok(hostApplicationService.getAllApplications(status));
    }

    @PutMapping("/host-applications/{id}/approve")
    public ResponseEntity<HostApplicationResponse> approveHostApplication(
            @PathVariable Long id,
            @AuthenticationPrincipal SecurityUser adminUser) {
        return ResponseEntity.ok(hostApplicationService.approveApplication(id, adminUser.getUser()));
    }

    @PutMapping("/host-applications/{id}/reject")
    public ResponseEntity<HostApplicationResponse> rejectHostApplication(
            @PathVariable Long id,
            @RequestBody(required = false) RejectHostApplicationRequest request,
            @AuthenticationPrincipal SecurityUser adminUser) {
        String reason = request != null ? request.getReason() : null;
        return ResponseEntity.ok(hostApplicationService.rejectApplication(id, reason, adminUser.getUser()));
    }
}

