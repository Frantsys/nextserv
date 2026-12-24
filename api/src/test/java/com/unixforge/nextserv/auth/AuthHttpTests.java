package com.unixforge.nextserv.auth;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.startsWith;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/** Pelo Tomcat de verdade, onde o IP vem da conexão. Um teste só, porque as requisições dividem o mesmo limite. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthHttpTests extends IntegrationTest {

    private static final String ACCOUNT = """
            {"username": "Ana", "email": "ana@x.com", "password": "segredo"}""";

    private final HttpClient client = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    @MockitoSpyBean
    private PasswordEncoder passwordEncoder;

    @Test
    void registerRaceLoginAndRateLimit() throws Exception {
        List<CompletableFuture<HttpResponse<String>>> race = Stream.of(1, 2)
                .map(attempt -> client.sendAsync(post("register", ACCOUNT, attempt), BodyHandlers.ofString())).toList();
        assertThat(race).extracting(response -> response.join().statusCode()).containsExactlyInAnyOrder(201, 409);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM accounts", Long.class)).isEqualTo(1);

        HttpResponse<String> duplicate = send(post("register", ACCOUNT, 3));
        assertThat(duplicate.statusCode()).isEqualTo(409);
        assertThat(duplicate.body()).contains("Este email já está cadastrado");

        HttpResponse<String> login = send(post("login", ACCOUNT, 4));
        assertThat(login.statusCode()).isEqualTo(200);
        String token = JsonPath.read(login.body(), "$.token");
        HttpResponse<String> me = send(HttpRequest.newBuilder(uri("me")).header("Authorization", "Bearer " + token).build());
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(me.body()).contains("ana@x.com");

        // Senha errada e email inexistente: a mesma resposta e o mesmo BCrypt, contra um hash de mesmo custo
        String wrongPassword = """
                {"email": "ana@x.com", "password": "errada"}""";
        assertThat(send(post("login", wrongPassword, 5)).statusCode()).isEqualTo(401);
        assertThat(send(post("login", wrongPassword.replace("ana", "ninguem"), 6)).statusCode()).isEqualTo(401);
        verify(passwordEncoder, times(2)).matches(eq("errada"), startsWith("$2a$10$"));

        for (int attempt = 7; attempt <= 10; attempt++) {
            assertThat(send(post("login", "{}", attempt)).statusCode()).isEqualTo(400);
        }
        HttpResponse<String> blocked = send(post("login", ACCOUNT, 11));
        assertThat(blocked.statusCode()).isEqualTo(429);
        assertThat(blocked.headers().firstValueAsLong("Retry-After").orElseThrow()).isBetween(1L, 60L);
    }

    // O X-Forwarded-For muda a cada tentativa e não pode driblar o limite
    private HttpRequest post(String route, String json, int attempt) {
        return HttpRequest.newBuilder(uri(route))
                .header("Content-Type", "application/json")
                .header("X-Forwarded-For", "203.0.113." + attempt)
                .POST(BodyPublishers.ofString(json)).build();
    }

    private HttpResponse<String> send(HttpRequest request) throws Exception {
        return client.send(request, BodyHandlers.ofString());
    }

    private URI uri(String route) {
        return URI.create("http://localhost:" + port + "/v1/api/auth/" + route);
    }

}
