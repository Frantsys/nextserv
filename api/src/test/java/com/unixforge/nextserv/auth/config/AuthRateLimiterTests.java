package com.unixforge.nextserv.auth.config;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthRateLimiterTests {

    private static final Instant START = Instant.parse("2030-01-10T12:00:00Z");

    private final Clock clock = mock(Clock.class);
    private final AuthRateLimiter limiter = new AuthRateLimiter(clock);

    @BeforeEach
    void setUp() {
        at(0);
    }

    @Test
    void blocksTheEleventhAttemptOfTheSameIpUntilTheWindowPasses() {
        use("1.1.1.1", 10);

        at(20);
        assertThat(limiter.tryAcquire("1.1.1.1")).isEqualTo(Duration.ofSeconds(40));
        assertThat(limiter.tryAcquire("2.2.2.2")).isZero();

        at(60);
        assertThat(limiter.tryAcquire("1.1.1.1")).isZero();
    }

    @Test
    void neverAllowsMoreThanTheLimitInAnyMinute() {
        use("1.1.1.1", 1);
        at(59);
        use("1.1.1.1", 9);

        // Só a tentativa do segundo 0 venceu
        at(61);
        use("1.1.1.1", 1);
        assertThat(limiter.tryAcquire("1.1.1.1")).isEqualTo(Duration.ofSeconds(58));
    }

    @Test
    void capsTheNumberOfIpsDroppingTheLeastRecentlySeen() {
        use("bloqueado", 10);

        for (int i = 0; i < AuthRateLimiter.MAX_IPS * 2; i++) {
            use("ip-" + i, 1);
            if (i % 1000 == 0) {
                assertThat(limiter.tryAcquire("bloqueado")).isPositive();
            }
        }

        assertThat(limiter.trackedIps()).isEqualTo(AuthRateLimiter.MAX_IPS);
    }

    @Test
    void countsConcurrentAttemptsExactly() {
        long allowed = IntStream.range(0, 1000).parallel()
                .filter(i -> limiter.tryAcquire("1.1.1.1").isZero()).count();

        assertThat(allowed).isEqualTo(10);
    }

    private void at(int second) {
        when(clock.instant()).thenReturn(START.plusSeconds(second));
    }

    private void use(String ip, int times) {
        for (int i = 0; i < times; i++) {
            assertThat(limiter.tryAcquire(ip)).isZero();
        }
    }

}
