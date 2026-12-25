package com.unixforge.nextserv.auth;

import com.jayway.jsonpath.JsonPath;
import com.unixforge.nextserv.IntegrationTest;
import com.unixforge.nextserv.auth.dto.ResetPasswordRequest;
import com.unixforge.nextserv.auth.service.PasswordRecoveryService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.aMapWithSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@TestPropertySource(properties = "spring.mail.host=localhost")
@ExtendWith(OutputCaptureExtension.class)
class PasswordRecoveryTests extends IntegrationTest {

    private static final AtomicInteger NEXT_IP = new AtomicInteger();

    @MockitoBean
    private JavaMailSenderImpl mailSender;

    @Test
    void codeChangesThePasswordOnceAndDropsEveryOldToken(CapturedOutput output) throws Exception {
        send("register", """
                {"username": "Ana", "email": "ana@x.com", "password": "antiga"}""").andExpect(status().isCreated());
        String oldToken = token(login("ana@x.com", "antiga"));
        me(oldToken).andExpect(status().isOk());

        String code = requestCode("ana@x.com");
        assertThat(jdbc.queryForObject("SELECT reset_code_hash FROM accounts", String.class))
                .matches("[0-9a-f]{64}").doesNotContain(code);

        String newToken = token(reset(" ANA@x.com ", code, "nova-senha").andExpect(status().isOk())
                .andExpect(jsonPath("$", aMapWithSize(2))).andExpect(jsonPath("$.type").value("Bearer")));

        me(newToken).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("ana@x.com"));
        me(oldToken).andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Token ausente, inválido ou expirado"));
        login("ana@x.com", "antiga").andExpect(status().isUnauthorized());
        me(token(login("ana@x.com", "nova-senha"))).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT email_verified FROM accounts", Boolean.class)).isTrue();

