package com.unixforge.nextserv.establishment.service;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.establishment.OpeningPeriod;
import com.unixforge.nextserv.establishment.dto.EstablishmentResponse;
import com.unixforge.nextserv.establishment.model.Establishment;
import com.unixforge.nextserv.establishment.repository.EstablishmentRepository;
import com.unixforge.nextserv.establishment.repository.EstablishmentSearch;
import com.unixforge.nextserv.favorite.service.FavoriteService;
import com.unixforge.nextserv.shared.exception.BusinessException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EstablishmentService implements EstablishmentCatalog {

    private static final int MAX_SIZE = 50;

    private final EstablishmentSearch search;
    private final EstablishmentRepository repository;
    private final FavoriteService favoriteService;

    public record Page(long total, List<EstablishmentResponse> items) {}

    /** {@code favoritesOf} limita a busca aos favoritos dessa conta; nulo não filtra. */
    public Page search(String query, Double lat, Double lng, double[] bbox, UUID favoritesOf, int page, int size) {
        if ((lat == null) != (lng == null)) {
            throw new BusinessException("Informe lat e lng juntos");
        }

        List<UUID> favoriteIds = favoritesOf == null ? null : favoriteService.findEstablishmentIds(favoritesOf);
        EstablishmentSearch.Result result =
                search.search(query.strip(), lat, lng, bbox, favoriteIds, page, Math.min(size, MAX_SIZE));

        Map<UUID, Establishment> establishments = repository
                .findByIdIn(result.hits().stream().map(EstablishmentSearch.Hit::id).toList()).stream()
                .collect(Collectors.toMap(Establishment::getId, Function.identity()));

        return new Page(result.total(), result.hits().stream()
                .map(hit -> EstablishmentResponse.of(establishments.get(hit.id()), hit.tags(), hit.proximityMeters()))
                .toList());
    }

    /** Sem outros estabelecimentos para comparar nem localização: tags vazias e proximity_meters nulo. */
    public EstablishmentResponse findById(UUID id) {
        return repository.findById(id)
                .map(establishment -> EstablishmentResponse.of(establishment, List.of(), null))
                .orElseThrow(() -> new ResourceNotFoundException("Estabelecimento não encontrado"));
    }

    @Override
    public Optional<BookableService> findService(UUID serviceId) {
        return repository.findService(serviceId);
    }

    @Override
    public Optional<BookableService> findServiceForBooking(UUID serviceId) {
        repository.lockEstablishmentOf(serviceId);

        return repository.findService(serviceId);
    }

    @Override
    public List<EstablishmentSummary> findEstablishments(Collection<UUID> establishmentIds) {
        return repository.findEstablishments(establishmentIds);
    }

    @Override
    public List<OpeningPeriod> findOpeningPeriods(UUID establishmentId, LocalDate from, LocalDate to) {
        return repository.findOpeningPeriods(establishmentId, from, to);
    }

    @Override
    public void rate(UUID establishmentId, Integer previousStars, int stars) {
        if (previousStars == null) {
            repository.addRating(establishmentId, stars, 1);
        } else {
            repository.addRating(establishmentId, stars - previousStars, 0);
        }
    }

}
