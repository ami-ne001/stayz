package com.stayz.controller;

import com.stayz.dto.request.ReportRequest;
import com.stayz.dto.response.ReportResponse;
import com.stayz.security.SecurityUser;
import com.stayz.service.ReportService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @PostMapping
    public ResponseEntity<ReportResponse> create(
            @Valid @RequestBody ReportRequest request,
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reportService.create(request, principal.getUser()));
    }

    @GetMapping("/my-reports")
    public ResponseEntity<List<ReportResponse>> getMyReports(
            @AuthenticationPrincipal SecurityUser principal) {
        return ResponseEntity.ok(reportService.getMyReports(principal.getUser()));
    }
}
