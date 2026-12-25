package com.unixforge.nextserv.shared.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class ClockConfig {

    /** Relógio no fuso do app: use LocalDate.now(clock) e LocalDateTime.now(clock). */
    @Bean
    public Clock clock(@Value("${app.timezone}") ZoneId zone) {
        return Clock.system(zone);
    }

}
