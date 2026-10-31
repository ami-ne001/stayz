package com.stayz.config;

import com.stayz.entity.User;
import com.stayz.enums.AccountStatus;
import com.stayz.enums.Role;
import com.stayz.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedAdminAccount();
    }

    private void seedAdminAccount() {
        String adminEmail = "admin@stayz.com";

        if (userRepository.existsByEmail(adminEmail)) {
            log.info("Admin account already exists: {}", adminEmail);
            return;
        }

        User admin = User.builder()
                .firstName("Administrator")
                .lastName("Stayz")
                .email(adminEmail)
                .password(passwordEncoder.encode("admin123"))
                .phone(null)
                .role(Role.ADMIN)
                .accountStatus(AccountStatus.ACTIVE)
                .build();

        userRepository.save(admin);
        log.info("Created default admin account: {} / admin123", adminEmail);
    }
}

