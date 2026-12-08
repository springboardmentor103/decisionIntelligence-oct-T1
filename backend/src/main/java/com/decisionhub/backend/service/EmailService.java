package com.decisionhub.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
private String senderEmail;

    @Value("${app.password-reset-url:http://localhost:5173/reset-password}")
private String resetUrl;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendPasswordResetEmail(String recipientEmail, String token) {

        String resetLink = resetUrl + "?token=" + token;

        SimpleMailMessage message = new SimpleMailMessage();
       if (senderEmail != null && !senderEmail.isBlank()) {
    message.setFrom(senderEmail);
}
        message.setTo(recipientEmail);
        message.setSubject("DecisionHub - Password Reset");
        message.setText(
                "Hello,\n\n" +
                "We received a request to reset your DecisionHub password.\n\n" +
                "Click the link below to create a new password:\n" +
                resetLink + "\n\n" +
                "This link expires in 15 minutes and can only be used once.\n\n" +
                "If you did not request this, you can ignore this email.\n\n" +
                "Thank you,\nDecisionHub Team"
        );

        mailSender.send(message);
    }
}