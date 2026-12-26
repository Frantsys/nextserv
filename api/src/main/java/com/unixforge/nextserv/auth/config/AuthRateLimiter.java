package com.unixforge.nextserv.auth.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Limita login, cadastro e recuperação de senha, somados, a {@value #MAX_ATTEMPTS} requisições por IP em qualquer intervalo de 1 minuto.
 * Usa o IP da conexão, nunca o X-Forwarded-For, que o cliente escreve como quiser.
 */
// shortcut: contagem na memória de uma só instância, trocar por armazenamento compartilhado ao rodar mais de uma
@Component
@RequiredArgsConstructor
class AuthRateLimiter implements HandlerInterceptor, WebMvcConfigurer {

    private static final String ME = "/v1/api/auth/me";
    static final int MAX_ATTEMPTS = 10;
    static final int MAX_IPS = 10_000;
    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final Clock clock;

    // Em ordem de uso: ao encher, sai o IP que está há mais tempo sem tentar
    private final Map<String, Deque<Instant>> attemptsByIp = new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Deque<Instant>> eldest) {
            return size() > MAX_IPS;
        }
    };

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/v1/api/auth/register", "/v1/api/auth/login",
                "/v1/api/auth/password/forgot", "/v1/api/auth/password/reset", "/v1/api/auth/google/token",
                ME);
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        // Em /me, só a exclusão confere a senha
        if (ME.equals(request.getRequestURI()) && !"DELETE".equals(request.getMethod())) {
            return true;
        }

        Duration wait = tryAcquire(request.getRemoteAddr());

        if (wait.isPositive()) {
            ErrorResponseException ex = new ErrorResponseException(HttpStatus.TOO_MANY_REQUESTS);
            // Arredonda para cima: quem espera esse tempo não é recusado de novo
            ex.getHeaders().set(HttpHeaders.RETRY_AFTER, String.valueOf(wait.plusNanos(999_999_999).toSeconds()));
            throw ex;
        }

        return true;
    }

    /** Registra a tentativa e devolve zero ou, se o limite foi atingido, quanto falta para liberar. */
    synchronized Duration tryAcquire(String ip) {
        Instant now = clock.instant();
        Deque<Instant> attempts = attemptsByIp.computeIfAbsent(ip, key -> new ArrayDeque<>(MAX_ATTEMPTS));

        while (!attempts.isEmpty() && !attempts.peekFirst().plus(WINDOW).isAfter(now)) {
            attempts.removeFirst();
        }

        if (attempts.size() >= MAX_ATTEMPTS) {
            return Duration.between(now, attempts.peekFirst().plus(WINDOW));
        }

        attempts.addLast(now);
        return Duration.ZERO;
    }

    synchronized int trackedIps() {
        return attemptsByIp.size();
    }

}