        expectInvalidCode(reset("ana@x.com", code, "outra-senha"));
        assertThat(output).doesNotContain(code).doesNotContain("nova-senha");
    }

    @Test
    void emailCarriesOnlyTheCodeAndGoesToTheAccount() throws Exception {
        insertAccount("ana@x.com");

        String code = requestCode("ANA@x.com");

        SimpleMailMessage email = lastEmail(1);
        assertThat(email.getTo()).containsExactly("ana@x.com");
        assertThat(email.getSubject()).isEqualTo("Código para trocar sua senha do NextServ").doesNotContain(code);
        assertThat(email.getText()).contains(code, "15 minutos");
    }

    @Test
    void forgotAnswersTheSameWithoutAccountAndDoesNotWaitForTheEmail() throws Exception {
        insertAccount("ana@x.com");
        CountDownLatch release = new CountDownLatch(1);
        doAnswer(invocation -> {
            release.await();
            return null;
        }).when(mailSender).send(any(SimpleMailMessage.class));

        try {
            for (String email : new String[]{"ninguem@x.com", "ana@x.com"}) {
                forgot(email).andExpect(status().isAccepted()).andExpect(content().string(""));
            }
            // Só um envio, ainda parado: as duas respostas saíram sem ele
            verify(mailSender, after(1000).times(1)).send(any(SimpleMailMessage.class));
        } finally {
            release.countDown();
        }
    }

    @Test
    void smtpWithPasswordRequiresTls() {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setUsername("usuario");
        new PasswordRecoveryService(null, null, null, null, null, sender, "smtp.example", "nextserv@example");

        assertThat(sender.getJavaMailProperties()).containsEntry("mail.smtp.starttls.required", "true");
    }

    @Test
    void forgotRequiresAValidEmail() throws Exception {
        for (String json : new String[]{"{}", "{\"email\": \"ana\"}", "{\"email\": \"a<vitima@x.com>\"}"}) {
            send("password/forgot", json).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields.email").value("Informe um email válido."));
        }
    }

    @Test
    void sendsAtMostOneEmailPerMinuteAndTheNewCodeReplacesTheOld() throws Exception {
        insertAccount("ana@x.com");
        String first = requestCode("ana@x.com");

        forgot("ana@x.com").andExpect(status().isAccepted());
        verify(mailSender, after(1000).times(1)).send(any(SimpleMailMessage.class));

        age("61 seconds");
        forgot("ana@x.com").andExpect(status().isAccepted());
        String second = code(lastEmail(2));

        if (!first.equals(second)) {
            expectInvalidCode(reset("ana@x.com", first, "nova-senha"));
        }
        reset("ana@x.com", second, "nova-senha").andExpect(status().isOk());

        // Usar o código não libera outro email antes de 1 minuto
        forgot("ana@x.com").andExpect(status().isAccepted());
        verify(mailSender, after(1000).times(2)).send(any(SimpleMailMessage.class));
    }

    @Test
    void theFifthAttemptStillWorksAndTheSixthDoesNot() throws Exception {
        insertAccount("ana@x.com");
        insertAccount("bia@x.com");
        String ana = requestCode("ana@x.com");
        forgot("bia@x.com").andExpect(status().isAccepted());
        String bia = code(lastEmail(2));

        fail("ana@x.com", ana, 4);
        reset("ana@x.com", ana, "nova-senha").andExpect(status().isOk());

        fail("bia@x.com", bia, 5);
        expectInvalidCode(reset("bia@x.com", bia, "nova-senha"));
    }

    @Test
    void simultaneousAttemptsRespectTheLimitAndTheCodeIsUsedOnce() throws Exception {
        insertAccount("ana@x.com");
        String code = requestCode("ana@x.com");

        List<Integer> statuses = IntStream.range(0, 4).parallel().mapToObj(i -> statusOfReset(code)).toList();
        assertThat(statuses).containsOnlyOnce(200).containsOnly(200, 400);

        age("61 seconds");
        forgot("ana@x.com").andExpect(status().isAccepted());
        String wrong = other(code(lastEmail(2)));
        assertThat(IntStream.range(0, 12).parallel().mapToObj(i -> statusOfReset(wrong)).toList()).containsOnly(400);
        assertThat(jdbc.queryForObject("SELECT reset_code_attempts FROM accounts", Integer.class)).isEqualTo(5);
    }

    @Test
    void expiredCodesAndUnknownAccountsAnswerLikeAWrongCode() throws Exception {
        insertAccount("ana@x.com");
        expectInvalidCode(reset("ana@x.com", "12345678", "nova-senha"));

        String code = requestCode("ana@x.com");
        age("15 minutes");

        expectInvalidCode(reset("ana@x.com", code, "nova-senha"));
        expectInvalidCode(reset("ninguem@x.com", code, "nova-senha"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"1234567", "123456789", "1234567a", "١٢٣٤٥٦٧٨"})
    void malformedCodesAreInvalid(String code) throws Exception {
        expectInvalidCode(reset("ana@x.com", code, "nova-senha"));
    }

    @Test
    void newPasswordFollowsTheRegisterRulesWithoutSpendingAnAttempt() throws Exception {
        insertAccount("ana@x.com");
        String code = requestCode("ana@x.com");

        for (String password : new String[]{"12345", "a".repeat(73)}) {
            reset("ana@x.com", code, password).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.fields", aMapWithSize(1))).andExpect(jsonPath("$.fields.password").isString());
        }
        assertThat(jdbc.queryForObject("SELECT reset_code_attempts FROM accounts", Integer.class)).isZero();
    }

    @Test
    void emailFailureOnlyGoesToTheLogWithoutPersonalData(CapturedOutput output) throws Exception {
        insertAccount("ana@x.com");
        doThrow(new MailSendException("550 <ana@x.com> recusado")).when(mailSender).send(any(SimpleMailMessage.class));

        String code = requestCode("ana@x.com");

        verify(mailSender, after(500).times(1)).send(any(SimpleMailMessage.class));
        assertThat(output).contains("O código de recuperação de senha não foi enviado: " + MailSendException.class.getName())
                .doesNotContain("ana@x.com").doesNotContain(code);
    }

    @Test
    void optionsShowOnlyWhatIsConfigured() throws Exception {
        mvc.perform(get("/v1/api/auth/options")).andExpect(status().isOk())
                .andExpect(content().json("{\"google\": false, \"password_recovery\": true}"));
    }

    @Test
    void requestHidesTheCodeAndThePasswordInToString() {
        assertThat(new ResetPasswordRequest("ana@x.com", "12345678", "segredo").toString())
                .doesNotContain("12345678").doesNotContain("segredo");
    }

    /** Pede o primeiro código do teste e o lê do email. */
    private String requestCode(String email) throws Exception {
        forgot(email).andExpect(status().isAccepted());
        return code(lastEmail(1));
    }

    private SimpleMailMessage lastEmail(int total) {
        ArgumentCaptor<SimpleMailMessage> emails = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, timeout(10_000).times(total)).send(emails.capture());
        return emails.getValue();
    }

    private static String code(SimpleMailMessage email) {
        Matcher matcher = Pattern.compile("\\b\\d{8}\\b").matcher(email.getText());
        assertThat(matcher.find()).isTrue();
        return matcher.group();
    }

    private static String other(String code) {
        return code.equals("00000000") ? "00000001" : "00000000";
    }

    /** Envelhece o último código enviado. */
    private void age(String interval) {
        jdbc.update("UPDATE accounts SET reset_code_sent_at = reset_code_sent_at - CAST(? AS interval)", interval);
    }

    private void fail(String email, String code, int times) throws Exception {
        for (int i = 0; i < times; i++) {
            expectInvalidCode(reset(email, other(code), "nova-senha"));
        }
    }

    private int statusOfReset(String code) {
        try {
            return reset("ana@x.com", code, "nova-senha").andReturn().getResponse().getStatus();
        } catch (Exception ex) {
            throw new IllegalStateException(ex);
        }
    }

    private ResultActions forgot(String email) throws Exception {
        return send("password/forgot", "{\"email\": \"%s\"}".formatted(email));
    }

    private ResultActions reset(String email, String code, String password) throws Exception {
        return send("password/reset", """
                {"email": "%s", "code": "%s", "password": "%s"}""".formatted(email, code, password));
    }

    private ResultActions login(String email, String password) throws Exception {
        return send("login", """
                {"email": "%s", "password": "%s"}""".formatted(email, password));
    }

    private ResultActions me(String token) throws Exception {
        return mvc.perform(get("/v1/api/auth/me").header("Authorization", "Bearer " + token));
    }

    // Um IP por requisição: aqui o limite de tentativas por IP não interessa
    private ResultActions send(String route, String json) throws Exception {
        return mvc.perform(post("/v1/api/auth/" + route).contentType(MediaType.APPLICATION_JSON).content(json)
                .with(request -> {
                    request.setRemoteAddr("10.0.0." + NEXT_IP.incrementAndGet());
                    return request;
                }));
    }

    private static String token(ResultActions actions) throws Exception {
        return JsonPath.read(actions.andReturn().getResponse().getContentAsString(), "$.token");
    }

    private static void expectInvalidCode(ResultActions actions) throws Exception {
        actions.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dados inválidos"))
                .andExpect(jsonPath("$.fields", aMapWithSize(1)))
                .andExpect(jsonPath("$.fields.code").value("Código inválido ou expirado."));
    }

}
