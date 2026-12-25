package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.GoogleTokenRequest;
import com.unixforge.nextserv.auth.dto.TokenResponse;
import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.auth.validation.Email;
import com.unixforge.nextserv.shared.exception.BusinessException;
import com.unixforge.nextserv.shared.exception.ServiceUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.NestedExceptionUtils;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.JwtTypeValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.util.UriComponentsBuilder;

import javax.crypto.SecretKey;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Login com o Google sem guardar nada entre as etapas: o {@code state} e o código entregue ao app são JWTs curtos,
 * cada um com o seu tipo no cabeçalho, para um não servir no lugar do outro nem no do token de acesso.
 */
// shortcut: por 1 minuto o código vale mais de uma vez, mas só para quem tem o code_verifier; guardar em tabela se precisar de uso único
@Slf4j
@Service
public class GoogleLoginService {

    private static final String STATE = "google-state";
    private static final String CODE = "google-code";
    private static final Duration STATE_VALIDITY = Duration.ofMinutes(10);
    private static final Duration CODE_VALIDITY = Duration.ofMinutes(1);

    private static final String APP_REDIRECT_URI = "nextserv://google";
    // SHA-256 em base64url sem padding
    private static final String CODE_CHALLENGE = "[A-Za-z0-9_-]{43}";

    private final GoogleClient google;
    private final AccountRepository accounts;
    private final AuthService authService;
    private final JwtEncoder jwtEncoder;
    private final Clock clock;
    private final JwtDecoder stateDecoder;
    private final JwtDecoder codeDecoder;
    private final Set<String> redirectUris;

    GoogleLoginService(GoogleClient google, AccountRepository accounts, AuthService authService, JwtEncoder jwtEncoder,
                       SecretKey serverKey, Clock clock, @Value("${app.cors.allowed-origins}") List<String> allowedOrigins) {
        this.google = google;
        this.accounts = accounts;
        this.authService = authService;
        this.jwtEncoder = jwtEncoder;
        this.clock = clock;
        this.stateDecoder = decoder(serverKey, new JwtTypeValidator(STATE));
        this.codeDecoder = decoder(serverKey, new DelegatingOAuth2TokenValidator<>(
                new JwtTypeValidator(CODE), new JwtTimestampValidator(Duration.ZERO)));
        this.redirectUris = Stream.concat(Stream.of(APP_REDIRECT_URI), allowedOrigins.stream()
                .map(origin -> StringUtils.trimTrailingCharacter(origin, '/') + "/google")).collect(Collectors.toSet());
    }

    public boolean isAvailable() {
        return google.isConfigured();
    }

    /** Endereço do Google para onde o navegador deve ir. */
    public URI start(String redirectUri, String codeChallenge) {
        requireAvailable();

        if (!redirectUris.contains(redirectUri) || !codeChallenge.matches(CODE_CHALLENGE)) {
            throw new BusinessException("Requisição inválida");
        }

        String nonce = UUID.randomUUID().toString();
        return google.authorizationUri(sign(STATE, STATE_VALIDITY,
                Map.of("redirect_uri", redirectUri, "code_challenge", codeChallenge, "nonce", nonce)), nonce);
    }

    /** Endereço do app para onde o navegador deve voltar, com o código ou o erro. */
    public URI callback(String state, String googleCode, String error) {
        requireAvailable();

        Jwt flow;
        try {
            flow = stateDecoder.decode(String.valueOf(state));
        } catch (JwtException ex) {
            // Sem um state válido não dá para saber para onde voltar
            throw new BusinessException("Login com o Google inválido. Volte ao aplicativo e tente novamente");
        }

        UriComponentsBuilder redirect = UriComponentsBuilder.fromUriString(flow.getClaimAsString("redirect_uri"));
        // Vencido, mas nosso: a pessoa demorou no Google e pode voltar ao app para tentar de novo
        if (flow.getExpiresAt() == null || flow.getExpiresAt().isBefore(clock.instant())) {
            return redirect.queryParam("error", "failed").build().toUri();
        }
        if (googleCode == null) {
            return redirect.queryParam("error", "access_denied".equals(error) ? error : "failed").build().toUri();
        }

        try {
            Account account = findOrCreate(google.exchange(googleCode, flow.getClaimAsString("nonce")));

            return redirect.queryParam("code", sign(CODE, CODE_VALIDITY, Map.of("sub", account.getId().toString(),
                    "code_challenge", flow.getClaimAsString("code_challenge")))).build().toUri();
        } catch (RuntimeException ex) {
            // Só o tipo do erro: a mensagem pode trazer dados da pessoa ou a resposta do Google
            log.warn("O login com o Google falhou: {}", NestedExceptionUtils.getMostSpecificCause(ex).getClass().getName());
            return redirect.queryParam("error", "failed").build().toUri();
        }
    }

