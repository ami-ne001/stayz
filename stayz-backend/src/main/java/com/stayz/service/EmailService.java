package com.stayz.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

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
    public void sendPasswordResetEmail(String toEmail, String token) {
        String resetLink = String.format("%s/reset-password?token=%s", frontendUrl, token);

        log.info("================================================================================");
        log.info("PREPARING PASSWORD RESET EMAIL");
        log.info("To: {}", toEmail);
        log.info("Reset Link: {}", resetLink);
        log.info("Token: {}", token);
        log.info("================================================================================");

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom(fromEmail, "Stayz Support");
            helper.setTo(toEmail);
            helper.setSubject("Reset your Stayz password");
            helper.setText(buildHtmlEmail(resetLink), true);

            mailSender.send(message);
            log.info("Password reset email successfully sent via SMTP to: {}", toEmail);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            log.error("Failed to send password reset email to {}: {}", toEmail, e.getMessage(), e);
        } catch (Exception e) {
            log.error("Unexpected error sending email via SMTP to {}: {}", toEmail, e.getMessage(), e);
        }
    }

    private String buildHtmlEmail(String resetLink) {
        return """
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Reset your Stayz password</title>
              <style>
                body {
                  margin: 0;
                  padding: 0;
                  background-color: #FAFAF9;
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                  color: #1E1E1E;
                }
                .container {
                  max-width: 560px;
                  margin: 32px auto;
                  background-color: #FFFFFF;
                  border: 1px solid #E8E4DE;
                  border-radius: 12px;
                  overflow: hidden;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
                }
                .header {
                  padding: 28px 32px;
                  background-color: #FFFFFF;
                  border-bottom: 1px solid #F0ECE6;
                  display: flex;
                  align-items: center;
                  gap: 10px;
                }
                .logo-text {
                  font-size: 22px;
                  font-weight: 900;
                  color: #1E1E1E;
                  letter-spacing: -0.04em;
                }
                .content {
                  padding: 32px;
                }
                h1 {
                  font-size: 22px;
                  font-weight: 800;
                  margin-top: 0;
                  margin-bottom: 12px;
                  color: #1E1E1E;
                }
                p {
                  font-size: 14px;
                  line-height: 1.6;
                  color: #555555;
                  margin-top: 0;
                  margin-bottom: 18px;
                }
                .badge {
                  display: inline-block;
                  padding: 6px 12px;
                  background-color: #FEF3C7;
                  border: 1px solid #FDE68A;
                  border-radius: 9999px;
                  font-size: 12px;
                  font-weight: 600;
                  color: #92400E;
                  margin-bottom: 24px;
                }
                .btn-container {
                  margin: 28px 0;
                  text-align: left;
                }
                .btn {
                  display: inline-block;
                  padding: 13px 26px;
                  background-color: #6E1E2A;
                  color: #FFFFFF !important;
                  text-decoration: none;
                  font-size: 14px;
                  font-weight: 700;
                  border-radius: 8px;
                  letter-spacing: 0.02em;
                  box-shadow: 3px 3px 0 #E8A838;
                }
                .fallback {
                  margin-top: 24px;
                  padding-top: 20px;
                  border-top: 1px solid #F0ECE6;
                  font-size: 12px;
                  color: #888888;
                  word-break: break-all;
                }
                .fallback a {
                  color: #6E1E2A;
                }
                .footer {
                  padding: 20px 32px;
                  background-color: #FAFAF9;
                  border-top: 1px solid #E8E4DE;
                  font-size: 12px;
                  color: #999999;
                  line-height: 1.5;
                }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <span class="logo-text">stayz</span>
                </div>
                <div class="content">
                  <h1>Reset your password</h1>
                  <p>We received a request to reset the password for your Stayz account. Click the button below to choose a new password:</p>
                  
                  <div class="badge">Valid for 15 minutes</div>
                  
                  <div class="btn-container">
                    <a href="%s" class="btn" target="_blank">Reset Password</a>
                  </div>
                  
                  <p>If you didn't request a password reset, you can safely ignore this email — your account remains completely secure.</p>
                  
                  <div class="fallback">
                    If the button doesn't work, copy and paste this link into your browser:<br>
                    <a href="%s">%s</a>
                  </div>
                </div>
                <div class="footer">
                  © Stayz Inc. This email was sent to you because a password reset was requested for your account.
                </div>
              </div>
            </body>
            </html>
            """.formatted(resetLink, resetLink, resetLink);
    }
}