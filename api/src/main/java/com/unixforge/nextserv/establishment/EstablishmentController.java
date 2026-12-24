package com.unixforge.nextserv.establishment;

import com.unixforge.nextserv.favorite.FavoriteService;
import com.unixforge.nextserv.shared.BusinessException;
import com.unixforge.nextserv.shared.CurrentUserId;
import com.unixforge.nextserv.shared.ResourceNotFoundException;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/v1/api/establishments")
@RequiredArgsConstructor
class EstablishmentController {

    private static final int MAX_SIZE = 50;

    private final EstablishmentSearch search;
    private final EstablishmentRepository repository;
    private final FavoriteService favoriteService;

    @GetMapping
    ResponseEntity<List<EstablishmentResponse>> search(
            // O PostgreSQL não aceita o caractere nulo em texto
            @RequestParam(defaultValue = "") @Pattern(regexp = "[^\\x00]*", message = "Texto inválido") String query,
            @RequestParam(required = false)
            @DecimalMin(value = "-90", message = "Deve estar entre -90 e 90")
            @DecimalMax(value = "90", message = "Deve estar entre -90 e 90") Double lat,
            @RequestParam(required = false)
            @DecimalMin(value = "-180", message = "Deve estar entre -180 e 180")
            @DecimalMax(value = "180", message = "Deve estar entre -180 e 180") Double lng,
            @RequestParam(defaultValue = "false") boolean favorites,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Deve ser 0 ou mais") int page,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "Deve ser 1 ou mais") int size,
            @CurrentUserId UUID accountId) {

        if ((lat == null) != (lng == null)) {
            throw new BusinessException("Informe lat e lng juntos");
        }
        if (favorites && accountId == null) {
            throw new InsufficientAuthenticationException("favorites=true exige login");
        }

        List<UUID> favoriteIds = favorites ? favoriteService.findEstablishmentIds(accountId) : null;
        EstablishmentSearch.Result result =
                search.search(query.strip(), lat, lng, favoriteIds, page, Math.min(size, MAX_SIZE));

        Map<UUID, Establishment> establishments = repository
                .findByIdIn(result.hits().stream().map(EstablishmentSearch.Hit::id).toList()).stream()
                .collect(Collectors.toMap(Establishment::getId, Function.identity()));

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.total()))
                .body(result.hits().stream()
                        .map(hit -> EstablishmentResponse.of(establishments.get(hit.id()), hit.tags(), hit.proximityMeters()))
                        .toList());
    }

    /** Sem outros estabelecimentos para comparar nem localização: tags vazias e proximity_meters nulo. */
    @GetMapping("/{id}")
    EstablishmentResponse findById(@PathVariable UUID id) {
        return repository.findById(id)
                .map(establishment -> EstablishmentResponse.of(establishment, List.of(), null))
                .orElseThrow(() -> new ResourceNotFoundException("Estabelecimento não encontrado"));
    }

}
