package com.stayz.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class EmailService {

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    public void sendPasswordResetEmail(String toEmail, String token) {
        String resetLink = String.format("%s/reset-password?token=%s", frontendUrl, token);

        log.info("================================================================================");
        log.info("PASSWORD RESET EMAIL TRIGGERED");
        log.info("To: {}", toEmail);
        log.info("Reset Link: {}", resetLink);
        log.info("Token: {}", token);
        log.info("================================================================================");
    }
}