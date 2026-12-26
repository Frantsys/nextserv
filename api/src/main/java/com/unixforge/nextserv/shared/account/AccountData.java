package com.unixforge.nextserv.shared.account;

import java.util.Map;
import java.util.UUID;

/** O que um módulo guarda de cada conta. O módulo {@code auth} reúne todos ao baixar os dados e ao excluir a conta. */
public interface AccountData {

    /** As seções do arquivo baixado pela pessoa. */
    default Map<String, Object> export(UUID accountId) {
        return Map.of();
    }

    /** Na transação de quem chama, com a conta travada. Depois disto, nada pode referenciar a conta. */
    default void erase(UUID accountId) {}

}
