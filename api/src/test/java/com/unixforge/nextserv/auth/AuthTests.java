package com.unixforge.nextserv.auth;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.auth.dto.LoginRequest;
import com.unixforge.nextserv.auth.dto.RegisterRequest;
import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(OutputCaptureExtension.class)
class AuthTests extends IntegrationTest {

    private static final AtomicInteger NEXT_IP = new AtomicInteger();

    // Um IP por teste: o limitador vive no contexto do Spring, que é compartilhado pela suíte
    private final String ip = "10.0.0." + NEXT_IP.incrementAndGet();

    @Autowired
    private JwtDecoder jwtDecoder;

    @Test
    void registerNormalizesAndNeverReturnsThePassword(CapturedOutput output) throws Exception {
        register("  \u00a0Ana Lima\ufeff ", " Ana@X.com ", " segredo ").andExpect(status().isCreated())
                .andExpect(jsonPath("$", aMapWithSize(7)))
                .andExpect(jsonPath("$.has_password").value(true))
                .andExpect(jsonPath("$.id").isString())
                .andExpect(jsonPath("$.username").value("Ana Lima"))
                .andExpect(jsonPath("$.email").value("ana@x.com"));

        String hash = jdbc.queryForObject("SELECT password_hash FROM accounts WHERE email = 'ana@x.com'", String.class);
        assertThat(hash).startsWith("$2");

        // A senha não sofre trim
        login("ana@x.com", "segredo").andExpect(status().isUnauthorized());
        login("ana@x.com", " segredo ").andExpect(status().isOk());

        assertThat(output).doesNotContain("segredo").doesNotContain(hash);
    }

    @Test
    void requestsHideThePasswordInToString() {
        assertThat(new RegisterRequest("ana", "ana@x.com", "segredo").toString()).doesNotContain("segredo");
        assertThat(new LoginRequest("ana@x.com", "segredo").toString()).doesNotContain("segredo");
    }

