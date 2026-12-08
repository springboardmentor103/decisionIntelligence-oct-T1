package com.decisionhub.backend;

import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;
import org.mockito.Mockito;

@TestConfiguration
@TestPropertySource(properties = {
    "spring.mail.username=test@example.com",
    "spring.mail.password=test-password"
})
public class MailTestConfiguration {

    @Bean
    @Primary
    public JavaMailSender javaMailSender() {
        return Mockito.mock(JavaMailSender.class);
    }
}