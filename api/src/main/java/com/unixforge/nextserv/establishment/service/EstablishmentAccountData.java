package com.unixforge.nextserv.establishment.service;

import com.unixforge.nextserv.establishment.repository.EstablishmentRepository;
import com.unixforge.nextserv.favorite.service.FavoriteService;
import com.unixforge.nextserv.shared.account.AccountData;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.UUID;

/** Os locais cadastrados e os favoritos. Quem tira os locais do ar é o módulo {@code schedule}, que avisa os clientes. */
@Component
@RequiredArgsConstructor
class EstablishmentAccountData implements AccountData {

    private final MyEstablishmentService myEstablishments;
    private final EstablishmentRepository repository;
    private final FavoriteService favorites;

    @Override
    public Map<String, Object> export(UUID accountId) {
        return Map.of("places", myEstablishments.list(accountId),
                "favorites", repository.findEstablishments(favorites.findEstablishmentIds(accountId)));
    }

}
