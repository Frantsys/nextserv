package com.unixforge.nextserv.establishment.service;

import com.unixforge.nextserv.establishment.dto.MyEstablishmentRequest;
import com.unixforge.nextserv.establishment.dto.MyEstablishmentRequest.PeriodRequest;
import com.unixforge.nextserv.establishment.dto.MyEstablishmentRequest.ServiceRequest;
import com.unixforge.nextserv.establishment.dto.MyEstablishmentResponse;
import com.unixforge.nextserv.establishment.model.Establishment;
import com.unixforge.nextserv.establishment.model.WeeklyPeriod;
import com.unixforge.nextserv.establishment.repository.EstablishmentRepository;
import com.unixforge.nextserv.establishment.repository.EstablishmentWriter;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.exception.InvalidFieldException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Os locais que a conta cadastrou. */
@Service
@RequiredArgsConstructor
public class MyEstablishmentService {

    private static final int MAX_PER_ACCOUNT = 20;

    // Deixa espaço na coluna, de 120, para o sufixo de quem repete um slug
    private static final int MAX_SLUG_BASE = 111;

    private final EstablishmentRepository repository;
    private final EstablishmentWriter writer;

    public List<MyEstablishmentResponse> list(UUID accountId) {
        List<Establishment> establishments = repository.findByOwnerIdOrderByCreatedAtDescIdAsc(accountId);
        Map<UUID, List<WeeklyPeriod>> openingHours =
                writer.findOpeningHours(establishments.stream().map(Establishment::getId).toList());

        return establishments.stream()
                .map(establishment -> MyEstablishmentResponse.of(establishment,
                        openingHours.getOrDefault(establishment.getId(), List.of())))
                .toList();
    }

    public MyEstablishmentResponse findById(UUID accountId, UUID id) {
        return repository.findByIdAndOwnerId(id, accountId)
                .map(establishment -> MyEstablishmentResponse.of(establishment,
                        writer.findOpeningHours(List.of(id)).getOrDefault(id, List.of())))
                .orElseThrow(MyEstablishmentService::notFound);
    }

    @Transactional
    public MyEstablishmentResponse create(UUID accountId, MyEstablishmentRequest request) {
        writer.lockOwner(accountId);
        if (writer.countByOwner(accountId) >= MAX_PER_ACCOUNT) {
            throw new ConflictException("Você já cadastrou o máximo de " + MAX_PER_ACCOUNT + " locais");
        }

        UUID id = UUID.randomUUID();
        String base = slug(request.displayName());
        String slug = base;
        // Quem decide se o slug está livre é a chave única, que também vale entre cadastros simultâneos
        try {
            while (!writer.insert(id, accountId, slug, request.displayName(), request.category(), request.phone(), request.description(),
                    request.address().toAddress(), request.latitude(), request.longitude())) {
                slug = base + "-" + UUID.randomUUID().toString().substring(0, 8);
            }
        } catch (DataIntegrityViolationException ex) {
            if (String.valueOf(ex.getMessage()).contains("fk_establishments_owner")) {
                throw new InvalidBearerTokenException("Conta inexistente", ex);
            }
            throw ex;
        }
        saveServicesAndOpeningHours(id, request);

        return findById(accountId, id);
    }

    /** O slug continua o mesmo, para os links não quebrarem. */
    @Transactional
    public MyEstablishmentResponse update(UUID accountId, UUID id, MyEstablishmentRequest request) {
        if (!writer.lock(id, accountId)) {
            throw notFound();
        }

        writer.update(id, request.displayName(), request.category(), request.phone(), request.description(), request.address().toAddress(),
                request.latitude(), request.longitude());
        saveServicesAndOpeningHours(id, request);

        return findById(accountId, id);
    }

    private void saveServicesAndOpeningHours(UUID id, MyEstablishmentRequest request) {
        Set<UUID> missing = new HashSet<>(writer.findServiceIds(id));

        for (int i = 0; i < request.services().size(); i++) {
            ServiceRequest service = request.services().get(i);
            // O id repetido também cai aqui: a primeira vez já o tirou do conjunto
            if (service.id() != null && !missing.remove(service.id())) {
                throw new InvalidFieldException("services[" + i + "].id", "Este serviço não existe mais neste local ou está repetido.");
            }
            writer.saveService(id, service.id() == null ? UUID.randomUUID() : service.id(), service.name(),
                    service.price(), service.durationMinutes().intValueExact());
        }
        missing.forEach(writer::removeService);

        writer.replaceOpeningHours(id, openingHours(request.openingHours()));
    }

    /** Em HH:mm, a ordem do texto é a das horas. */
    private static List<WeeklyPeriod> openingHours(List<PeriodRequest> requests) {
        for (int i = 0; i < requests.size(); i++) {
            if (requests.get(i).closesAt().compareTo(requests.get(i).opensAt()) <= 0) {
                throw new InvalidFieldException("opening_hours[" + i + "].closes_at", "O fechamento deve ser depois da abertura.");
            }
        }

        List<WeeklyPeriod> periods = requests.stream().map(PeriodRequest::toPeriod)
                .sorted(Comparator.comparing(WeeklyPeriod::dayOfWeek).thenComparing(WeeklyPeriod::opensAt))
                .toList();
        for (int i = 1; i < periods.size(); i++) {
            WeeklyPeriod previous = periods.get(i - 1);
            if (previous.dayOfWeek() == periods.get(i).dayOfWeek() && periods.get(i).opensAt().compareTo(previous.closesAt()) < 0) {
                throw new InvalidFieldException("opening_hours", "Os períodos do mesmo dia não podem se sobrepor.");
            }
        }

        return periods;
    }

    private static String slug(String name) {
        String slug = Normalizer.normalize(name, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceFirst("^-", "");
        slug = slug.substring(0, Math.min(slug.length(), MAX_SLUG_BASE)).replaceFirst("-$", "");

        return slug.isEmpty() ? "local" : slug;
    }

    private static ResourceNotFoundException notFound() {
        return new ResourceNotFoundException("Estabelecimento não encontrado");
    }

}
