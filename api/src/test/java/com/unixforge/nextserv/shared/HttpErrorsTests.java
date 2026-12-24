package com.unixforge.nextserv.shared;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpRequest.BodyPublishers;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Pelo Tomcat de verdade: o MockMvc não lê parâmetros inválidos, não faz o despacho para /error nem trata multipart. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class HttpErrorsTests extends IntegrationTest {

    private final HttpClient client = HttpClient.newHttpClient();

    @LocalServerPort
    private int port;

    @ParameterizedTest
    @CsvSource({
            "GET, /v1/api/establishments?query=%E9, 400",
            "GET, /v1/api/establishments;x=1, 400",
            "GET, //v1/api/establishments, 400",
            "TRACE, /v1/api/establishments, 405"})
    void refusedRequestsAnswerInTheErrorFormat(String method, String path, int status) throws Exception {
        expectError(request(path).method(method, BodyPublishers.noBody()), status);
    }

    @Test
    void multipartIsNotAServerError() throws Exception {
        expectError(request("/v1/api/auth/login").header("Content-Type", "multipart/form-data")
                .POST(BodyPublishers.ofString("x")), 415);
    }

    @Test
    void hugeBodiesAreRefused() throws Exception {
        String body = """
                {"username": "Ana", "email": "ana@x.com", "password": "segredo", "extra": "%s"}""".formatted("a".repeat(1_000_000));

        expectError(request("/v1/api/auth/register").header("Content-Type", "application/json")
                .POST(BodyPublishers.ofString(body)), 400);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM accounts", Long.class)).isZero();
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).header("Accept", "text/html");
    }

    private void expectError(HttpRequest.Builder request, int status) throws Exception {
        HttpResponse<String> response = client.send(request.build(), BodyHandlers.ofString());

        assertThat(response.statusCode()).isEqualTo(status);
        Map<String, Object> body = JsonPath.read(response.body(), "$");
        assertThat(body).containsOnlyKeys("timestamp", "status", "error", "message", "fields").containsEntry("status", status);
    }

}
