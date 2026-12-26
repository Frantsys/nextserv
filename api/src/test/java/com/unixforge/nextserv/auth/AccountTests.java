package com.unixforge.nextserv.auth;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import com.unixforge.nextserv.schedule.service.ScheduleMailer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.security.crypto.password.PasswordEncoder;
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
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Dados pessoais, família, baixar os dados e excluir a conta. Relógio fixo: terça, 10/03/2026, meio-dia em Fortaleza. */
@TestPropertySource(properties = "spring.mail.host=localhost")
class AccountTests extends IntegrationTest {

    private static final AtomicInteger NEXT_IP = new AtomicInteger();
    private static final String ME = "/v1/api/auth/me";
    private static final String PEOPLE = "/v1/api/people";
    private static final String DAY = "2026-03-12";

    // Um IP por teste: a exclusão conta no limite de tentativas
    private final String ip = "10.9.0." + NEXT_IP.incrementAndGet();

    @MockitoBean
    private Clock clock;

    @MockitoBean
    private JavaMailSenderImpl mailSender;

    @Value("${app.timezone}")
    private ZoneId zone;

    @Autowired
    private ScheduleMailer scheduleMailer;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private UUID ana;
    private UUID bia;
    private UUID barbearia;
    private UUID corte;

    @BeforeEach
    void setUp() {
        when(clock.getZone()).thenReturn(zone);
        setNow("2026-03-10T15:00:00Z");
        ana = insertAccount("ana@x.com");
        bia = insertAccount("bia@x.com");
        jdbc.update("UPDATE accounts SET password_hash = ?", passwordEncoder.encode("segredo"));
        barbearia = insertEstablishment("barbearia");
        corte = insertService(barbearia, 60);
    }

