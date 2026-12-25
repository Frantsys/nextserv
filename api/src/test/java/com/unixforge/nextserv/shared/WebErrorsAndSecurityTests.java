package com.unixforge.nextserv.shared;

import com.unixforge.nextserv.IntegrationTest;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import com.unixforge.nextserv.shared.security.TokenVersions;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.Valid;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.ErrorResponseException;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Base64;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(WebErrorsAndSecurityTests.ProbeController.class)
class WebErrorsAndSecurityTests extends IntegrationTest {

    // Rotas só de teste, para exercitar erros e segurança sem depender dos módulos de negócio
    @RestController
    static class ProbeController {

        record Body(@NotBlank(message = "Informe o nome") String name) {}

        @GetMapping("/probe/me")
        String me(@CurrentUserId UUID userId) {
            return String.valueOf(userId);
        }

        // Sob /swagger-ui/** só para ser pública
        @GetMapping("/swagger-ui/probe")
        String publicMe(@CurrentUserId UUID userId) {
            return String.valueOf(userId);
        }

        @GetMapping("/probe/{id}")
        void params(@PathVariable UUID id, @RequestParam LocalDate day, @RequestParam(defaultValue = "1") @Min(value = 1, message = "Mínimo 1") int size) {
        }

        @PostMapping("/probe")
        void body(@RequestBody @Valid Body body) {
        }

        @GetMapping("/probe/boom")
        void boom() {
            throw new IllegalStateException("detalhe-interno");
        }

        // O MockMvc não passa pelo Tomcat, que lança isto ao ler um parâmetro como ?query=%E9
        @GetMapping("/probe/undecodable")
        void undecodable() {
            throw new InvalidParameterException("Character decoding failed");
        }

        @GetMapping("/probe/limited")
        void limited() {
            ErrorResponseException ex = new ErrorResponseException(HttpStatus.TOO_MANY_REQUESTS);
            ex.getHeaders().set("Retry-After", "30");
            throw ex;
        }

    }

    private UUID user;

    @Autowired
    private JwtEncoder jwtEncoder;

