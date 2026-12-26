package com.unixforge.nextserv.establishment.controller;

import com.unixforge.nextserv.establishment.dto.CategoryResponse;
import com.unixforge.nextserv.establishment.dto.EstablishmentDetailsResponse;
import com.unixforge.nextserv.establishment.dto.EstablishmentResponse;
import com.unixforge.nextserv.establishment.service.EstablishmentService;
import com.unixforge.nextserv.establishment.validation.BoundingBox;
import com.unixforge.nextserv.shared.security.CurrentUserId;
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

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/api/establishments")
@RequiredArgsConstructor
class EstablishmentController {

    private final EstablishmentService service;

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
            // Área visível do mapa; o padrão é o globo inteiro
            @RequestParam(defaultValue = "-180,-90,180,90")
            @BoundingBox(message = "Deve ser minLng,minLat,maxLng,maxLat, com longitude entre -180 e 180 e latitude entre -90 e 90")
            double[] bbox,
            @RequestParam(defaultValue = "false") boolean favorites,
            @RequestParam(required = false) @Pattern(regexp = "[^\\x00]*", message = "Texto inválido") String category,
            @RequestParam(defaultValue = "false") boolean openNow,
            @RequestParam(required = false) @DecimalMin(value = "0", message = "Deve ser 0 ou mais") BigDecimal maxPrice,
            @RequestParam(required = false)
            @DecimalMin(value = "1", message = "Deve estar entre 1 e 5")
            @DecimalMax(value = "5", message = "Deve estar entre 1 e 5") BigDecimal minRating,
            // O padrão é a distância ou, sem localização, o nome
            @RequestParam(required = false) @Pattern(regexp = "rating", message = "Deve ser rating") String sort,
            @RequestParam(defaultValue = "0") @Min(value = 0, message = "Deve ser 0 ou mais") int page,
            @RequestParam(defaultValue = "20") @Min(value = 1, message = "Deve ser 1 ou mais") int size,
            @CurrentUserId UUID accountId) {

        if (favorites && accountId == null) {
            throw new InsufficientAuthenticationException("favorites=true exige login");
        }

        EstablishmentService.Page result = service.search(query, lat, lng, bbox, favorites ? accountId : null,
                new EstablishmentService.Filters(category, openNow, maxPrice, minRating, sort != null), page, size);

        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.total()))
                .body(result.items());
    }

    @GetMapping("/categories")
    List<CategoryResponse> categories() {
        return service.categories();
    }

    @GetMapping("/{id}")
    EstablishmentDetailsResponse findById(@PathVariable UUID id) {
        return service.findById(id);
    }

}
