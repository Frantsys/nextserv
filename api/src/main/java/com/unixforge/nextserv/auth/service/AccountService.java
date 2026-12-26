package com.unixforge.nextserv.auth.service;

import com.unixforge.nextserv.auth.dto.AccountResponse;
import com.unixforge.nextserv.auth.dto.DeleteAccountRequest;
import com.unixforge.nextserv.auth.dto.UpdateAccountRequest;
import com.unixforge.nextserv.auth.model.Account;
import com.unixforge.nextserv.auth.repository.AccountRepository;
import com.unixforge.nextserv.shared.account.AccountData;
import com.unixforge.nextserv.shared.exception.InvalidFieldException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** O que a pessoa faz com os próprios dados: ver, mudar, baixar e excluir. */
@Service
@RequiredArgsConstructor
public class AccountService {

    private final AccountRepository accounts;
    private final AuthService authService;
    private final PersonService people;
    private final List<AccountData> data;
    private final TransactionTemplate transaction;
    private final Clock clock;

    public AccountResponse me(UUID accountId) {
        return AccountResponse.from(find(accountId));
    }

    public AccountResponse update(UUID accountId, UpdateAccountRequest request) {
        accounts.update(accountId, request.username(), request.phone(), request.district(), request.reminderEmail());
        return me(accountId);
    }

    public Map<String, Object> export(UUID accountId) {
        Map<String, Object> file = new LinkedHashMap<>();
        file.put("exported_at", clock.instant());
        file.put("account", me(accountId));
        file.put("people", people.list(accountId));
        data.forEach(module -> file.putAll(module.export(accountId)));
        return file;
    }

    /** Os atendimentos já feitos e as notas ficam nos locais, sem nada que identifique a pessoa. */
    public void delete(UUID accountId, DeleteAccountRequest request) {
        // Fora da transação, como em AuthService: o BCrypt é lento
        confirm(find(accountId), request);

        transaction.executeWithoutResult(status -> {
            // Quem estiver agendando com esta conta espera e depois é recusado
            accounts.findForUpdate(accountId).orElseThrow(AccountService::notFound);
            data.forEach(module -> module.erase(accountId));
            accounts.deleteAccount(accountId);
        });
    }

    // 400, e não 401: o token vale, e o app encerraria a sessão
    private void confirm(Account account, DeleteAccountRequest request) {
        if (account.getPasswordHash() == null) {
            if (!account.getEmail().equalsIgnoreCase(request.email())) {
                throw new InvalidFieldException("email", "Digite o email da sua conta.");
            }
        } else if (!authService.matches(request.password(), account.getPasswordHash())) {
            throw new InvalidFieldException("password", "Senha incorreta.");
        }
    }

    private Account find(UUID accountId) {
        return accounts.findById(accountId).orElseThrow(AccountService::notFound);
    }

    private static InvalidBearerTokenException notFound() {
        return new InvalidBearerTokenException("A conta do token não existe mais");
    }

}
