package com.stayz.service;

import com.stayz.dto.request.*;
import com.stayz.dto.response.AuthResponse;
import com.stayz.dto.response.RegisterResponse;
import com.stayz.dto.response.UserResponse;
import com.stayz.entity.EmailVerificationCode;
import com.stayz.entity.PasswordResetToken;
import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.Role;
import com.stayz.exception.BadRequestException;
import com.stayz.exception.ResourceNotFoundException;
import com.stayz.repository.EmailVerificationCodeRepository;
import com.stayz.repository.PasswordResetTokenRepository;
import com.stayz.repository.UserRepository;
import com.stayz.security.JwtService;
import com.stayz.security.SecurityUser;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final long RESET_TOKEN_VALIDITY_MINUTES = 15;
    private static final long VERIFICATION_CODE_VALIDITY_MINUTES = 15;

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final EmailVerificationCodeRepository emailVerificationCodeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        validatePassword(request.getPassword());

        Optional<User> existingUserOpt = userRepository.findByEmail(request.getEmail());
        User user;
        if (existingUserOpt.isPresent()) {
            user = existingUserOpt.get();
            if (user.getAccountStatus() == AccountStatus.ACTIVE) {
                throw new BadRequestException("Email already in use");
            }
            user.setFirstName(request.getFirstName());
            user.setLastName(request.getLastName());
            user.setPassword(passwordEncoder.encode(request.getPassword()));
            user.setPhone(request.getPhone());
            user.setRole(request.isHost() ? Role.HOST : Role.GUEST);
            if (request.isHost()) {
                if (request.getIdentityDocumentUrl() != null && !request.getIdentityDocumentUrl().isBlank()) {
                    user.setIdentityDocumentUrl(request.getIdentityDocumentUrl().trim());
                }
                if (request.getDocumentType() != null) {
                    user.setIdDocumentType(request.getDocumentType().trim());
                }
                if (Boolean.TRUE.equals(request.getAcceptTerms())) {
                    user.setTermsAccepted(true);
                    user.setTermsAcceptedAt(LocalDateTime.now());
                }
            }
            user = userRepository.save(user);
        } else {
            user = User.builder()
                    .firstName(request.getFirstName())
                    .lastName(request.getLastName())
                    .email(request.getEmail())
                    .password(passwordEncoder.encode(request.getPassword()))
                    .phone(request.getPhone())
                    .role(request.isHost() ? Role.HOST : Role.GUEST)
                    .identityDocumentUrl(request.getIdentityDocumentUrl())
                    .idDocumentType(request.getDocumentType())
                    .termsAccepted(request.isHost() && Boolean.TRUE.equals(request.getAcceptTerms()))
                    .termsAcceptedAt(request.isHost() && Boolean.TRUE.equals(request.getAcceptTerms()) ? LocalDateTime.now() : null)
                    .accountStatus(AccountStatus.PENDING_VERIFICATION)
                    .build();
            user = userRepository.save(user);
        }

        issueAndSendVerificationCode(user);

        return RegisterResponse.builder()
                .email(user.getEmail())
                .message("Verification code sent to your email")
                .build();
    }

    @Transactional
    public AuthResponse verifyEmail(VerifyEmailRequest request) {
        EmailVerificationCode verificationCode = emailVerificationCodeRepository
                .findTopByEmailAndCodeAndUsedFalseOrderByExpiryDateDesc(request.getEmail(), request.getCode())
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification code"));

        if (verificationCode.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Verification code has expired. Please request a new one.");
        }

        User user = verificationCode.getUser();
        user.setAccountStatus(AccountStatus.ACTIVE);
        userRepository.save(user);

        verificationCode.setUsed(true);
        emailVerificationCodeRepository.save(verificationCode);

        String token = jwtService.generateToken(new SecurityUser(user));
        return new AuthResponse(token, toResponse(user));
    }

    @Transactional
    public void resendVerificationCode(ResendCodeRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadRequestException("No account found with this email"));

        if (user.getAccountStatus() == AccountStatus.ACTIVE) {
            throw new BadRequestException("Email is already verified. Please sign in.");
        }

        issueAndSendVerificationCode(user);
    }

    private void issueAndSendVerificationCode(User user) {
        emailVerificationCodeRepository.findByUserAndUsedFalse(user).forEach(existing -> {
            existing.setUsed(true);
            emailVerificationCodeRepository.save(existing);
        });

        String code = String.format("%06d", secureRandom.nextInt(1_000_000));

        EmailVerificationCode verificationCode = EmailVerificationCode.builder()
                .user(user)
                .email(user.getEmail())
                .code(code)
                .expiryDate(LocalDateTime.now().plusMinutes(VERIFICATION_CODE_VALIDITY_MINUTES))
                .used(false)
                .build();
        emailVerificationCodeRepository.save(verificationCode);

        emailService.sendVerificationCodeEmail(user.getEmail(), code);
    }

    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
            );
        } catch (DisabledException e) {
            throw new BadRequestException("Your email is not verified yet. Please check your inbox for your 6-digit verification code.");
        } catch (BadCredentialsException e) {
            throw new BadRequestException("Invalid email or password");
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new BadRequestException("Invalid email or password"));

        String token = jwtService.generateToken(new SecurityUser(user));
        return new AuthResponse(token, toResponse(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUserProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return toResponse(user);
    }

    @Transactional
    public UserResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (request.getFirstName() != null && !request.getFirstName().isBlank()) {
            user.setFirstName(request.getFirstName().trim());
        }
        if (request.getLastName() != null && !request.getLastName().isBlank()) {
            user.setLastName(request.getLastName().trim());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone().trim());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl().isBlank() ? null : request.getAvatarUrl().trim());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio().isBlank() ? null : request.getBio().trim());
        }
        if (request.getLocation() != null) {
            user.setLocation(request.getLocation().isBlank() ? null : request.getLocation().trim());
        }
        if (request.getOccupation() != null) {
            user.setOccupation(request.getOccupation().isBlank() ? null : request.getOccupation().trim());
        }
        if (request.getLanguages() != null) {
            user.setLanguages(request.getLanguages().isBlank() ? null : request.getLanguages().trim());
        }
        if (request.getNewPassword() != null && !request.getNewPassword().isBlank()) {
            if (request.getCurrentPassword() == null
                    || !passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
                throw new BadRequestException("Current password is incorrect");
            }
            validatePassword(request.getNewPassword());
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        }
        user = userRepository.save(user);
        return toResponse(user);
    }

    @Transactional
    public AuthResponse becomeHost(Long userId, BecomeHostRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getRole() == Role.ADMIN) {
            throw new BadRequestException("Admin cannot switch to host role");
        }
        if (user.getRole() == Role.HOST) {
            throw new BadRequestException("User is already a host");
        }

        if (request == null || !Boolean.TRUE.equals(request.getAcceptTerms())) {
            throw new BadRequestException("You must accept the Host Terms and Conditions to become a host");
        }
        if (request.getIdentityDocumentUrl() == null || request.getIdentityDocumentUrl().trim().isBlank()) {
            throw new BadRequestException("An identity verification document is required to become a host");
        }

        user.setIdentityDocumentUrl(request.getIdentityDocumentUrl().trim());
        user.setIdDocumentType(request.getDocumentType() != null ? request.getDocumentType().trim() : "IDENTITY_CARD");
        user.setTermsAccepted(true);
        user.setTermsAcceptedAt(LocalDateTime.now());
        user.setRole(Role.HOST);
        user = userRepository.save(user);

        String token = jwtService.generateToken(new SecurityUser(user));
        return new AuthResponse(token, toResponse(user));
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        userRepository.findByEmail(request.getEmail()).ifPresent(user -> {
            passwordResetTokenRepository.findByUserAndUsedFalse(user).forEach(existingToken -> {
                existingToken.setUsed(true);
                passwordResetTokenRepository.save(existingToken);
            });

            PasswordResetToken resetToken = PasswordResetToken.builder()
                    .user(user)
                    .token(UUID.randomUUID().toString())
                    .expiryDate(LocalDateTime.now().plusMinutes(RESET_TOKEN_VALIDITY_MINUTES))
                    .used(false)
                    .build();
            passwordResetTokenRepository.save(resetToken);

            emailService.sendPasswordResetEmail(user.getEmail(), resetToken.getToken());
        });
    }

    @Transactional(readOnly = true)
    public boolean isResetTokenValid(String token) {
        return passwordResetTokenRepository.findByToken(token)
                .filter(t -> !t.getUsed() && t.getExpiryDate().isAfter(LocalDateTime.now()))
                .isPresent();
    }

    @Transactional
    public AuthResponse resetPassword(ResetPasswordRequest request) {
        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(request.getToken())
                .orElseThrow(() -> new BadRequestException("Invalid or expired token"));

        if (resetToken.getUsed() || resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Invalid or expired token");
        }

        User user = resetToken.getUser();
        if (user.getAccountStatus() == AccountStatus.SUSPENDED
                || user.getAccountStatus() == AccountStatus.ARCHIVED) {
            throw new BadRequestException("Account is suspended or archived");
        }

        validatePassword(request.getNewPassword());

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        if (user.getAccountStatus() == AccountStatus.PENDING_VERIFICATION) {
            user.setAccountStatus(AccountStatus.ACTIVE);
        }
        userRepository.save(user);

        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);

        String token = jwtService.generateToken(new SecurityUser(user));
        return new AuthResponse(token, toResponse(user));
    }

    private void validatePassword(String password) {
        if (password == null || password.length() < 8 || !password.matches("^(?=.*[A-Za-z])(?=.*\\d).+$")) {
            throw new BadRequestException("Password must be at least 8 characters and contain at least one letter and one digit");
        }
    }

    private UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getFirstName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .bio(user.getBio())
                .location(user.getLocation())
                .occupation(user.getOccupation())
                .languages(user.getLanguages())
                .identityDocumentUrl(user.getIdentityDocumentUrl())
                .termsAccepted(user.getTermsAccepted())
                .role(user.getRole())
                .accountStatus(user.getAccountStatus())
                .registrationDate(user.getRegistrationDate())
                .build();
    }
}
