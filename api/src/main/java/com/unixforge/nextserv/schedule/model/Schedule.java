package com.unixforge.nextserv.schedule.model;

import com.unixforge.nextserv.establishment.BookableService;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.UUID;

/** Início e fim são hora local do app. Nome, preço e duração são cópias: mudar o serviço não muda o agendamento. */
@Entity
@Table(name = "schedules")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Schedule {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID accountId;

    private UUID establishmentId;

    private UUID serviceId;

    private String serviceName;

    private BigDecimal servicePrice;

    private int serviceDurationMinutes;

    private LocalDateTime startsAt;

    private LocalDateTime endsAt;

    private Instant canceledAt;

    @Setter
    private Integer stars;

    public Schedule(UUID accountId, BookableService service, LocalDateTime startsAt) {
        this.accountId = accountId;
        this.establishmentId = service.establishment().id();
        this.serviceId = service.id();
        this.serviceName = service.name();
        this.servicePrice = service.price();
        this.serviceDurationMinutes = service.durationMinutes();
        this.startsAt = startsAt;
        this.endsAt = startsAt.plusMinutes(service.durationMinutes());
    }

    public boolean isDone(LocalDateTime now) {
        return !endsAt.isAfter(now);
    }

}
