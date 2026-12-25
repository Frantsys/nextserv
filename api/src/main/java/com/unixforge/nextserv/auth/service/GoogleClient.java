package com.unixforge.nextserv.auth.service;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtAudienceValidator;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;

/** Conversa com o Google: endereço da tela de login, troca do código e validação do ID token. */
@Component
class GoogleClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(5);

    private final String clientId;
    private final String clientSecret;
    private final String callbackUri;
    private final String authorizationUri;
    private final String tokenUri;
    private final RestClient restClient;
    private final NimbusJwtDecoder idTokenDecoder;

    GoogleClient(@Value("${app.google.client-id}") String clientId,
                 @Value("${app.google.client-secret}") String clientSecret,
                 @Value("${app.public-url}") String publicUrl,
                 @Value("${app.google.authorization-uri}") String authorizationUri,
                 @Value("${app.google.token-uri}") String tokenUri,
                 @Value("${app.google.jwks-uri}") String jwksUri,
                 @Value("${app.google.issuer}") String issuer) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.callbackUri = StringUtils.trimTrailingCharacter(publicUrl, '/') + "/v1/api/auth/google/callback";
        this.authorizationUri = authorizationUri;
        this.tokenUri = tokenUri;

        JdkClientHttpRequestFactory http = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(TIMEOUT).build());
        http.setReadTimeout(TIMEOUT);
        this.restClient = RestClient.builder().requestFactory(http).build();
        this.idTokenDecoder = NimbusJwtDecoder.withJwkSetUri(jwksUri).restOperations(new RestTemplate(http)).build();
        this.idTokenDecoder.setJwtValidator(JwtValidators.createDefaultWithValidators(
                new JwtIssuerValidator(issuer), new JwtAudienceValidator(clientId)));
    }

    boolean isConfigured() {
        return StringUtils.hasText(clientId) && StringUtils.hasText(clientSecret);
    }

    URI authorizationUri(String state, String nonce) {
        return UriComponentsBuilder.fromUriString(authorizationUri)
                .queryParam("response_type", "code")
                .queryParam("client_id", "{clientId}")
                .queryParam("redirect_uri", "{callbackUri}")
                .queryParam("scope", "{scope}")
                .queryParam("state", "{state}")
                .queryParam("nonce", "{nonce}")
                .encode().buildAndExpand(clientId, callbackUri, "openid email profile", state, nonce).toUri();
    }

    /** Troca o código pelo ID token e só o devolve se for do Google, para este app, deste login e com email verificado. */
    Jwt exchange(String code, String nonce) {
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("grant_type", "authorization_code");
        form.add("code", code);
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("redirect_uri", callbackUri);

        Tokens tokens = restClient.post().uri(tokenUri)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form)
                .retrieve().body(Tokens.class);
        if (tokens == null || tokens.idToken() == null) {
            throw new BadJwtException("Resposta sem ID token");
        }

        Jwt idToken = idTokenDecoder.decode(tokens.idToken());
        if (!nonce.equals(idToken.getClaimAsString("nonce"))
                || !Boolean.TRUE.equals(idToken.getClaimAsBoolean("email_verified"))) {
            throw new BadJwtException("ID token de outro login ou sem email verificado");
        }

        return idToken;
    }

    private record Tokens(@JsonProperty("id_token") String idToken) {}

}
