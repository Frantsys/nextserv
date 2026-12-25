package com.unixforge.nextserv.auth;

import com.jayway.jsonpath.JsonPath;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.unixforge.nextserv.IntegrationTest;
import com.unixforge.nextserv.auth.dto.GoogleTokenRequest;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** O fluxo inteiro contra um Google falso, que responde pela troca do código e pelas chaves públicas. */
@TestPropertySource(properties = {
        "app.google.client-id=id-do-app", "app.google.client-secret=segredo-do-google", "app.public-url=https://api.example/"})
@ExtendWith(OutputCaptureExtension.class)
class GoogleLoginTests extends IntegrationTest {

    private static final String APP = "nextserv://google";
    // O par do exemplo da RFC 7636
    private static final String VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
    private static final String CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";

    private static final AtomicInteger NEXT_IP = new AtomicInteger();
    private static final RSAKey GOOGLE_KEY = rsaKey();
    private static final RSAKey OTHER_KEY = rsaKey();
    private static final HttpServer GOOGLE = startGoogle();
    private static final String ISSUER = "http://localhost:" + GOOGLE.getAddress().getPort();

    // O que o Google falso responde e o que ele recebeu
    private static volatile int tokenStatus;
    private static volatile String idToken;
    private static volatile String receivedForm;

    @Autowired
    private JwtEncoder jwtEncoder;

    @DynamicPropertySource
    static void googleProperties(DynamicPropertyRegistry registry) {
        registry.add("app.google.issuer", () -> ISSUER);
        registry.add("app.google.authorization-uri", () -> ISSUER + "/auth");
        registry.add("app.google.token-uri", () -> ISSUER + "/token");
        registry.add("app.google.jwks-uri", () -> ISSUER + "/certs");
    }

    @BeforeEach
    void setUp() {
        tokenStatus = 200;
        idToken = null;
        receivedForm = null;
    }

    @AfterAll
    static void stopGoogle() {
        GOOGLE.stop(0);
    }

    @ParameterizedTest
    @ValueSource(strings = {APP, WEB_ORIGIN + "/google"})
    void firstLoginCreatesTheAccountAndTheNextOnesReuseIt(String redirectUri) throws Exception {
        Map<String, String> google = start(redirectUri);
        assertThat(google).containsEntry("response_type", "code").containsEntry("client_id", "id-do-app")
                .containsEntry("redirect_uri", "https://api.example/v1/api/auth/google/callback")
                .containsEntry("scope", "openid email profile");

        idToken = sign(GOOGLE_KEY, claims(google.get("nonce")));
        String location = callback(google.get("state"));
        assertThat(location).startsWith(redirectUri + "?code=");
        assertThat(receivedForm).contains("grant_type=authorization_code", "code=codigo-do-google", "client_id=id-do-app",
                "client_secret=segredo-do-google", "redirect_uri=https%3A%2F%2Fapi.example%2Fv1%2Fapi%2Fauth%2Fgoogle%2Fcallback");

        String token = JsonPath.read(exchange(param(location, "code"), VERIFIER).andExpect(status().isOk())
                .andExpect(jsonPath("$", aMapWithSize(2))).andReturn().getResponse().getContentAsString(), "$.token");
        me(token).andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("Ana Lima")).andExpect(jsonPath("$.email").value("ana@x.com"));
        assertThat(jdbc.queryForMap("SELECT password_hash, email_verified, google_sub FROM accounts"))
                .containsEntry("password_hash", null).containsEntry("email_verified", true).containsEntry("google_sub", "sub-ana");

