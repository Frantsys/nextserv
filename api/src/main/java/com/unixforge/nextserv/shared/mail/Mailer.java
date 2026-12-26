package com.unixforge.nextserv.shared.mail;

import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

/** Os emails do app. */
@Slf4j
@Component
public class Mailer {

    // Poucos envios por vez e fila com limite: SMTP lento não pode tomar as conexões do banco nem a memória
    private final ExecutorService executor = new ThreadPoolExecutor(4, 4, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(100));
    private final JavaMailSenderImpl sender;
    private final String from;
    private final boolean available;

    public Mailer(JavaMailSenderImpl sender, @Value("${spring.mail.host}") String host, @Value("${app.mail.from}") String from) {
        this.sender = sender;
        this.from = from;
        this.available = StringUtils.hasText(host);

        // Servidor com senha: sem TLS, ela e o conteúdo dos emails passariam abertos pela rede
        if (StringUtils.hasText(sender.getUsername())) {
            sender.getJavaMailProperties().put("mail.smtp.starttls.required", "true");
        }
    }

    /** Falso se o servidor de email não está configurado. */
    public boolean isAvailable() {
        return available;
    }

    /** Põe {@code task}, que procura os dados e envia, na fila. {@code what} identifica o email no log. */
    public void later(String what, Runnable task) {
        try {
            executor.execute(() -> attempt(what, task));
        } catch (RejectedExecutionException ex) {
            log.error("{} não foi enviado: fila de emails cheia", what);
        }
    }

    /** Falso se {@code task} falhou. */
    public boolean attempt(String what, Runnable task) {
        try {
            task.run();
            return true;
        } catch (RuntimeException ex) {
            // Só o tipo do erro: a mensagem pode trazer o email
            log.error("{} não foi enviado: {}", what, NestedExceptionUtils.getMostSpecificCause(ex).getClass().getName());
            return false;
        }
    }

    public void send(String to, String subject, String text) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        sender.send(message);
    }

    /** Ao desligar, espera os emails que já foram prometidos. */
    @PreDestroy
    void close() throws InterruptedException {
        executor.shutdown();
        executor.awaitTermination(10, TimeUnit.SECONDS);
    }

}
