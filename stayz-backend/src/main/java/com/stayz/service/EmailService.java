package com.stayz.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:support@stayz.com}")
    private String fromEmail;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    @Async
    public void sendVerificationCodeEmail(String toEmail, String code) {
        log.info("================================================================================");
        log.info("PREPARING EMAIL VERIFICATION CODE");
        log.info("To: {}", toEmail);
        log.info("Verification Code: {}", code);
        log.info("================================================================================");

        try {
            String html = loadTemplate("verification-code.html")
                    .replace("{{code}}", code);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, "Stayz Support");
            helper.setTo(toEmail);
            helper.setSubject("Your Stayz verification code: " + code);
            helper.setText(html, true);

            mailSender.send(message);
            log.info("Verification code email successfully sent via SMTP to: {}", toEmail);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            log.error("Failed to send verification code email to {}: {}", toEmail, e.getMessage(), e);
        } catch (Exception e) {
            log.error("Unexpected error sending verification email via SMTP to {}: {}", toEmail, e.getMessage(), e);
        }
    }

    @Async
    public void sendPasswordResetEmail(String toEmail, String token) {
        String resetLink = String.format("%s/reset-password?token=%s", frontendUrl, token);

        log.info("================================================================================");
        log.info("PREPARING PASSWORD RESET EMAIL");
        log.info("To: {}", toEmail);
        log.info("Reset Link: {}", resetLink);
        log.info("Token: {}", token);
        log.info("================================================================================");

        try {
            String html = loadTemplate("reset-password.html")
                    .replace("{{resetLink}}", resetLink);

            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, "Stayz Support");
            helper.setTo(toEmail);
            helper.setSubject("Reset your Stayz password");
            helper.setText(html, true);

            mailSender.send(message);
            log.info("Password reset email successfully sent via SMTP to: {}", toEmail);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            log.error("Failed to send password reset email to {}: {}", toEmail, e.getMessage(), e);
        } catch (Exception e) {
            log.error("Unexpected error sending email via SMTP to {}: {}", toEmail, e.getMessage(), e);
        }
    }

    private String loadTemplate(String filename) throws IOException {
        ClassPathResource resource = new ClassPathResource("email-templates/" + filename);
        return resource.getContentAsString(StandardCharsets.UTF_8);
    }
}
