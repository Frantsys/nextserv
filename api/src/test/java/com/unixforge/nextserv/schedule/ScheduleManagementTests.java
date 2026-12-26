package com.unixforge.nextserv.schedule;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import com.unixforge.nextserv.schedule.service.ScheduleMailer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Remarcar, avaliar com comentário, agenda do dono e emails. Relógio fixo: terça, 10/03/2026, meio-dia em Fortaleza. */
@TestPropertySource(properties = "spring.mail.host=localhost")
class ScheduleManagementTests extends IntegrationTest {

    private static final String PATH = "/v1/api/schedules/";
    private static final String TOMORROW = "2026-03-11";
    private static final String THURSDAY = "2026-03-12";

    @MockitoBean
    private Clock clock;

    @MockitoBean
    private JavaMailSenderImpl mailSender;

    @Value("${app.timezone}")
    private ZoneId zone;

    @Autowired
    private ScheduleMailer scheduleMailer;

    private UUID ana;
    private UUID bia;
    private UUID dono;
    private UUID barbearia;
    private UUID corte;

    @BeforeEach
    void setUp() {
        when(clock.getZone()).thenReturn(zone);
        setNow("2026-03-10T15:00:00Z");
        ana = insertAccount("ana@x.com");
        bia = insertAccount("bia@x.com");
        dono = insertAccount("dono@x.com");
        jdbc.update("UPDATE accounts SET username = ' Ana  Souza' WHERE id = ?", ana);
        barbearia = insertEstablishment("barbearia");
        jdbc.update("UPDATE establishments SET owner_id = ? WHERE id = ?", dono, barbearia);
        corte = insertService(barbearia, 60);
    }

