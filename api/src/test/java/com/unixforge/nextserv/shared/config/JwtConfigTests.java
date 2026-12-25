package com.unixforge.nextserv.shared.config;

import com.unixforge.nextserv.shared.security.TokenVersions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.MutablePropertySources;
import org.springframework.core.env.PropertySource;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class JwtConfigTests {

    // Lê o application.properties real, para cobrir também o vínculo com a variável JWT_SECRET
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withInitializer(new ConfigDataApplicationContextInitializer())
            // O ambiente e o .env de quem roda o teste não podem interferir
            .withInitializer(context -> {
                MutablePropertySources sources = context.getEnvironment().getPropertySources();
                sources.stream().map(PropertySource::getName)
                        .filter(name -> name.equals("systemEnvironment") || name.contains(".env"))
                        .toList().forEach(sources::remove);
            })
            .withUserConfiguration(JwtConfig.class)
            .withBean(TokenVersions.class, () -> accountId -> Optional.empty());

    @ParameterizedTest
    @ValueSource(strings = {"", "segredo-curto-com-31-bytes-0000"})
    void doesNotStartWithoutAStrongSecret(String secret) {
        runner.withPropertyValues("JWT_SECRET=" + secret).run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause()
                    .hasMessage("JWT_SECRET deve ter pelo menos 32 bytes");
        });
    }

    @Test
    void doesNotStartWhenTheVariableIsMissing() {
        runner.run(context -> {
            assertThat(context).hasFailed();
            assertThat(context.getStartupFailure()).rootCause().hasMessageContaining("JWT_SECRET");
        });
    }

    @Test
    void startsWithThirtyTwoBytes() {
        runner.withPropertyValues("JWT_SECRET=" + "x".repeat(32)).run(context -> assertThat(context).hasNotFailed());
    }

}
