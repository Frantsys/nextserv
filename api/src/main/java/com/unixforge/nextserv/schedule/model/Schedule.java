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

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.UUID;

/** Início e fim são hora local do app. Nome, preço e duração são cópias: mudar o serviço não muda o agendamento. */
@Entity
@Table(name = "schedules")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Schedule {

    /** Antecedência do lembrete. */
    public static final Duration REMINDER_NOTICE = Duration.ofHours(24);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Nulo se a conta foi excluída. */
    private UUID accountId;

    /** Alguém da família; nulo quando é a própria pessoa da conta. */
    private UUID personId;
    private String personName;

    private UUID establishmentId;

    private UUID serviceId;

    private String serviceName;

    private BigDecimal servicePrice;

    private int serviceDurationMinutes;

    private LocalDateTime startsAt;

    private LocalDateTime endsAt;

    private Instant canceledAt;

    /** {@code customer} ou {@code owner}. */
    private String canceledBy;

    private String cancelReason;

    private Integer stars;

    private String comment;

    private Instant remindedAt;

    public Schedule(UUID accountId, UUID personId, String personName, BookableService service, LocalDateTime startsAt, Clock clock) {
        this.accountId = accountId;
        this.personId = personId;
        this.personName = personName;
        this.establishmentId = service.establishment().id();
        this.serviceId = service.id();
        this.serviceName = service.name();
        this.servicePrice = service.price();
        this.serviceDurationMinutes = service.durationMinutes();
        moveTo(startsAt, clock);
    }

    /** Mantém o preço e a duração combinados. */
    public void moveTo(LocalDateTime startsAt, Clock clock) {
        this.startsAt = startsAt;
        this.endsAt = startsAt.plusMinutes(serviceDurationMinutes);
        // Em cima da hora não há lembrete: a pessoa acabou de escolher o horário
        boolean tooLate = !startsAt.isAfter(LocalDateTime.now(clock).plus(REMINDER_NOTICE));
        this.remindedAt = tooLate ? clock.instant() : null;
    }

    public void rate(int stars, String comment) {
        this.stars = stars;
        this.comment = comment;
    }

    /** Ainda não começou. */
    public boolean isCancelable(LocalDateTime now) {
        return canceledAt == null && startsAt.isAfter(now);
    }

    public String state(LocalDateTime now) {
        return canceledAt != null ? "canceled" : isDone(now) ? "done" : "pending";
    }

    public boolean isDone(LocalDateTime now) {
        return !endsAt.isAfter(now);
    }

}