    @BeforeEach
    void setUp() {
        user = insertAccount("ana@x.com");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/v1/api/auth/me", "/v1/api/favorites", "/v1/api/schedules", "/actuator/env", "/qualquer"})
    void protectedRoutesAnswer401AsJson(String path) throws Exception {
        expectError(mvc.perform(get(path).accept(MediaType.TEXT_HTML)), 401, "Token ausente, inválido ou expirado")
                .andExpect(header().string("WWW-Authenticate", startsWith("Bearer")));
    }

    @Test
    void writingToEstablishmentsIsNotPublic() throws Exception {
        expectError(mvc.perform(post("/v1/api/establishments")), 401, "Token ausente, inválido ou expirado");
    }

    @ParameterizedTest
    @CsvSource({
            "GET, /v1/api/establishments", "GET, /v1/api/establishments/1", "GET, /v1/api/establishments/1/availability",
            "POST, /v1/api/auth/register", "POST, /v1/api/auth/login", "GET, /v1/api/auth/options",
            "POST, /v1/api/auth/password/forgot", "POST, /v1/api/auth/password/reset",
            "GET, /v1/api/auth/google/start", "GET, /v1/api/auth/google/callback", "POST, /v1/api/auth/google/token"})
    void publicRoutesPassWithoutToken(String method, String path) throws Exception {
        mvc.perform(request(method, URI.create(path)))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403, 500));
    }

    @Test
    void swaggerAndHealthArePublicAndHealthHidesDetails() throws Exception {
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isOk())
                .andExpect(content().string(not(containsString("userId"))))
                .andExpect(jsonPath("$.components.securitySchemes.token.scheme").value("bearer"))
                .andExpect(jsonPath("$.security[0].token").exists())
                .andExpect(jsonPath("$.paths['/error']").doesNotExist());
        mvc.perform(get("/actuator/health")).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist());
    }

    @Test
    void currentUserIdComesFromTheToken() throws Exception {
        mvc.perform(authorized(get("/probe/me"))).andExpect(status().isOk()).andExpect(content().string(user.toString()));
        mvc.perform(authorized(get("/swagger-ui/probe"))).andExpect(content().string(user.toString()));
        mvc.perform(get("/swagger-ui/probe")).andExpect(status().isOk()).andExpect(content().string("null"));
    }

    @Test
    void invalidTokensAnswer401EvenOnPublicRoutes() throws Exception {
        String expired = bearer(user, Instant.now().minusSeconds(3600));
        String valid = bearer(user);
        String tampered = valid.substring(0, valid.lastIndexOf('.') + 1) + "A".repeat(43);

        String none = "Bearer " + base64("{\"alg\":\"none\"}") + "." + valid.split("\\.")[1] + ".";
        SecretKey otherKey = new SecretKeySpec(new byte[32], "HmacSHA256");
        String otherSignature = sign(NimbusJwtEncoder.withSecretKey(otherKey).build(), user.toString());
        String notUuid = sign(jwtEncoder, "admin");
        String withoutVersion = "Bearer " + jwtEncoder.encode(JwtEncoderParameters.from(JwtClaimsSet.builder()
                .subject(user.toString()).expiresAt(Instant.now().plusSeconds(3600)).build())).getTokenValue();
        String unknownAccount = bearer(UUID.randomUUID());

        for (String token : new String[]{expired, tampered, none, otherSignature, notUuid, withoutVersion, unknownAccount, "Bearer lixo"}) {
            for (String path : new String[]{"/probe/me", "/v1/api/establishments"}) {
                expectError(mvc.perform(get(path).header("Authorization", token)), 401, "Token ausente, inválido ou expirado");
            }
        }
    }

    @Test
    void invalidParametersAnswer400WithTheField() throws Exception {
        expectError(mvc.perform(authorized(get("/probe/1?day=2030-01-01"))), 400, "Requisição inválida")
                .andExpect(jsonPath("$.fields.id").value("Valor inválido"));
        expectError(mvc.perform(authorized(get("/probe/" + user + "?day=ontem"))), 400, "Requisição inválida")
                .andExpect(jsonPath("$.fields.day").value("Valor inválido"));
        expectError(mvc.perform(authorized(get("/probe/" + user))), 400, "Requisição inválida")
                .andExpect(jsonPath("$.fields.day").value("Parâmetro obrigatório"));
        expectError(mvc.perform(authorized(get("/probe/" + user + "?day=2030-01-01&size=0"))), 400, "Requisição inválida")
                .andExpect(jsonPath("$.fields.size").value("Mínimo 1"));
    }

    @Test
    void undecodableParametersAnswer400() throws Exception {
        expectError(mvc.perform(authorized(get("/probe/undecodable"))), 400, "Requisição inválida");
    }

    @Test
    void invalidBodiesAnswer400() throws Exception {
        expectError(mvc.perform(authorized(post("/probe")).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" \"}")),
                400, "Dados inválidos").andExpect(jsonPath("$.fields.name").value("Informe o nome"));
        expectError(mvc.perform(authorized(post("/probe")).contentType(MediaType.APPLICATION_JSON).content("{")),
                400, "Requisição inválida");
        expectError(mvc.perform(authorized(post("/probe")).contentType(MediaType.TEXT_PLAIN).content("x")),
                415, "Formato de conteúdo não suportado");
    }

    @Test
    void unknownRouteAndMethodAnswerJson() throws Exception {
        expectError(mvc.perform(authorized(get("/nada"))), 404, "Rota não encontrada");
        expectError(mvc.perform(authorized(delete("/probe"))), 405, "Método não permitido para esta rota")
                .andExpect(header().string("Allow", "POST"));
    }

    @Test
    void tooManyRequestsKeepsRetryAfter() throws Exception {
        expectError(mvc.perform(authorized(get("/probe/limited"))), 429, "Muitas tentativas. Tente novamente mais tarde")
                .andExpect(header().string("Retry-After", "30"));
    }

    @Test
    void unexpectedErrorsDoNotLeakDetails() throws Exception {
        expectError(mvc.perform(authorized(get("/probe/boom"))), 500, "Erro interno do servidor")
                .andExpect(content().string(not(containsString("detalhe-interno"))));
    }

    @ParameterizedTest
    @ValueSource(strings = {"GET", "POST", "PUT", "DELETE"})
    void preflightPassesWithoutToken(String method) throws Exception {
        for (String origin : new String[]{WEB_ORIGIN, "http://localhost:8081"}) {
            mvc.perform(preflight(origin, method)).andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin))
                    .andExpect(header().string("Access-Control-Allow-Methods", containsString(method)))
                    .andExpect(header().string("Access-Control-Allow-Headers", "authorization, content-type"))
                    .andExpect(header().doesNotExist("Access-Control-Allow-Credentials"));
        }
    }

    @Test
    void otherOriginsAreRefused() throws Exception {
        String other = "https://outro.example";

        mvc.perform(preflight(other, "GET")).andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
        mvc.perform(authorized(get("/probe/me")).header("Origin", other)).andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void responsesAndErrorsCarryCorsHeaders() throws Exception {
        expectCors(get("/probe/me"), 401);
        expectCors(get("/probe/me").header("Authorization", "Bearer lixo"), 401);
        expectCors(authorized(get("/probe/me")), 200);
        expectCors(authorized(get("/probe/1?day=2030-01-01")), 400);
        expectCors(authorized(get("/nada")), 404);
        expectCors(authorized(get("/probe/limited")), 429);
        expectCors(authorized(get("/probe/boom")), 500);
    }

    private static MockHttpServletRequestBuilder preflight(String origin, String method) {
        return options("/v1/api/favorites").header("Origin", origin)
                .header("Access-Control-Request-Method", method)
                .header("Access-Control-Request-Headers", "authorization, content-type");
    }

    private void expectCors(MockHttpServletRequestBuilder request, int status) throws Exception {
        mvc.perform(request.header("Origin", WEB_ORIGIN)).andExpect(status().is(status))
                .andExpect(header().string("Access-Control-Allow-Origin", WEB_ORIGIN))
                .andExpect(header().string("Access-Control-Expose-Headers", "X-Total-Count, Retry-After"));
    }

    private static String base64(String text) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(text.getBytes(StandardCharsets.UTF_8));
    }

    private static String sign(JwtEncoder encoder, String subject) {
        JwtClaimsSet claims = JwtClaimsSet.builder().subject(subject).expiresAt(Instant.now().plusSeconds(3600))
                .claim(TokenVersions.CLAIM, 0).build();

        return "Bearer " + encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }

    private MockHttpServletRequestBuilder authorized(MockHttpServletRequestBuilder request) {
        return request.header("Authorization", bearer(user));
    }

    private static ResultActions expectError(ResultActions actions, int status, String message) throws Exception {
        return actions.andExpect(status().is(status))
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.timestamp").isString())
                .andExpect(jsonPath("$.status").value(status))
                .andExpect(jsonPath("$.error").isString())
                .andExpect(jsonPath("$.message").value(message))
                .andExpect(jsonPath("$.fields").isMap());
    }

}
