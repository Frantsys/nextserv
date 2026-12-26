package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.PersonRequest;
import com.unixforge.nextserv.auth.dto.PersonResponse;
import com.unixforge.nextserv.auth.model.Person;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.auth.repository.PersonRepository;
import com.unixforge.nextserv.shared.exception.ConflictException;
import com.unixforge.nextserv.shared.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** A família de cada conta. Os agendamentos guardam uma cópia do nome, então mudar ou tirar alguém não os altera. */
@Service
@RequiredArgsConstructor
public class PersonService {

    private static final int MAX_PER_ACCOUNT = 10;

    private final PersonRepository people;
    private final AccountRepository accounts;

    public List<PersonResponse> list(UUID accountId) {
        return people.findByAccountIdOrderByNameAscIdAsc(accountId).stream().map(PersonResponse::from).toList();
    }

    @Transactional
    public PersonResponse create(UUID accountId, PersonRequest request) {
        // A trava põe em fila os cadastros simultâneos, que juntos passariam do limite
        accounts.findForUpdate(accountId).orElseThrow(() -> new InvalidBearerTokenException("Conta inexistente"));
        if (people.countByAccountId(accountId) >= MAX_PER_ACCOUNT) {
            throw new ConflictException("Você já cadastrou o máximo de " + MAX_PER_ACCOUNT + " pessoas");
        }
        return PersonResponse.from(people.save(new Person(accountId, request.name(), request.relationship())));
    }

    @Transactional
    public PersonResponse update(UUID accountId, UUID id, PersonRequest request) {
        Person person = people.findByIdAndAccountId(id, accountId).orElseThrow(PersonService::notFound);
        person.change(request.name(), request.relationship());
        return PersonResponse.from(person);
    }

    public void delete(UUID accountId, UUID id) {
        if (people.delete(id, accountId) == 0) {
            throw notFound();
        }
    }

    private static ResourceNotFoundException notFound() {
        return new ResourceNotFoundException("Pessoa não encontrada");
    }

}