    @Test
    void rescheduleKeepsPriceAndDurationAndFreesTheOldTime() throws Exception {
        String id = book(ana, THURSDAY, "9:00");
        // O serviço mudou e depois saiu do local: vale o combinado
        jdbc.update("UPDATE services SET price = 99, duration_minutes = 30, removed_at = now()");

        reschedule(ana, id, THURSDAY, "10:00").andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id)).andExpect(jsonPath("$.start_time").value("10:00"))
                .andExpect(jsonPath("$.end_time").value("11:00")).andExpect(jsonPath("$.service.price").value(40.0))
                .andExpect(jsonPath("$.establishment.slug").value("barbearia"));

        UUID other = insertService(barbearia, 60);
        bookRequest(bia, other, THURSDAY, "10:00").andExpect(status().isConflict());
        bookRequest(bia, other, THURSDAY, "9:00").andExpect(status().isCreated());
    }

    @Test
    void refusedRescheduleKeepsTheOldTime() throws Exception {
        String id = book(ana, THURSDAY, "9:00");
        book(bia, THURSDAY, "10:00");
        UUID clinica = insertEstablishment("clinica");
        bookRequest(ana, insertService(clinica, 60), THURSDAY, "11:00").andExpect(status().isCreated());

        reschedule(ana, id, THURSDAY, "10:00").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Este horário já está ocupado no estabelecimento"));
        reschedule(ana, id, THURSDAY, "11:00").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Você já tem um agendamento nesse horário"));
        reschedule(ana, id, THURSDAY, "9:30").andExpect(status().isBadRequest());
        reschedule(ana, id, "2026-03-30", "9:00").andExpect(status().isBadRequest());
        reschedule(bia, id, THURSDAY, "15:00").andExpect(status().isNotFound());

        assertThat(startOf(id)).isEqualTo("2026-03-12 09:00:00");
    }

    @Test
    void onlyActiveBookingsThatDidNotStartCanMove() throws Exception {
        String canceled = book(ana, THURSDAY, "9:00");
        mvc.perform(as(ana, delete(PATH + canceled))).andExpect(status().isNoContent());
        reschedule(ana, canceled, THURSDAY, "10:00").andExpect(status().isNotFound());

        String started = book(ana, TOMORROW, "9:00");
        setNow("2026-03-11T12:00:00Z");
        reschedule(ana, started, THURSDAY, "10:00").andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Este agendamento já começou e não pode ser remarcado"));
    }

    @Test
    void newTimesIgnoreTheBookingItself() throws Exception {
        UUID longo = insertService(barbearia, 120);
        String id = idOf(bookRequest(ana, longo, THURSDAY, "9:00"));
        book(bia, THURSDAY, "14:00");

        String times = body(mvc.perform(as(ana, get(PATH + id + "/availability"))).andExpect(status().isOk()));
        assertThat(JsonPath.<List<String>>read(times, "$[?(@.day == '" + THURSDAY + "')].times[?(@.available == true)].start_time"))
                .containsExactly("8:00", "9:00", "10:00", "11:00", "12:00", "15:00", "16:00");
        // Sobrepõe só o próprio horário antigo
        reschedule(ana, id, THURSDAY, "10:00").andExpect(status().isOk());

        mvc.perform(as(bia, get(PATH + id + "/availability"))).andExpect(status().isNotFound());
        mvc.perform(get(PATH + id + "/availability")).andExpect(status().isUnauthorized());
    }

    /** Vários agendamentos disputam o mesmo horário novo, enquanto outras pessoas tentam marcá-lo. */
    @Test
    void simultaneousMovesToTheSameTimeHaveOneWinner() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int hour = 8; hour < 17; hour++) {
            UUID account = insertAccount("cliente" + hour + "@x.com");
            String id = book(account, THURSDAY, hour + ":00");
            requests.add(() -> reschedule(account, id, THURSDAY, "17:00"));
            requests.add(() -> bookRequest(bia, corte, THURSDAY, "17:00"));
        }

        List<Integer> answers = simultaneously(requests).stream().map(r -> r.andReturn().getResponse().getStatus()).toList();
        assertThat(answers).containsOnlyOnce(answers.contains(200) ? 200 : 201).containsOnly(answers.contains(200) ? 200 : 201, 409);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM schedules WHERE starts_at = '2026-03-12 17:00'", Integer.class)).isOne();
    }

    @Test
    void reviewsShowTheCommentWithOnlyTheFirstName() throws Exception {
        String first = book(ana, TOMORROW, "9:00");
        String second = book(bia, TOMORROW, "10:00");
        String third = book(bia, TOMORROW, "11:00");
        setNow("2026-03-20T15:00:00Z");
        rate(ana, first, "5", "\"  Ótimo!\\r\\nVolto sempre.  \"").andExpect(status().isNoContent());
        rate(bia, second, "4", "\"Bom\"").andExpect(status().isNoContent());
        rate(bia, third, "3", "\"  \"").andExpect(status().isNoContent());

        reviews().andExpect(status().isOk()).andExpect(header().string("X-Total-Count", "2"))
                .andExpect(content().json("""
                        [{"id": "%s", "author": "Teste", "stars": 4, "comment": "Bom", "day": "2026-03-11", "service_name": "Serviço"},
                         {"id": "%s", "author": "Ana", "stars": 5, "comment": "Ótimo!\\nVolto sempre.", "day": "2026-03-11", "service_name": "Serviço"}]
                        """.formatted(second, first), JsonCompareMode.STRICT));
        reviews("size", "1", "page", "1").andExpect(jsonPath("$[*].author", contains("Ana")));
        reviews("page", "2147483647").andExpect(status().isBadRequest());
        mvc.perform(as(ana, get("/v1/api/schedules"))).andExpect(jsonPath("$[0].comment").value("Ótimo!\nVolto sempre."));

        // Avaliar de novo sem comentário o retira
        rate(bia, second, "4", "null");
        reviews().andExpect(jsonPath("$", hasSize(1)));
        for (String invalid : List.of("\"" + "a".repeat(501) + "\"", "\"a\\u0000b\"", "\"\\ud800\"")) {
            rate(ana, first, "5", invalid).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.comment").isString());
        }
    }

    @Test
    void ownerSeesTheActiveBookingsFromToday() throws Exception {
        book(bia, THURSDAY, "9:00");
        book(ana, TOMORROW, "9:00");
        mvc.perform(as(bia, delete(PATH + book(bia, TOMORROW, "10:00"))));

        customers(dono, barbearia).andExpect(status().isOk())
                .andExpect(jsonPath("$[*].customer_name", contains(" Ana  Souza", "Teste")))
                .andExpect(jsonPath("$[*].day", contains(TOMORROW, THURSDAY)))
                .andExpect(jsonPath("$[0].email").doesNotExist());
        setNow("2026-03-12T03:00:00Z");
        customers(dono, barbearia).andExpect(jsonPath("$", hasSize(1)));
        customers(dono, insertEstablishment("sem-dono")).andExpect(status().isNotFound());
    }

    @Test
    void onlyTheOwnerSeesAndCancels() throws Exception {
        String id = book(ana, THURSDAY, "9:00");
        UUID deBia = insertEstablishment("de-bia");
        jdbc.update("UPDATE establishments SET owner_id = ? WHERE id = ?", bia, deBia);

        customers(bia, barbearia).andExpect(status().isNotFound());
        mvc.perform(get("/v1/api/my/establishments/" + barbearia + "/schedules")).andExpect(status().isUnauthorized());
        cancelByOwner(bia, barbearia, id, "\"x\"").andExpect(status().isNotFound());
        // Dona de um local não alcança o agendamento de outro
        cancelByOwner(bia, deBia, id, "\"x\"").andExpect(status().isNotFound());
        for (String reason : List.of("null", "\" \"", "\"" + "a".repeat(301) + "\"")) {
            cancelByOwner(dono, barbearia, id, reason).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.reason").isString());
        }

        customers(dono, barbearia).andExpect(jsonPath("$", hasSize(1)));
        verify(mailSender, after(300).times(0)).send(any(SimpleMailMessage.class));
    }

    @Test
    void customerIsToldOnceWhyTheOwnerCanceled() throws Exception {
        String id = book(ana, THURSDAY, "9:00");

        cancelByOwner(dono, barbearia, id, "\"Falta de energia\"").andExpect(status().isNoContent());
        cancelByOwner(dono, barbearia, id, "\"Outro motivo\"").andExpect(status().isNoContent());
        // O cliente cancelar depois não apaga quem cancelou
        mvc.perform(as(ana, delete(PATH + id))).andExpect(status().isNoContent());

        verify(mailSender, after(1000).times(1)).send(any(SimpleMailMessage.class));
        SimpleMailMessage email = emails(1).getFirst();
        assertThat(email.getTo()).containsExactly("ana@x.com");
        assertThat(email.getText()).contains("barbearia cancelou", "Falta de energia", "quinta-feira, 12 de março, às 09:00");

        mvc.perform(as(ana, get("/v1/api/schedules"))).andExpect(jsonPath("$", empty()));
        mvc.perform(as(ana, get("/v1/api/schedules")).param("canceled", "true"))
                .andExpect(jsonPath("$[0].state").value("canceled")).andExpect(jsonPath("$[0].cancelable").value(false))
                .andExpect(jsonPath("$[0].canceled_by").value("owner"))
                .andExpect(jsonPath("$[0].cancel_reason").value("Falta de energia"));
        bookRequest(bia, corte, THURSDAY, "9:00").andExpect(status().isCreated());
    }

    @Test
    void ownerCannotCancelWhatAlreadyStarted() throws Exception {
        String id = book(ana, TOMORROW, "9:00");
        setNow("2026-03-11T12:00:00Z");

        cancelByOwner(dono, barbearia, id, "\"x\"").andExpect(status().isConflict());
    }

    @Test
    void reminderGoesOutOnceOneDayBefore() throws Exception {
        book(ana, THURSDAY, "9:00");
        // Marcado com menos de 24 h: a pessoa acabou de escolher
        book(bia, TOMORROW, "9:00");
        mvc.perform(as(bia, delete(PATH + book(bia, THURSDAY, "8:00"))));

        setNow("2026-03-11T11:59:59Z");
        scheduleMailer.sendReminders();
        verify(mailSender, times(0)).send(any(SimpleMailMessage.class));

        setNow("2026-03-11T12:00:00Z");
        simultaneously(List.of(this::remind, this::remind, this::remind));
        scheduleMailer.sendReminders();

        SimpleMailMessage email = emails(1).getFirst();
        assertThat(email.getTo()).containsExactly("ana@x.com");
        assertThat(email.getText()).contains("barbearia", "Serviço", "quinta-feira, 12 de março, às 09:00").doesNotContain("null", "%");
    }

    @Test
    void movedBookingIsRemindedOfTheNewTime() throws Exception {
        String id = book(ana, THURSDAY, "9:00");
        setNow("2026-03-11T12:00:00Z");
        scheduleMailer.sendReminders();
        emails(1);

        reschedule(ana, id, "2026-03-13", "15:00").andExpect(status().isOk());
        scheduleMailer.sendReminders();
        emails(1);
        setNow("2026-03-12T18:00:00Z");
        scheduleMailer.sendReminders();
        assertThat(emails(2).getLast().getText()).contains("sexta-feira, 13 de março, às 15:00");
    }

    @Test
    void failedServerDoesNotUseUpTheOtherReminders() throws Exception {
        book(ana, THURSDAY, "9:00");
        book(bia, THURSDAY, "10:00");
        setNow("2026-03-11T14:00:00Z");
        doThrow(new MailSendException("fora")).when(mailSender).send(any(SimpleMailMessage.class));
        scheduleMailer.sendReminders();

        doNothing().when(mailSender).send(any(SimpleMailMessage.class));
        scheduleMailer.sendReminders();
        assertThat(emails(2).getLast().getTo()).containsExactly("bia@x.com");
    }

    private ResultActions remind() {
        scheduleMailer.sendReminders();
        return null;
    }

    private List<SimpleMailMessage> emails(int count) {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, timeout(5000).times(count)).send(captor.capture());
        return captor.getAllValues();
    }

    private void setNow(String instant) {
        when(clock.instant()).thenReturn(Instant.parse(instant));
    }

    private MockHttpServletRequestBuilder as(UUID account, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", bearer(account)).contentType(MediaType.APPLICATION_JSON);
    }

    private String book(UUID account, String day, String time) throws Exception {
        return idOf(bookRequest(account, corte, day, time).andExpect(status().isCreated()));
    }

    private ResultActions bookRequest(UUID account, UUID service, String day, String time) throws Exception {
        return mvc.perform(as(account, post("/v1/api/schedules")).content("""
                {"serviceId": "%s", "day": "%s", "start_time": "%s"}""".formatted(service, day, time)));
    }

    private ResultActions reschedule(UUID account, String id, String day, String time) throws Exception {
        return mvc.perform(as(account, put(PATH + id + "/time")).content("""
                {"day": "%s", "start_time": "%s"}""".formatted(day, time)));
    }

    private ResultActions rate(UUID account, String id, String stars, String comment) throws Exception {
        return mvc.perform(as(account, put(PATH + id + "/rating")).content("""
                {"stars": %s, "comment": %s}""".formatted(stars, comment)));
    }

    private ResultActions reviews(String... params) throws Exception {
        MockHttpServletRequestBuilder request = get("/v1/api/establishments/" + barbearia + "/reviews");
        for (int i = 0; i < params.length; i += 2) {
            request.param(params[i], params[i + 1]);
        }
        return mvc.perform(request);
    }

    private ResultActions customers(UUID account, UUID establishment) throws Exception {
        return mvc.perform(as(account, get("/v1/api/my/establishments/" + establishment + "/schedules")));
    }

    private ResultActions cancelByOwner(UUID account, UUID establishment, String id, String reason) throws Exception {
        return mvc.perform(as(account, delete("/v1/api/my/establishments/" + establishment + "/schedules/" + id))
                .content("{\"reason\": " + reason + "}"));
    }

    private String startOf(String id) {
        return jdbc.queryForObject("SELECT cast(starts_at AS text) FROM schedules WHERE id = cast(? AS uuid)", String.class, id);
    }

    private static String idOf(ResultActions created) throws Exception {
        return JsonPath.read(body(created), "$.id");
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

}
