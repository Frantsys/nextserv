package com.unixforge.nextserv.auth.controller;

import java.util.Map;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import com.unixforge.nextserv.auth.service.AccountService;
import com.unixforge.nextserv.auth.dto.UpdateAccountRequest;
import com.unixforge.nextserv.auth.dto.DeleteAccountRequest;
import com.unixforge.nextserv.auth.dto.AccountResponse;
import com.unixforge.nextserv.auth.dto.AuthOptionsResponse;
import com.unixforge.nextserv.auth.dto.ForgotPasswordRequest;
import com.unixforge.nextserv.auth.dto.GoogleTokenRequest;
import com.unixforge.nextserv.auth.dto.LoginRequest;
import com.unixforge.nextserv.auth.dto.RegisterRequest;
import com.unixforge.nextserv.auth.dto.ResetPasswordRequest;
import com.unixforge.nextserv.auth.dto.TokenResponse;
import com.unixforge.nextserv.auth.service.AuthService;
import com.unixforge.nextserv.auth.service.GoogleLoginService;
import com.unixforge.nextserv.auth.service.PasswordRecoveryService;
import com.unixforge.nextserv.shared.security.CurrentUserId;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api/auth")
@RequiredArgsConstructor
class AuthController {

    private final AuthService authService;
    private final AccountService accountService;
    private final PasswordRecoveryService passwordRecovery;
    private final GoogleLoginService googleLogin;

    /** O que este servidor tem configurado, para o app esconder o resto. */
    @GetMapping("/options")
    AuthOptionsResponse options() {
        return new AuthOptionsResponse(googleLogin.isAvailable(), passwordRecovery.isAvailable());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    AccountResponse register(@RequestBody @Valid RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    TokenResponse login(@RequestBody @Valid LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    AccountResponse me(@CurrentUserId UUID accountId) {
        return accountService.me(accountId);
    }

    @PatchMapping("/me")
    AccountResponse update(@CurrentUserId UUID accountId, @RequestBody @Valid UpdateAccountRequest request) {
        return accountService.update(accountId, request);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@CurrentUserId UUID accountId, @RequestBody DeleteAccountRequest request) {
        accountService.delete(accountId, request);
    }

    /** Tudo o que o app guarda da pessoa. */
    @GetMapping("/me/export")
    Map<String, Object> export(@CurrentUserId UUID accountId) {
        return accountService.export(accountId);
    }

    @PostMapping("/password/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    void forgotPassword(@RequestBody @Valid ForgotPasswordRequest request) {
        passwordRecovery.forgot(request.email());
    }

    @PostMapping("/password/reset")
    TokenResponse resetPassword(@RequestBody @Valid ResetPasswordRequest request) {
        return passwordRecovery.reset(request);
    }

    // As duas rotas seguintes são abertas pelo navegador da pessoa, não pelo app
    @GetMapping("/google/start")
    ResponseEntity<Void> googleStart(@RequestParam("redirect_uri") String redirectUri,
                                     @RequestParam("code_challenge") String codeChallenge) {
        return redirect(googleLogin.start(redirectUri, codeChallenge));
    }

    @GetMapping("/google/callback")
    ResponseEntity<Void> googleCallback(@RequestParam(required = false) String state,
                                        @RequestParam(required = false) String code,
                                        @RequestParam(required = false) String error) {
        return redirect(googleLogin.callback(state, code, error));
    }

    @PostMapping("/google/token")
    TokenResponse googleToken(@RequestBody @Valid GoogleTokenRequest request) {
        return googleLogin.token(request);
    }

    private static ResponseEntity<Void> redirect(URI location) {
        return ResponseEntity.status(HttpStatus.FOUND).location(location).build();
    }

}
