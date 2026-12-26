package com.unixforge.nextserv.establishment.service;

import com.unixforge.nextserv.establishment.BookableService;
import com.unixforge.nextserv.establishment.EstablishmentCatalog;
import com.unixforge.nextserv.establishment.EstablishmentSummary;
import com.unixforge.nextserv.establishment.OpeningPeriod;
import com.unixforge.nextserv.establishment.dto.CategoryResponse;
import com.unixforge.nextserv.establishment.dto.EstablishmentDetailsResponse;
import com.unixforge.nextserv.establishment.dto.EstablishmentResponse;
import com.unixforge.nextserv.establishment.model.Establishment;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;
import com.unixforge.nextserv.establishment.repository.EstablishmentRepository;
import com.unixforge.nextserv.establishment.repository.EstablishmentSearch;
import com.unixforge.nextserv.establishment.repository.EstablishmentWriter;
import com.unixforge.nextserv.favorite.service.FavoriteService;
import com.unixforge.nextserv.shared.exception.BusinessException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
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
    private final EstablishmentWriter writer;
    private final FavoriteService favoriteService;
    private final Clock clock;

    public record Page(long total, List<EstablishmentResponse> items) {}

    /** O que a pessoa escolheu; nulo não filtra. */
    public record Filters(String category, boolean openNow, BigDecimal maxPrice, BigDecimal minRating, boolean byRating) {}

    /** {@code favoritesOf} limita a busca aos favoritos dessa conta; nulo não filtra. */
    public Page search(String query, Double lat, Double lng, double[] bbox, UUID favoritesOf, Filters filters, int page, int size) {
        if ((lat == null) != (lng == null)) {
            throw new BusinessException("Informe lat e lng juntos");
        }

        List<UUID> favoriteIds = favoritesOf == null ? null : favoriteService.findEstablishmentIds(favoritesOf);
        String category = filters.category() == null || filters.category().isBlank() ? null : filters.category().strip();
        EstablishmentSearch.Result result = search.search(query.strip(), lat, lng, bbox, favoriteIds,
                new EstablishmentSearch.Filters(category, filters.openNow() ? LocalDateTime.now(clock) : null,
                        filters.maxPrice(), filters.minRating()),
                filters.byRating(), page, Math.min(size, MAX_SIZE));

        Map<UUID, Establishment> establishments = repository
                .findByIdIn(result.hits().stream().map(EstablishmentSearch.Hit::id).toList()).stream()
                .collect(Collectors.toMap(Establishment::getId, Function.identity()));

        return new Page(result.total(), result.hits().stream()
                .map(hit -> EstablishmentResponse.of(establishments.get(hit.id()), hit.tags(), hit.proximityMeters()))
                .toList());
    }

    public List<CategoryResponse> categories() {
        return search.categories().stream()
                .map(category -> new CategoryResponse(category.name(), category.count()))
                .toList();
    }

    /** Sem outros estabelecimentos para comparar nem localização: tags vazias e proximity_meters nulo. */
    public EstablishmentDetailsResponse findById(UUID id) {
        return repository.findByIdAndRemovedAtIsNull(id)
                .map(establishment -> {
                    List<WeeklyPeriod> hours = writer.findOpeningHours(List.of(id)).getOrDefault(id, List.of());
                    return new EstablishmentDetailsResponse(EstablishmentResponse.of(establishment, List.of(), null),
                            establishment.getPhone(), establishment.getDescription(), hours, isOpen(hours, LocalDateTime.now(clock)));
                })
                .orElseThrow(() -> new ResourceNotFoundException("Estabelecimento não encontrado"));
    }

    /** Em HH:mm, a ordem do texto é a das horas. */
    private static boolean isOpen(List<WeeklyPeriod> hours, LocalDateTime now) {
        String time = now.format(DateTimeFormatter.ofPattern("HH:mm"));

        return hours.stream().anyMatch(period -> period.dayOfWeek() == now.getDayOfWeek().getValue()
                && period.opensAt().compareTo(time) <= 0 && period.closesAt().compareTo(time) > 0);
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
    public void lockForBooking(UUID establishmentId) {
        repository.lockForBooking(establishmentId);
    }

    @Override
    public List<UUID> removeAllOf(UUID ownerId) {
        List<UUID> ids = writer.removeAllOf(ownerId);
        favoriteService.removeEstablishments(ids);
        return ids;
    }

    @Override
    public boolean isOwner(UUID accountId, UUID establishmentId) {
        return repository.existsByIdAndOwnerId(establishmentId, accountId);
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
