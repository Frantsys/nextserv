package com.unixforge.nextserv.schedule.service;

import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.schedule.model.Schedule;
import com.unixforge.nextserv.schedule.repository.ScheduleRepository;
import com.unixforge.nextserv.shared.account.AccountContact;
import com.unixforge.nextserv.shared.account.AccountDirectory;
import com.unixforge.nextserv.shared.mail.Mailer;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

/** Os emails sobre agendamentos. Sem servidor de email configurado, não faz nada. */
@Service
@RequiredArgsConstructor
public class ScheduleMailer {

    private static final DateTimeFormatter WHEN =
            DateTimeFormatter.ofPattern("EEEE, d 'de' MMMM, 'às' HH:mm", Locale.of("pt", "BR"));

    private final ScheduleRepository repository;
    private final EstablishmentCatalog catalog;
    private final AccountDirectory accounts;
    private final Mailer mailer;
    private final Clock clock;

    void sendCanceledByOwner(UUID scheduleId) {
        if (!mailer.isAvailable()) {
            return;
        }

        mailer.later("O aviso de cancelamento", () -> repository.findById(scheduleId).ifPresent(schedule ->
                send(schedule, "Seu agendamento foi cancelado", """
                        %s cancelou o seu agendamento.

                        Serviço: %s
                        Era para: %s
                        Motivo: %s

                        No NextServ você pode marcar outro horário.
                        """, schedule.getCancelReason())));
    }

    /** Na falha, para: o servidor pode estar fora, e os que ainda não foram marcados saem na próxima vez. */
    @Scheduled(initialDelay = 1, fixedDelay = 5, timeUnit = TimeUnit.MINUTES)
    public void sendReminders() {
        if (!mailer.isAvailable()) {
            return;
        }

        LocalDateTime now = LocalDateTime.now(clock);
        List<Schedule> due = repository.findToRemind(now, now.plus(Schedule.REMINDER_NOTICE));
        for (Schedule schedule : due) {
            // Marca antes de enviar. Quem perde a corrida para outra instância, ou para uma mudança de horário, pula
            if (repository.markReminded(schedule.getId(), schedule.getStartsAt(), clock.instant()) == 1
                    && !mailer.attempt("O lembrete de agendamento", () -> sendReminder(schedule))) {
                return;
            }
        }
    }

    private void sendReminder(Schedule schedule) {
        send(schedule, "Lembrete do seu agendamento", """
                Você tem um horário marcado em %s.

                Serviço: %s
                Quando: %s

                Se não puder ir, remarque ou cancele pela Agenda do NextServ, para o horário ficar livre.
                """, null);
    }

    /** {@code text} recebe o local, o serviço, o horário e {@code extra}. */
    private void send(Schedule schedule, String subject, String text, String extra) {
        String place = catalog.findEstablishments(List.of(schedule.getEstablishmentId())).getFirst().displayName();
        for (AccountContact contact : accounts.findContacts(List.of(schedule.getAccountId()))) {
            mailer.send(contact.email(), subject,
                    text.formatted(place, schedule.getServiceName(), schedule.getStartsAt().format(WHEN), extra));
        }
    }

}