    @Test
    void emailIsUniqueIgnoringCase() throws Exception {
        register("Ana", "ana@x.com", "segredo").andExpect(status().isCreated());

        register("Outra", "ANA@x.com", "segredo").andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("Este email já está cadastrado"));
    }

    @ParameterizedTest
    @CsvSource({
            "' ab ', ana@x.com, segredo, username",
            "a\\u0000bc, ana@x.com, segredo, username",
            "a\\ud800bc, ana@x.com, segredo, username",
            "Ana, ana, segredo, email",
            "Ana, ana@x, segredo, email",
            "Ana, ana@.com, segredo, email",
            "Ana, ana@x., segredo, email",
            "Ana, a na@x.com, segredo, email",
            "Ana, a@na@x.com, segredo, email",
            "Ana, a\\u0000na@x.com, segredo, email",
            "Ana, ana@x.com, 12345, password"})
    void registerRejectsInvalidFields(String username, String email, String password, String field) throws Exception {
        expectInvalid(register(username, email, password), field);
    }

    @Test
    void registerRequiresEveryField() throws Exception {
        send("register", "{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields", aMapWithSize(3)));
    }

    @Test
    void registerRespectsTheColumnLimits() throws Exception {
        String domain = "@x.com";

        register("a".repeat(100), "a".repeat(254 - domain.length()) + domain, "segredo").andExpect(status().isCreated());
        expectInvalid(register("a".repeat(101), "bia@x.com", "segredo"), "username");
        expectInvalid(register("Bia", "a".repeat(255 - domain.length()) + domain, "segredo"), "email");
    }

    @Test
    void passwordLimitIsInBytes() throws Exception {
        register("Ana", "ascii@x.com", "a".repeat(72)).andExpect(status().isCreated());
        register("Ana", "acento@x.com", "é".repeat(36)).andExpect(status().isCreated());
        expectInvalid(register("Ana", "ana@x.com", "a".repeat(73)), "password");
        expectInvalid(register("Ana", "ana@x.com", "é".repeat(36) + "a"), "password");

        // O BCrypt sozinho ignoraria o byte 73 e aceitaria
        login("ascii@x.com", "a".repeat(73)).andExpect(status().isUnauthorized());
        login("ascii@x.com", "a".repeat(72)).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"ana@x.com", "  ANA@X.com "})
    void loginReturnsATokenThatIdentifiesTheAccount(String email) throws Exception {
        String id = JsonPath.read(body(register("Ana", "ana@x.com", "segredo")), "$.id");

        ResultActions response = login(email, "segredo").andExpect(status().isOk())
                .andExpect(jsonPath("$", aMapWithSize(2)))
                .andExpect(jsonPath("$.type").value("Bearer"));
        String token = JsonPath.read(body(response), "$.token");

        Jwt jwt = jwtDecoder.decode(token);
        assertThat(jwt.getSubject()).isEqualTo(id);
        assertThat(Duration.between(jwt.getIssuedAt(), jwt.getExpiresAt())).isEqualTo(Duration.ofHours(24));

        mvc.perform(get("/v1/api/auth/me").header("Authorization", "Bearer " + token)).andExpect(status().isOk())
                .andExpect(jsonPath("$", aMapWithSize(7)))
                .andExpect(jsonPath("$.has_password").value(true))
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.username").value("Ana"))
                .andExpect(jsonPath("$.email").value("ana@x.com"));
    }

    @Test
    void loginDoesNotRevealWhetherTheEmailExists() throws Exception {
        register("Ana", "ana@x.com", "segredo").andExpect(status().isCreated());

        for (String email : new String[]{"ana@x.com", "ninguem@x.com"}) {
            login(email, "errada").andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.message").value("Email ou senha inválidos"))
                    .andExpect(jsonPath("$.fields", aMapWithSize(0)));
        }
    }

    @Test
    void loginRequiresEmailAndPassword() throws Exception {
        send("login", "{}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fields", aMapWithSize(2)));
        expectInvalid(login("a\\u0000na@x.com", "segredo"), "email");
    }

    @Test
    void meRejectsMissingExpiredTamperedAndOrphanTokens() throws Exception {
        UUID id = insertAccount("ana@x.com");
        String valid = bearer(id);

        mvc.perform(get("/v1/api/auth/me").header("Authorization", valid)).andExpect(status().isOk());

        mvc.perform(get("/v1/api/auth/me")).andExpect(status().isUnauthorized());
        for (String token : new String[]{
                bearer(id, Instant.now().minusSeconds(3600)),
                valid.substring(0, valid.lastIndexOf('.') + 1) + "A".repeat(43),
                bearer(UUID.randomUUID())}) {
            mvc.perform(get("/v1/api/auth/me").header("Authorization", token)).andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.status").value(401))
                    .andExpect(jsonPath("$.message").value("Token ausente, inválido ou expirado"));
        }
    }

    @Test
    void loginAndRegisterShareTheLimitAndInvalidRequestsCount() throws Exception {
        for (int i = 0; i < 5; i++) {
            send("login", "{").andExpect(status().isBadRequest());
            send("register", "{}").andExpect(status().isBadRequest());
        }

        for (String route : new String[]{"login", "register"}) {
            String retryAfter = send(route, "{}").andExpect(status().isTooManyRequests())
                    .andExpect(header().exists("Retry-After"))
                    .andExpect(jsonPath("$.status").value(429))
                    .andReturn().getResponse().getHeader("Retry-After");
            assertThat(Integer.parseInt(retryAfter)).isBetween(1, 60);
        }
    }

    @Test
    void everyPublicRouteThatChecksSecretsIsLimited() throws Exception {
        String[] routes = {"login", "register", "password/forgot", "password/reset", "google/token"};
        for (int i = 0; i < 2; i++) {
            for (String route : routes) {
                send(route, "{}").andExpect(status().isBadRequest());
            }
        }

        for (String route : routes) {
            send(route, "{}").andExpect(status().isTooManyRequests());
        }
    }

    @Test
    void withoutConfigurationTheOptionsAreOffAndTheRoutesAnswer503() throws Exception {
        mvc.perform(get("/v1/api/auth/options")).andExpect(status().isOk())
                .andExpect(jsonPath("$", aMapWithSize(2)))
                .andExpect(jsonPath("$.google").value(false))
                .andExpect(jsonPath("$.password_recovery").value(false));

        String recovery = "A recuperação de senha não está disponível neste servidor";
        String google = "O login com o Google não está disponível neste servidor";
        expectUnavailable(send("password/forgot", "{\"email\": \"ana@x.com\"}"), recovery);
        expectUnavailable(send("password/reset", """
                {"email": "ana@x.com", "code": "12345678", "password": "segredo"}"""), recovery);
        expectUnavailable(send("google/token", "{\"code\": \"x\", \"code_verifier\": \"x\"}"), google);
        expectUnavailable(mvc.perform(get("/v1/api/auth/google/start?redirect_uri=nextserv://google&code_challenge=x")), google);
        expectUnavailable(mvc.perform(get("/v1/api/auth/google/callback")), google);
    }

    private static void expectUnavailable(ResultActions actions, String message) throws Exception {
        actions.andExpect(status().isServiceUnavailable()).andExpect(jsonPath("$.message").value(message));
    }

    private ResultActions register(String username, String email, String password) throws Exception {
        return send("register", """
                {"username": "%s", "email": "%s", "password": "%s"}""".formatted(username, email, password));
    }

    private ResultActions login(String email, String password) throws Exception {
        return send("login", """
                {"email": "%s", "password": "%s"}""".formatted(email, password));
    }

    private ResultActions send(String route, String json) throws Exception {
        return mvc.perform(post("/v1/api/auth/" + route).contentType(MediaType.APPLICATION_JSON).content(json)
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                }));
    }

    private static String body(ResultActions actions) throws Exception {
        return actions.andReturn().getResponse().getContentAsString();
    }

    private static void expectInvalid(ResultActions actions, String field) throws Exception {
        actions.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dados inválidos"))
                .andExpect(jsonPath("$.fields", aMapWithSize(1)))
                .andExpect(jsonPath("$.fields." + field).isString());
    }

}