    public TokenResponse token(GoogleTokenRequest request) {
        requireAvailable();

        Jwt code;
        try {
            code = codeDecoder.decode(request.code());
        } catch (JwtException ex) {
            throw loginFailed();
        }

        if (!MessageDigest.isEqual(challenge(request.codeVerifier()).getBytes(StandardCharsets.US_ASCII),
                code.getClaimAsString("code_challenge").getBytes(StandardCharsets.US_ASCII))) {
            throw loginFailed();
        }

        return accounts.findById(UUID.fromString(code.getSubject())).map(authService::issueToken)
                .orElseThrow(GoogleLoginService::loginFailed);
    }

    private Account findOrCreate(Jwt idToken) {
        String googleSub = idToken.getSubject();
        String email = Email.normalize(idToken.getClaimAsString("email"));

        return accounts.findByGoogleSub(googleSub).orElseGet(() -> {
            // Fora do Gmail e do Workspace (claim hd), o Google não garante que o email ainda é da pessoa:
            // serve para criar uma conta, mas não para entrar na que outra pessoa já tem
            boolean ownedByGoogle = email.endsWith("@gmail.com") || StringUtils.hasText(idToken.getClaimAsString("hd"));
            if (!ownedByGoogle || accounts.linkGoogle(email, googleSub) == 0) {
                try {
                    accounts.saveAndFlush(Account.fromGoogle(username(idToken.getClaimAsString("name")), email, googleSub));
                } catch (DataIntegrityViolationException ex) {
                    // Outro callback da mesma pessoa pode ter criado a conta agora; se não foi isso, a busca abaixo falha
                }
            }

            // Vazio quando a conta deste email já é de outra pessoa ou não pode ser ligada: entregá-la seria dar acesso a outra pessoa
            return accounts.findByGoogleSub(googleSub).orElseThrow(() -> new BadJwtException("Email de outra conta do Google"));
        });
    }

    /** O nome do Google dentro das regras de RegisterRequest. */
    private static String username(String name) {
        String username = name == null ? "" : Email.trim(
                name.substring(0, Math.min(name.length(), 100)).replaceAll("[\\p{Cc}\\p{Cs}]", ""));

        return username.length() < 3 ? "Cliente" : username;
    }

    private String sign(String type, Duration validity, Map<String, Object> claims) {
        JwtClaimsSet claimsSet = JwtClaimsSet.builder().claims(all -> all.putAll(claims))
                .expiresAt(clock.instant().plus(validity)).build();

        return jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).type(type).build(), claimsSet)).getTokenValue();
    }

    private static JwtDecoder decoder(SecretKey key, OAuth2TokenValidator<Jwt> validator) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        decoder.setJwtValidator(validator);
        return decoder;
    }

    private static String challenge(String codeVerifier) {
        try {
            return Base64.getUrlEncoder().withoutPadding().encodeToString(
                    MessageDigest.getInstance("SHA-256").digest(codeVerifier.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private void requireAvailable() {
        if (!isAvailable()) {
            throw new ServiceUnavailableException("O login com o Google não está disponível neste servidor");
        }
    }

    private static BadCredentialsException loginFailed() {
        return new BadCredentialsException("Não foi possível entrar com o Google");
    }

}
