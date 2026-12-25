package com.unixforge.nextserv.shared.security;

import java.util.Optional;
import java.util.UUID;

/** Versão dos tokens de cada conta. Interface porque quem conhece as contas é o módulo {@code auth}, que usa este. */
public interface TokenVersions {

    /** Claim do token de acesso com a versão da conta na hora da emissão. */
    String CLAIM = "ver";

    /** Vazio se a conta não existe. */
    Optional<Integer> findTokenVersion(UUID accountId);

}