    @Test
    void personalDataChangesOnlyWhatWasSent() throws Exception {
        update(ana, """
                {"username": " Ana Lima ", "phone": "(83) 99999-0000", "district": " Centro "}""").andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": "%s", "username": "Ana Lima", "email": "ana@x.com", "phone": "83999990000", "district": "Centro",
                         "reminder_email": true, "has_password": true}""".formatted(ana), JsonCompareMode.STRICT));

        update(ana, "{\"reminder_email\": false}").andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("Ana Lima")).andExpect(jsonPath("$.phone").value("83999990000"))
                .andExpect(jsonPath("$.reminder_email").value(false));
        update(ana, "{\"phone\": \"\", \"district\": \" \"}").andExpect(jsonPath("$.phone").value(nullValue()))
                .andExpect(jsonPath("$.district").value(nullValue())).andExpect(jsonPath("$.reminder_email").value(false));
        mvc.perform(as(bia, get(ME))).andExpect(jsonPath("$.username").value("Teste"))
                .andExpect(jsonPath("$.reminder_email").value(true));

        for (var invalid : Map.of("username", "ab", "phone", "9999", "district", "a".repeat(101)).entrySet()) {
            update(ana, "{\"%s\": \"%s\"}".formatted(invalid.getKey(), invalid.getValue())).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields." + invalid.getKey()).isString());
        }
        mvc.perform(patch(ME)).andExpect(status().isUnauthorized());
    }

    @Test
    void familyBelongsToTheAccount() throws Exception {
        String leo = person(ana, " Léo ");
        String caio = person(ana, "Caio");

        mvc.perform(as(ana, get(PEOPLE))).andExpect(jsonPath("$[*].name", contains("Caio", "Léo")))
                .andExpect(jsonPath("$[0].relationship").value("child"));
        mvc.perform(as(ana, put(PEOPLE + "/" + caio)).content("{\"name\": \"Caio Lima\", \"relationship\": \"sibling\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Caio Lima"))
                .andExpect(jsonPath("$.relationship").value("sibling"));

        mvc.perform(as(bia, get(PEOPLE))).andExpect(jsonPath("$", empty()));
        mvc.perform(as(bia, delete(PEOPLE + "/" + leo))).andExpect(status().isNotFound());
        mvc.perform(as(bia, put(PEOPLE + "/" + leo)).content("{\"name\": \"X\", \"relationship\": \"child\"}")).andExpect(status().isNotFound());
        mvc.perform(get(PEOPLE)).andExpect(status().isUnauthorized());
        mvc.perform(as(ana, delete(PEOPLE + "/" + leo))).andExpect(status().isNoContent());
        mvc.perform(as(ana, get(PEOPLE))).andExpect(jsonPath("$", hasSize(1)));

        addPerson(ana, " ", "child").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.name").isString());
        addPerson(ana, "X", "primo").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.relationship").isString());
    }

    @Test
    void familyHasALimitEvenWithSimultaneousRequests() throws Exception {
        List<Callable<ResultActions>> requests = new ArrayList<>();
        for (int i = 0; i < 14; i++) {
            requests.add(() -> addPerson(ana, "Pessoa", "other"));
        }

        assertThat(simultaneously(requests).stream().map(r -> r.andReturn().getResponse().getStatus()).filter(s -> s == 201)).hasSize(10);
        addPerson(ana, "Pessoa", "other").andExpect(status().isConflict());
    }

    @Test
    void eachPersonHasTheirOwnSchedule() throws Exception {
        UUID clinica = insertEstablishment("clinica");
        UUID consulta = insertService(clinica, 60);
        String leo = person(ana, "Léo");
        String caio = person(ana, "Caio");

        book(ana, corte, "9:00", leo).andExpect(status().isCreated()).andExpect(jsonPath("$.person_name").value("Léo"));
        // Os dois filhos ao mesmo tempo, em locais diferentes, e a própria Ana em um terceiro
        book(ana, consulta, "9:00", caio).andExpect(status().isCreated());
        book(ana, insertService(insertEstablishment("salao"), 60), "9:00", null).andExpect(status().isCreated())
                .andExpect(jsonPath("$.person_name").value(nullValue()));
        UUID outro = insertService(insertEstablishment("oficina"), 60);
        book(ana, outro, "9:00", leo).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Léo já tem um agendamento nesse horário"));
        book(ana, outro, "9:00", null).andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Você já tem um agendamento nesse horário"));
        book(ana, outro, "10:00", person(bia, "Alheio")).andExpect(status().isNotFound());

        UUID quinto = insertEstablishment("quinto");
        UUID servico = insertService(quinto, 60);
        String nova = person(ana, "Nova");
        assertThat(free(quinto, servico, leo)).doesNotContain("9:00");
        assertThat(free(quinto, servico, null)).doesNotContain("9:00");
        assertThat(free(quinto, servico, nova)).contains("9:00");

        // Sair da família não muda o que já foi marcado
        mvc.perform(as(ana, delete(PEOPLE + "/" + leo))).andExpect(status().isNoContent());
        mvc.perform(as(ana, get("/v1/api/schedules"))).andExpect(jsonPath("$", hasSize(3)))
                .andExpect(jsonPath("$[?(@.person_name == 'Léo')]", hasSize(1)));
    }

    @Test
    void ownerSeesThePhoneAndForWhomItIs() throws Exception {
        UUID dono = owner("dono@x.com", barbearia);
        update(ana, "{\"username\": \"Ana Lima\", \"phone\": \"83999990000\"}");
        book(ana, corte, "9:00", person(ana, "Léo"));
        book(bia, corte, "10:00", null);

        customers(dono).andExpect(jsonPath("$[*].customer_phone", contains("83999990000", null)))
                .andExpect(jsonPath("$[*].person_name", contains("Léo", null)))
                .andExpect(jsonPath("$[0].customer_name").value("Ana Lima"));
    }

    @Test
    void remindersCanBeTurnedOff() throws Exception {
        book(ana, corte, "9:00", null);
        book(bia, corte, "10:00", person(bia, "Léo"));
        update(ana, "{\"reminder_email\": false}");

        setNow("2026-03-11T14:00:00Z");
        scheduleMailer.sendReminders();

        SimpleMailMessage email = emails(1).getFirst();
        assertThat(email.getTo()).containsExactly("bia@x.com");
        assertThat(email.getText()).contains("Serviço: Serviço, para Léo\n");
    }

    @Test
    void exportHasEverythingButTheSecrets() throws Exception {
        owner(ana, barbearia);
        person(ana, "Léo");
        book(ana, corte, "9:00", null);
        book(bia, corte, "10:00", null);
        mvc.perform(as(ana, put("/v1/api/favorites/" + barbearia)));

        String file = mvc.perform(as(ana, get(ME + "/export"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.exported_at").isString())
                .andExpect(jsonPath("$.account.email").value("ana@x.com"))
                .andExpect(jsonPath("$.people[*].name", contains("Léo")))
                .andExpect(jsonPath("$.places[*].slug", contains("barbearia")))
                .andExpect(jsonPath("$.favorites[*].displayName", contains("barbearia")))
                .andExpect(jsonPath("$.schedules", hasSize(1)))
                .andReturn().getResponse().getContentAsString();
        assertThat(file).doesNotContain("$2", "hash", "bia@x.com");
        mvc.perform(get(ME + "/export")).andExpect(status().isUnauthorized());
    }

    @Test
    void deletingNeedsThePassword() throws Exception {
        for (String body : List.of("{}", "{\"password\": \"errada\"}", "{\"email\": \"ana@x.com\"}")) {
            deleteAccount(ana, body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.password").isString());
        }
        assertThat(count("accounts")).isEqualTo(2);
        deleteAccount(ana, "{\"password\": \"segredo\"}").andExpect(status().isNoContent());
        mvc.perform(as(ana, get(ME))).andExpect(status().isUnauthorized());

        // Quem só entra com o Google não tem senha
        jdbc.update("UPDATE accounts SET password_hash = NULL, google_sub = '1' WHERE id = ?", bia);
        mvc.perform(as(bia, get(ME))).andExpect(jsonPath("$.has_password").value(false));
        deleteAccount(bia, "{\"email\": \"ana@x.com\"}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields.email").isString());
        deleteAccount(bia, "{\"email\": \" BIA@x.com \"}").andExpect(status().isNoContent());
        assertThat(count("accounts")).isZero();
    }

    @Test
    void deletingIsRateLimitedButReadingIsNot() throws Exception {
        for (int i = 0; i < 10; i++) {
            deleteAccount(ana, "{\"password\": \"errada\"}").andExpect(status().isBadRequest());
        }
        deleteAccount(ana, "{\"password\": \"segredo\"}").andExpect(status().isTooManyRequests());
        mvc.perform(as(ana, get(ME))).andExpect(status().isOk());
        update(ana, "{\"phone\": \"\"}").andExpect(status().isOk());
    }

    @Test
    void deletingLeavesNoPersonalDataAndKeepsTheRatings() throws Exception {
        UUID dono = owner("dono@x.com", barbearia);
        update(ana, "{\"username\": \"Ana Secreta\", \"phone\": \"83999990000\", \"district\": \"Secreto\"}");
        String leo = person(ana, "Léo Secreto");
        String done = JsonPath.read(body(book(ana, corte, "9:00", leo)), "$.id");
        book(ana, corte, "2026-03-13", "9:00", null).andExpect(status().isCreated());
        mvc.perform(as(ana, put("/v1/api/favorites/" + barbearia)));
        setNow("2026-03-12T15:00:00Z");
        mvc.perform(as(ana, put("/v1/api/schedules/" + done + "/rating")).content("{\"stars\": 4, \"comment\": \"Comentário secreto\"}"))
                .andExpect(status().isNoContent());

        deleteAccount(ana, "{\"password\": \"segredo\"}").andExpect(status().isNoContent());

        assertThat(jdbc.queryForList("SELECT cast(s AS text) FROM schedules s", String.class)).hasSize(2)
                .allSatisfy(row -> assertThat(row).doesNotContain("ecret", ana.toString(), leo));
        assertThat(count("account_people") + count("favorites")).isZero();
        mvc.perform(get("/v1/api/establishments/" + barbearia)).andExpect(jsonPath("$.rating").value(4.0))
                .andExpect(jsonPath("$.rating_count").value(1));
        mvc.perform(get("/v1/api/establishments/" + barbearia + "/reviews")).andExpect(jsonPath("$", empty()));
        // O que já foi feito hoje continua na agenda do local, e o horário futuro ficou livre
        customers(dono).andExpect(jsonPath("$[*].customer_name", contains("Conta excluída")));
        book(bia, corte, "2026-03-13", "9:00", null).andExpect(status().isCreated());
        // O email volta a servir para uma conta nova, sem nada da antiga
        mvc.perform(as(insertAccount("ana@x.com"), get("/v1/api/schedules"))).andExpect(jsonPath("$", empty()));
    }

    @Test
    void deletingTheOwnerTakesThePlacesDownAndTellsTheCustomers() throws Exception {
        UUID dono = owner("dono@x.com", barbearia);
        jdbc.update("UPDATE establishments SET phone = '83999990000', description = 'Casa' WHERE id = ?", barbearia);
        UUID outro = insertEstablishment("outro");
        insertService(outro, 60);
        book(bia, corte, "9:00", null);
        book(dono, corte, "10:00", null);
        mvc.perform(as(bia, put("/v1/api/favorites/" + barbearia)));

        deleteAccount(dono, "{\"password\": \"segredo\"}").andExpect(status().isNoContent());

        SimpleMailMessage email = emails(1).getFirst();
        assertThat(email.getTo()).containsExactly("bia@x.com");
        assertThat(email.getText()).contains("barbearia cancelou", "O local saiu do NextServ.");
        verify(mailSender, after(300).times(1)).send(any(SimpleMailMessage.class));

        mvc.perform(get("/v1/api/establishments")).andExpect(jsonPath("$[*].slug", contains("outro")));
        mvc.perform(get("/v1/api/establishments/categories")).andExpect(jsonPath("$[0].count").value(1));
        mvc.perform(get("/v1/api/establishments/" + barbearia)).andExpect(status().isNotFound());
        book(bia, corte, "15:00", null).andExpect(status().isNotFound());
        mvc.perform(as(bia, get("/v1/api/favorites"))).andExpect(jsonPath("$", empty()));
        mvc.perform(as(bia, get("/v1/api/schedules")).param("canceled", "true"))
                .andExpect(jsonPath("$[0].establishment.displayName").value("barbearia"))
                .andExpect(jsonPath("$[0].cancel_reason").value("O local saiu do NextServ."));
        assertThat(jdbc.queryForObject("SELECT concat_ws('|', street, phone, description, owner_id) FROM establishments WHERE id = ?",
                String.class, barbearia)).isEmpty();
    }

    /** Agendamentos no local e com a conta, enquanto ela é excluída: nenhum pode sobrar ativo. */
    @Test
    void bookingsDuringTheDeletionDoNotSurvive() throws Exception {
        UUID dono = owner("dono@x.com", barbearia);
        UUID livre = insertService(insertEstablishment("livre"), 60);
        List<Callable<ResultActions>> requests = new ArrayList<>();
        requests.add(() -> deleteAccount(dono, "{\"password\": \"segredo\"}"));
        for (int hour = 8; hour < 13; hour++) {
            String time = hour + ":00";
            requests.add(() -> book(bia, corte, time, null));
            requests.add(() -> book(dono, livre, time, null));
        }

        assertThat(simultaneously(requests).stream().map(r -> r.andReturn().getResponse().getStatus())).allMatch(s -> s < 500);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM schedules WHERE canceled_at IS NULL", Integer.class)).isZero();
    }

    private void setNow(String instant) {
        when(clock.instant()).thenReturn(Instant.parse(instant));
    }

    private UUID owner(String email, UUID establishment) {
        UUID id = insertAccount(email);
        jdbc.update("UPDATE accounts SET password_hash = ? WHERE id = ?", passwordEncoder.encode("segredo"), id);
        return owner(id, establishment);
    }

    private UUID owner(UUID account, UUID establishment) {
        jdbc.update("UPDATE establishments SET owner_id = ? WHERE id = ?", account, establishment);
        return account;
    }

    private MockHttpServletRequestBuilder as(UUID account, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", bearer(account)).contentType(MediaType.APPLICATION_JSON).with(r -> {
            r.setRemoteAddr(ip);
            return r;
        });
    }

    private ResultActions update(UUID account, String json) throws Exception {
        return mvc.perform(as(account, patch(ME)).content(json));
    }

    private ResultActions deleteAccount(UUID account, String json) throws Exception {
        return mvc.perform(as(account, delete(ME)).content(json));
    }

    private ResultActions addPerson(UUID account, String name, String relationship) throws Exception {
        return mvc.perform(as(account, post(PEOPLE)).content("{\"name\": \"%s\", \"relationship\": \"%s\"}".formatted(name, relationship)));
    }

    private String person(UUID account, String name) throws Exception {
        return JsonPath.read(body(addPerson(account, name, "child").andExpect(status().isCreated())), "$.id");
    }

    private ResultActions book(UUID account, UUID service, String time, String person) throws Exception {
        return book(account, service, DAY, time, person);
    }

    private ResultActions book(UUID account, UUID service, String day, String time, String person) throws Exception {
        return mvc.perform(as(account, post("/v1/api/schedules")).content("""
                {"serviceId": "%s", "day": "%s", "start_time": "%s", "personId": %s}"""
                .formatted(service, day, time, person == null ? null : "\"" + person + "\"")));
    }

    private List<String> free(UUID establishment, UUID service, String person) throws Exception {
        MockHttpServletRequestBuilder request = as(ana, get("/v1/api/establishments/" + establishment + "/availability"))
                .param("serviceId", service.toString());
        if (person != null) {
            request.param("personId", person);
        }
        return JsonPath.read(body(mvc.perform(request).andExpect(status().isOk())),
                "$[?(@.day == '" + DAY + "')].times[?(@.available == true)].start_time");
    }

    private ResultActions customers(UUID owner) throws Exception {
        return mvc.perform(as(owner, get("/v1/api/my/establishments/" + barbearia + "/schedules"))).andExpect(status().isOk());
    }

    private List<SimpleMailMessage> emails(int count) {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, timeout(5000).times(count)).send(captor.capture());
        return captor.getAllValues();
    }

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

}
