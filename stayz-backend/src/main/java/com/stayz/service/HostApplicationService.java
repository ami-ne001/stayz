package com.stayz.service;

import com.stayz.dto.request.BecomeHostRequest;
import com.stayz.dto.response.HostApplicationResponse;
import com.stayz.entity.HostApplication;
import com.stayz.entity.User;
import com.stayz.enums.HostApplicationStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.HostApplicationRepository;
import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class HostApplicationService {

    private final HostApplicationRepository hostApplicationRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    @Transactional
    public HostApplicationResponse submitApplication(Long userId, BecomeHostRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));

        if (user.getRole() == Role.ADMIN) {
            throw new BadRequestException("Administrator cannot apply to become a host.");
        }
        if (user.getRole() == Role.HOST) {
            throw new BadRequestException("You are already a registered host.");
        }

        if (request == null || !Boolean.TRUE.equals(request.getAcceptTerms())) {
            throw new BadRequestException("You must accept the Host Terms and Conditions.");
        }
        if (request.getIdentityDocumentUrl() == null || request.getIdentityDocumentUrl().trim().isBlank()) {
            throw new BadRequestException("An identity verification document is required.");
        }

        // Check if there is already a PENDING application
        Optional<HostApplication> pendingOpt = hostApplicationRepository.findTopByUserIdOrderByCreationDateDesc(userId);
        if (pendingOpt.isPresent() && pendingOpt.get().getStatus() == HostApplicationStatus.PENDING) {
            // Update the existing pending application with the newly submitted document
            HostApplication existing = pendingOpt.get();
            existing.setIdentityDocumentUrl(request.getIdentityDocumentUrl().trim());
            existing.setDocumentType(request.getDocumentType() != null ? request.getDocumentType().trim() : "NATIONAL_ID");
            existing.setAcceptTerms(true);
            existing = hostApplicationRepository.save(existing);

            user.setIdentityDocumentUrl(existing.getIdentityDocumentUrl());
            user.setIdDocumentType(existing.getDocumentType());
            user.setTermsAccepted(true);
            user.setTermsAcceptedAt(LocalDateTime.now());
            userRepository.save(user);

            // Send notification to user confirming submission
            notificationService.createNotification(
                    user,
                    NotificationType.HOST_APPLICATION_SUBMITTED,
                    "Your application to become a host has been updated and is currently under review by administration.",
                    "/settings"
            );

            return toResponse(existing);
        }

        user.setIdentityDocumentUrl(request.getIdentityDocumentUrl().trim());
        user.setIdDocumentType(request.getDocumentType() != null ? request.getDocumentType().trim() : "NATIONAL_ID");
        user.setTermsAccepted(true);
        user.setTermsAcceptedAt(LocalDateTime.now());
        userRepository.save(user);

        HostApplication application = HostApplication.builder()
                .user(user)
                .identityDocumentUrl(request.getIdentityDocumentUrl().trim())
                .documentType(request.getDocumentType() != null ? request.getDocumentType().trim() : "NATIONAL_ID")
                .acceptTerms(true)
                .status(HostApplicationStatus.PENDING)
                .build();

        application = hostApplicationRepository.save(application);

        // Send notification to user confirming submission
        notificationService.createNotification(
                user,
                NotificationType.HOST_APPLICATION_SUBMITTED,
                "Your application to become a host has been submitted successfully and is currently under review by administration.",
                "/settings"
        );

        return toResponse(application);
    }

    @Transactional(readOnly = true)
    public HostApplicationResponse getMyApplication(Long userId) {
        return hostApplicationRepository.findTopByUserIdOrderByCreationDateDesc(userId)
                .map(this::toResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<HostApplicationResponse> getAllApplications(HostApplicationStatus status) {
        List<HostApplication> list = (status != null)
                ? hostApplicationRepository.findByStatusOrderByCreationDateDesc(status)
                : hostApplicationRepository.findAllByOrderByCreationDateDesc();

        return list.stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Transactional
    public HostApplicationResponse approveApplication(Long applicationId, User adminUser) {
        HostApplication app = hostApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Host application not found: " + applicationId));

        if (app.getStatus() == HostApplicationStatus.APPROVED) {
            throw new BadRequestException("Application has already been approved.");
        }

        app.setStatus(HostApplicationStatus.APPROVED);
        app.setReviewedAt(LocalDateTime.now());
        app.setReviewedBy(adminUser);
        app = hostApplicationRepository.save(app);

        // Upgrade user to HOST
        User applicant = app.getUser();
        applicant.setRole(Role.HOST);
        userRepository.save(applicant);

        // Notify user
        notificationService.createNotification(
                applicant,
                NotificationType.HOST_APPLICATION_APPROVED,
                "Congratulations! Your host application has been approved by Stayz administration. You can now access the host dashboard and publish listings.",
                "/host/dashboard"
        );

        return toResponse(app);
    }

    @Transactional
    public HostApplicationResponse rejectApplication(Long applicationId, String reason, User adminUser) {
        HostApplication app = hostApplicationRepository.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Host application not found: " + applicationId));

        if (app.getStatus() == HostApplicationStatus.APPROVED) {
            throw new BadRequestException("Cannot reject an application that has already been approved.");
        }

        String effectiveReason = (reason != null && !reason.trim().isBlank())
                ? reason.trim()
                : "Identity document could not be validated or does not meet compliance standards.";

        app.setStatus(HostApplicationStatus.REJECTED);
        app.setRejectionReason(effectiveReason);
        app.setReviewedAt(LocalDateTime.now());
        app.setReviewedBy(adminUser);
        app = hostApplicationRepository.save(app);

        // Notify user with the cause
        notificationService.createNotification(
                app.getUser(),
                NotificationType.HOST_APPLICATION_REJECTED,
                "Your host application was declined by administration. Cause: " + effectiveReason + ". You may review your details and re-apply in settings.",
                "/settings"
        );

        return toResponse(app);
    }

    private HostApplicationResponse toResponse(HostApplication app) {
        User u = app.getUser();
        return HostApplicationResponse.builder()
                .id(app.getId())
                .userId(u.getId())
                .userFirstName(u.getFirstName())
                .userLastName(u.getLastName())
                .userEmail(u.getEmail())
                .userPhone(u.getPhone())
                .userAvatarUrl(u.getAvatarUrl())
                .userRegistrationDate(u.getRegistrationDate())
                .identityDocumentUrl(app.getIdentityDocumentUrl())
                .documentType(app.getDocumentType())
                .acceptTerms(app.getAcceptTerms())
                .status(app.getStatus())
                .rejectionReason(app.getRejectionReason())
                .creationDate(app.getCreationDate())
                .reviewedAt(app.getReviewedAt())
                .build();
    }
}
