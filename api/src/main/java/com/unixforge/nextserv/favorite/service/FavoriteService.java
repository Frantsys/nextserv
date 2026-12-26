package com.unixforge.nextserv.favorite.service;

import com.unixforge.nextserv.shared.account.AccountData;
import java.util.Collection;
import com.unixforge.nextserv.favorite.repository.FavoriteRepository;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Favoritos de cada conta. Não depende do módulo {@code establishment}, que usa este na busca por favoritos:
 * a existência do estabelecimento é garantida pela chave estrangeira.
 */
@Service
@RequiredArgsConstructor
public class FavoriteService implements AccountData {

    private final FavoriteRepository repository;

    public List<UUID> findEstablishmentIds(UUID accountId) {
        return repository.findEstablishmentIds(accountId);
    }

    public void add(UUID accountId, UUID establishmentId) {
        try {
            repository.insert(accountId, establishmentId);
        } catch (DataIntegrityViolationException ex) {
            if (String.valueOf(ex.getMessage()).contains("fk_favorites_establishment")) {
                throw new ResourceNotFoundException("Estabelecimento não encontrado");
            }
            // Só resta a outra chave: token válido de uma conta que não existe mais
            throw new InvalidBearerTokenException("Conta inexistente", ex);
        }
    }

    public void remove(UUID accountId, UUID establishmentId) {
        repository.delete(accountId, establishmentId);
    }

    /** Para locais que saíram do ar. */
    public void removeEstablishments(Collection<UUID> establishmentIds) {
        repository.deleteOfEstablishments(establishmentIds);
    }

    @Override
    public void erase(UUID accountId) {
        repository.deleteOfAccount(accountId);
    }

}
