package com.stayz.service;

import com.stayz.dto.request.BecomeHostRequest;
import com.stayz.dto.response.HostApplicationResponse;
import com.stayz.entity.HostApplication;
import com.stayz.entity.User;
import com.stayz.enums.HostApplicationStatus;
import com.stayz.enums.NotificationType;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.HostApplicationRepository;
import com.stayz.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HostApplicationServiceTest {

    @Mock private HostApplicationRepository hostApplicationRepository;
    @Mock private UserRepository userRepository;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private HostApplicationService hostApplicationService;

    private User guest;
    private User admin;

    @BeforeEach
    void setUp() {
        guest = User.builder()
                .id(10L)
                .firstName("Yassine")
                .lastName("Traveler")
                .email("yassine@stayz.com")
                .role(Role.GUEST)
                .build();

        admin = User.builder()
                .id(1L)
                .firstName("System")
                .lastName("Admin")
                .role(Role.ADMIN)
                .build();
    }

    @Test
    void submitApplication_validRequest_savesPendingAndNotifiesApplicant() {
        BecomeHostRequest req = new BecomeHostRequest();
        req.setIdentityDocumentUrl("http://localhost:8888/uploads/photos/id.pdf");
        req.setDocumentType("PASSPORT");
        req.setAcceptTerms(true);

        when(userRepository.findById(10L)).thenReturn(Optional.of(guest));
        when(hostApplicationRepository.findTopByUserIdOrderByCreationDateDesc(10L)).thenReturn(Optional.empty());
        when(hostApplicationRepository.save(any(HostApplication.class))).thenAnswer(inv -> {
            HostApplication app = inv.getArgument(0);
            app.setId(5L);
            return app;
        });

        HostApplicationResponse response = hostApplicationService.submitApplication(10L, req);

        assertEquals(HostApplicationStatus.PENDING, response.getStatus());
        assertEquals("PASSPORT", response.getDocumentType());
        assertTrue(Boolean.TRUE.equals(guest.getTermsAccepted()));
        verify(notificationService).createNotification(
                eq(guest), eq(NotificationType.HOST_APPLICATION_SUBMITTED), any(), eq("/settings"));
    }

    @Test
    void submitApplication_missingTermsOrDocument_throwsBadRequest() {
        BecomeHostRequest noTerms = new BecomeHostRequest();
        noTerms.setIdentityDocumentUrl("http://localhost:8888/uploads/photos/id.jpg");
        noTerms.setAcceptTerms(false);

        when(userRepository.findById(10L)).thenReturn(Optional.of(guest));
        assertThrows(BadRequestException.class, () -> hostApplicationService.submitApplication(10L, noTerms));

        BecomeHostRequest noDoc = new BecomeHostRequest();
        noDoc.setIdentityDocumentUrl("   ");
        noDoc.setAcceptTerms(true);
        assertThrows(BadRequestException.class, () -> hostApplicationService.submitApplication(10L, noDoc));
    }

    @Test
    void approveApplication_upgradesRoleToHostAndNotifiesUser() {
        HostApplication pendingApp = HostApplication.builder()
                .id(5L)
                .user(guest)
                .identityDocumentUrl("http://localhost:8888/uploads/photos/id.pdf")
                .documentType("NATIONAL_ID")
                .status(HostApplicationStatus.PENDING)
                .build();

        when(hostApplicationRepository.findById(5L)).thenReturn(Optional.of(pendingApp));
        when(hostApplicationRepository.save(any(HostApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        HostApplicationResponse response = hostApplicationService.approveApplication(5L, admin);

        assertEquals(HostApplicationStatus.APPROVED, response.getStatus());
        assertEquals(Role.HOST, guest.getRole());
        verify(userRepository).save(guest);
        verify(notificationService).createNotification(
                eq(guest), eq(NotificationType.HOST_APPLICATION_APPROVED), any(), eq("/host/dashboard"));
    }

    @Test
    void rejectApplication_keepsGuestRoleSavesReasonAndNotifiesUser() {
        HostApplication pendingApp = HostApplication.builder()
                .id(5L)
                .user(guest)
                .identityDocumentUrl("http://localhost:8888/uploads/photos/blurry.jpg")
                .status(HostApplicationStatus.PENDING)
                .build();

        when(hostApplicationRepository.findById(5L)).thenReturn(Optional.of(pendingApp));
        when(hostApplicationRepository.save(any(HostApplication.class))).thenAnswer(inv -> inv.getArgument(0));

        HostApplicationResponse response = hostApplicationService.rejectApplication(5L, "Document is blurry", admin);

        assertEquals(HostApplicationStatus.REJECTED, response.getStatus());
        assertEquals("Document is blurry", response.getRejectionReason());
        assertEquals(Role.GUEST, guest.getRole());
        verify(notificationService).createNotification(
                eq(guest), eq(NotificationType.HOST_APPLICATION_REJECTED), contains("Document is blurry"), eq("/settings"));
    }
}
