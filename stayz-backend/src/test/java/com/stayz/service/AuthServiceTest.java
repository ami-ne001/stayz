package com.stayz.service;

import com.stayz.dto.request.LoginRequest;
import com.stayz.dto.request.RegisterRequest;
import com.stayz.dto.request.VerifyEmailRequest;
import com.stayz.dto.response.AuthResponse;
import com.stayz.dto.response.RegisterResponse;
import com.stayz.entity.EmailVerificationCode;
import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.repository.EmailVerificationCodeRepository;
import com.stayz.repository.PasswordResetTokenRepository;
import com.stayz.repository.UserRepository;
import com.stayz.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock private UserRepository userRepository;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private EmailVerificationCodeRepository emailVerificationCodeRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtService jwtService;
    @Mock private EmailService emailService;

    @InjectMocks
    private AuthService authService;

    @Test
    void register_weakPassword_throwsBadRequest() {
        RegisterRequest req = new RegisterRequest();
        req.setFirstName("Ali");
        req.setLastName("Ben");
        req.setEmail("ali@stayz.com");
        req.setPassword("weak");

        assertThrows(BadRequestException.class, () -> authService.register(req));
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_existingActiveEmail_throwsBadRequest() {
        RegisterRequest req = new RegisterRequest();
        req.setFirstName("Ali");
        req.setLastName("Ben");
        req.setEmail("ali@stayz.com");
        req.setPassword("Secure123");

        User activeUser = User.builder().id(1L).email("ali@stayz.com").accountStatus(AccountStatus.ACTIVE).build();
        when(userRepository.findByEmail("ali@stayz.com")).thenReturn(Optional.of(activeUser));

        assertThrows(BadRequestException.class, () -> authService.register(req));
    }

    @Test
    void register_newUser_savesPendingUserAndSendsVerificationCode() {
        RegisterRequest req = new RegisterRequest();
        req.setFirstName("Ali");
        req.setLastName("Ben");
        req.setEmail("ali@stayz.com");
        req.setPassword("Secure123");

        when(userRepository.findByEmail("ali@stayz.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode("Secure123")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(42L);
            return u;
        });
        when(emailVerificationCodeRepository.findByUserAndUsedFalse(any())).thenReturn(List.of());

        RegisterResponse res = authService.register(req);

        assertEquals("ali@stayz.com", res.getEmail());
        verify(emailVerificationCodeRepository).save(any(EmailVerificationCode.class));
        verify(emailService).sendVerificationCodeEmail(eq("ali@stayz.com"), any());
    }

    @Test
    void verifyEmail_validCode_activatesUserAndIssuesJwt() {
        User pendingUser = User.builder()
                .id(42L)
                .firstName("Ali")
                .lastName("Ben")
                .email("ali@stayz.com")
                .role(Role.GUEST)
                .accountStatus(AccountStatus.PENDING_VERIFICATION)
                .build();

        EmailVerificationCode code = EmailVerificationCode.builder()
                .user(pendingUser)
                .email("ali@stayz.com")
                .code("123456")
                .expiryDate(LocalDateTime.now().plusMinutes(10))
                .used(false)
                .build();

        VerifyEmailRequest req = new VerifyEmailRequest();
        req.setEmail("ali@stayz.com");
        req.setCode("123456");

        when(emailVerificationCodeRepository.findTopByEmailAndCodeAndUsedFalseOrderByExpiryDateDesc("ali@stayz.com", "123456"))
                .thenReturn(Optional.of(code));
        when(jwtService.generateToken(any())).thenReturn("jwt-token-123");

        AuthResponse res = authService.verifyEmail(req);

        assertEquals("jwt-token-123", res.getToken());
        assertEquals(AccountStatus.ACTIVE, pendingUser.getAccountStatus());
        assertTrue(Boolean.TRUE.equals(code.getUsed()));
    }

    @Test
    void verifyEmail_expiredCode_throwsBadRequest() {
        EmailVerificationCode expired = EmailVerificationCode.builder()
                .email("ali@stayz.com")
                .code("123456")
                .expiryDate(LocalDateTime.now().minusMinutes(2))
                .used(false)
                .build();

        VerifyEmailRequest req = new VerifyEmailRequest();
        req.setEmail("ali@stayz.com");
        req.setCode("123456");

        when(emailVerificationCodeRepository.findTopByEmailAndCodeAndUsedFalseOrderByExpiryDateDesc("ali@stayz.com", "123456"))
                .thenReturn(Optional.of(expired));

        assertThrows(BadRequestException.class, () -> authService.verifyEmail(req));
    }

    @Test
    void login_unverifiedAccount_throwsFriendlyMessage() {
        LoginRequest req = new LoginRequest();
        req.setEmail("ali@stayz.com");
        req.setPassword("Secure123");

        when(authenticationManager.authenticate(any())).thenThrow(new DisabledException("Disabled"));

        BadRequestException ex = assertThrows(BadRequestException.class, () -> authService.login(req));
        assertTrue(ex.getMessage().contains("not verified"));
    }
}
