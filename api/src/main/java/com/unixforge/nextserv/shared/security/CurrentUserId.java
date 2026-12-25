package com.unixforge.nextserv.shared.security;

import io.swagger.v3.oas.annotations.Parameter;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Id da conta logada (subject do token) em um parâmetro {@link java.util.UUID} de controller.
 * Em rota pública chamada sem token, o valor é {@code null}.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
@Parameter(hidden = true)
@AuthenticationPrincipal(expression = "#root instanceof T(org.springframework.security.oauth2.jwt.Jwt) ? T(java.util.UUID).fromString(subject) : null")
public @interface CurrentUserId {
}