        // Quem identifica a pessoa é o sub: trocar de email no Google não cria outra conta
        login(claims -> claims.claim("email", "ana.nova@x.com"));
        assertThat(jdbc.queryForList("SELECT email FROM accounts", String.class)).containsExactly("ana@x.com");
    }

    @Test
    void accountWithVerifiedEmailIsLinkedAndKeepsPasswordAndTokens() throws Exception {
        UUID id = insertAccount("ana@x.com");
        jdbc.update("UPDATE accounts SET email_verified = true");

        me(login(claims -> claims.claim("email", "Ana@X.com"))).andExpect(jsonPath("$.id").value(id.toString()));

        assertThat(jdbc.queryForMap("SELECT password_hash, token_version, google_sub FROM accounts"))
                .containsEntry("password_hash", "hash").containsEntry("token_version", 0).containsEntry("google_sub", "sub-ana");
        mvc.perform(get("/v1/api/auth/me").header("Authorization", bearer(id))).andExpect(status().isOk());
    }

    @Test
    void accountWithUnverifiedEmailLosesPasswordAndTokensWhenLinked() throws Exception {
        UUID id = insertAccount("ana@x.com");
        String oldToken = bearer(id);
        mvc.perform(get("/v1/api/auth/me").header("Authorization", oldToken)).andExpect(status().isOk());

        me(login(claims -> { })).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id.toString()));

        assertThat(jdbc.queryForMap("SELECT password_hash, email_verified, google_sub FROM accounts"))
                .containsEntry("password_hash", null).containsEntry("email_verified", true).containsEntry("google_sub", "sub-ana");
        mvc.perform(get("/v1/api/auth/me").header("Authorization", oldToken)).andExpect(status().isUnauthorized());
    }

    @Test
    void anotherGoogleUserWithTheSameEmailDoesNotGetTheAccount() throws Exception {
        login(claims -> { });

        assertThat(callbackWith(GOOGLE_KEY, claims -> claims.subject("sub-outra"))).isEqualTo(APP + "?error=failed");
        assertThat(jdbc.queryForList("SELECT google_sub FROM accounts", String.class)).containsExactly("sub-ana");
    }

    @Test
    void emailOutsideGoogleDoesNotOpenAnExistingAccount() throws Exception {
        insertAccount("ana@x.com");
        jdbc.update("UPDATE accounts SET email_verified = true");

        assertThat(callbackWith(GOOGLE_KEY, claims -> claims.claim("hd", null))).isEqualTo(APP + "?error=failed");
        assertThat(jdbc.queryForMap("SELECT password_hash, google_sub FROM accounts"))
                .containsEntry("password_hash", "hash").containsEntry("google_sub", null);
    }

    @Test
    void expiredStateSendsThePersonBackToTheApp() throws Exception {
        String state = jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).type("google-state").build(),
                JwtClaimsSet.builder().claim("redirect_uri", APP).claim("code_challenge", CHALLENGE).claim("nonce", "n")
                        .expiresAt(Instant.now().minusSeconds(1)).build())).getTokenValue();

        assertThat(callback(state)).isEqualTo(APP + "?error=failed");
        assertThat(receivedForm).isNull();
    }

    @Test
    void simultaneousCallbacksCreateOneAccount() throws Exception {
        Map<String, String> google = start(APP);
        idToken = sign(GOOGLE_KEY, claims(google.get("nonce")));

        List<String> locations = Stream.of(1, 2, 3, 4).parallel().map(i -> {
            try {
                return callback(google.get("state"));
            } catch (Exception ex) {
                throw new IllegalStateException(ex);
            }
        }).toList();

        assertThat(locations).allMatch(location -> location.startsWith(APP + "?code="));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM accounts", Long.class)).isEqualTo(1);
    }

    @ParameterizedTest
    @CsvSource(nullValues = "null", value = {"null, Cliente", "Jô, Cliente", "' Ana\u0000 Lima ', Ana Lima"})
    void usernameFollowsTheRegisterRules(String name, String expected) throws Exception {
        me(login(claims -> claims.claim("name", name))).andExpect(jsonPath("$.username").value(expected));
    }

    @Test
    void longNamesAreCutWithoutBreakingACharacter() throws Exception {
        me(login(claims -> claims.claim("name", "a".repeat(99) + "😀😀")))
                .andExpect(jsonPath("$.username").value("a".repeat(99)));
    }

    @Test
    void invalidIdTokensAreRefused(CapturedOutput output) throws Exception {
        String wrongSignature = callbackWith(OTHER_KEY, claims -> { });
        String wrongAudience = callbackWith(GOOGLE_KEY, claims -> claims.audience("outro-app"));
        String wrongIssuer = callbackWith(GOOGLE_KEY, claims -> claims.issuer("https://outro.example"));
        String wrongNonce = callbackWith(GOOGLE_KEY, claims -> claims.claim("nonce", "outro"));
        String withoutNonce = callbackWith(GOOGLE_KEY, claims -> claims.claim("nonce", null));
        String expired = callbackWith(GOOGLE_KEY, claims -> claims.expirationTime(Date.from(Instant.now().minusSeconds(3600))));
        String unverified = callbackWith(GOOGLE_KEY, claims -> claims.claim("email_verified", false));

        assertThat(List.of(wrongSignature, wrongAudience, wrongIssuer, wrongNonce, withoutNonce, expired, unverified))
                .containsOnly(APP + "?error=failed");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM accounts", Long.class)).isZero();
        assertThat(output).contains("O login com o Google falhou").doesNotContain("ana@x.com")
                .doesNotContain("codigo-do-google").doesNotContain("segredo-do-google").doesNotContain(idToken);
    }

    @Test
    void googleErrorsSendThePersonBackToTheApp() throws Exception {
        tokenStatus = 400;
        assertThat(callbackWith(GOOGLE_KEY, claims -> { })).isEqualTo(APP + "?error=failed");

        String state = start(APP).get("state");
        assertThat(location("/callback?error=access_denied&state=" + state)).isEqualTo(APP + "?error=access_denied");
        assertThat(location("/callback?error=server_error&state=" + state)).isEqualTo(APP + "?error=failed");
        assertThat(location("/callback?state=" + state)).isEqualTo(APP + "?error=failed");
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://outro.example/google", "nextserv://outra", "nextserv://google/x", WEB_ORIGIN,
            WEB_ORIGIN + "/google/x", WEB_ORIGIN + "/google?x=1", WEB_ORIGIN + "@outro.example/google", ""})
    void otherRedirectsAreRefused(String redirectUri) throws Exception {
        mvc.perform(get("/v1/api/auth/google/start").param("redirect_uri", redirectUri).param("code_challenge", CHALLENGE))
                .andExpect(status().isBadRequest()).andExpect(header().doesNotExist("Location"));
    }

    @Test
    void startRequiresAnS256Challenge() throws Exception {
        for (String challenge : new String[]{"", VERIFIER + "=", "curto"}) {
            mvc.perform(get("/v1/api/auth/google/start").param("redirect_uri", APP).param("code_challenge", challenge))
                    .andExpect(status().isBadRequest());
        }
        mvc.perform(get("/v1/api/auth/google/start").param("redirect_uri", APP)).andExpect(status().isBadRequest());
    }

    @Test
    void stateCodeAndAccessTokenAreNotInterchangeable() throws Exception {
        Map<String, String> google = start(APP);
        String state = google.get("state");
        idToken = sign(GOOGLE_KEY, claims(google.get("nonce")));
        String code = param(callback(state), "code");
        String access = JsonPath.read(exchange(code, VERIFIER).andReturn().getResponse().getContentAsString(), "$.token");

        me(state).andExpect(status().isUnauthorized());
        me(code).andExpect(status().isUnauthorized());
        expectLoginFailed(exchange(state, VERIFIER));
        expectLoginFailed(exchange(access, VERIFIER));

        for (String wrong : new String[]{code, access, "lixo", ""}) {
            mvc.perform(get("/v1/api/auth/google/callback").param("state", wrong).param("code", "x"))
                    .andExpect(status().isBadRequest()).andExpect(header().doesNotExist("Location"));
        }
        mvc.perform(get("/v1/api/auth/google/callback")).andExpect(status().isBadRequest());
    }

    @Test
    void codeRequiresTheRightVerifierAndExpires() throws Exception {
        UUID id = insertAccount("ana@x.com");

        exchange(code(id, Instant.now().plusSeconds(30)), VERIFIER).andExpect(status().isOk());
        expectLoginFailed(exchange(code(id, Instant.now().plusSeconds(30)), VERIFIER + "x"));
        expectLoginFailed(exchange(code(id, Instant.now().minusSeconds(1)), VERIFIER));
        expectLoginFailed(exchange(code(UUID.randomUUID(), Instant.now().plusSeconds(30)), VERIFIER));
        expectLoginFailed(exchange("lixo", VERIFIER));
        send("{}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.code").isString()).andExpect(jsonPath("$.fields.code_verifier").isString());
    }

    @Test
    void optionsShowOnlyWhatIsConfigured() throws Exception {
        mvc.perform(get("/v1/api/auth/options")).andExpect(status().isOk())
                .andExpect(content().json("{\"google\": true, \"password_recovery\": false}"));
    }

    @Test
    void requestHidesTheCodeInToString() {
        assertThat(new GoogleTokenRequest("codigo", "segredo").toString()).doesNotContain("codigo").doesNotContain("segredo");
    }

    /** Ajuste nas claims de um ID token que, sem ele, seria válido. */
    private interface Claims {
        void change(JWTClaimsSet.Builder claims);
    }

    /** Os parâmetros com que a pessoa chega ao Google. */
    private Map<String, String> start(String redirectUri) throws Exception {
        String location = mvc.perform(get("/v1/api/auth/google/start").param("redirect_uri", redirectUri).param("code_challenge", CHALLENGE))
                .andExpect(status().isFound()).andReturn().getResponse().getHeader("Location");
        assertThat(location).startsWith(ISSUER + "/auth?");

        return UriComponentsBuilder.fromUriString(URLDecoder.decode(location, StandardCharsets.UTF_8))
                .build().getQueryParams().toSingleValueMap();
    }

    private String callback(String state) throws Exception {
        return location("/callback?code=codigo-do-google&state=" + state);
    }

    private String location(String path) throws Exception {
        return mvc.perform(get("/v1/api/auth/google" + path)).andExpect(status().isFound())
                .andReturn().getResponse().getHeader("Location");
    }

    private String callbackWith(RSAKey key, Claims change) throws Exception {
        Map<String, String> google = start(APP);
        JWTClaimsSet.Builder claims = claims(google.get("nonce"));
        change.change(claims);
        idToken = sign(key, claims);

        return callback(google.get("state"));
    }

    /** O login completo; devolve o token de acesso. */
    private String login(Claims change) throws Exception {
        return JsonPath.read(exchange(param(callbackWith(GOOGLE_KEY, change), "code"), VERIFIER).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.token");
    }

    private ResultActions exchange(String code, String verifier) throws Exception {
        return send("{\"code\": \"%s\", \"code_verifier\": \"%s\"}".formatted(code, verifier));
    }

    // Um IP por requisição: aqui o limite de tentativas por IP não interessa
    private ResultActions send(String json) throws Exception {
        return mvc.perform(post("/v1/api/auth/google/token").contentType(MediaType.APPLICATION_JSON).content(json)
                .with(request -> {
                    request.setRemoteAddr("10.0.0." + NEXT_IP.incrementAndGet());
                    return request;
                }));
    }

    private ResultActions me(String token) throws Exception {
        return mvc.perform(get("/v1/api/auth/me").header("Authorization", "Bearer " + token));
    }

    private static void expectLoginFailed(ResultActions actions) throws Exception {
        actions.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Não foi possível entrar com o Google"));
    }

    private static String param(String location, String name) {
        return UriComponentsBuilder.fromUriString(location).build().getQueryParams().getFirst(name);
    }

    /** Um código como o que a API entrega ao app. */
    private String code(UUID accountId, Instant expiresAt) {
        return jwtEncoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).type("google-code").build(),
                JwtClaimsSet.builder().subject(accountId.toString()).claim("code_challenge", CHALLENGE)
                        .expiresAt(expiresAt).build())).getTokenValue();
    }

    private static JWTClaimsSet.Builder claims(String nonce) {
        return new JWTClaimsSet.Builder().issuer(ISSUER).audience("id-do-app").subject("sub-ana")
                .issueTime(new Date()).expirationTime(Date.from(Instant.now().plusSeconds(3600)))
                .claim("nonce", nonce).claim("email", "ana@x.com").claim("email_verified", true).claim("name", "Ana Lima")
                .claim("hd", "x.com");
    }

    private static String sign(RSAKey key, JWTClaimsSet.Builder claims) throws JOSEException {
        SignedJWT jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(key.getKeyID()).build(), claims.build());
        jwt.sign(new RSASSASigner(key));
        return jwt.serialize();
    }

    private static RSAKey rsaKey() {
        try {
            // O mesmo id nas duas chaves: a errada tem de cair na assinatura, e não na procura da chave
            return new RSAKeyGenerator(2048).keyID("chave").generate();
        } catch (JOSEException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private static HttpServer startGoogle() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/certs", exchange -> respond(exchange, 200, new JWKSet(GOOGLE_KEY).toString()));
            server.createContext("/token", exchange -> {
                receivedForm = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
                respond(exchange, tokenStatus, "{\"access_token\": \"x\", \"id_token\": \"" + idToken + "\"}");
            });
            server.start();
            return server;
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }

    private static void respond(HttpExchange exchange, int status, String json) throws IOException {
        byte[] body = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, body.length);
        exchange.getResponseBody().write(body);
        exchange.close();
    }

}
