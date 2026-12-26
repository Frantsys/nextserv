package com.unixforge.nextserv.auth.dto;

import com.unixforge.nextserv.auth.validation.Email;

/** A confirmação: a senha ou, em quem só entra com o Google, o email da conta. */
public record DeleteAccountRequest(String password, String email) {

    public DeleteAccountRequest {
        email = Email.normalize(email);
    }

    // Sem a senha
    @Override
    public String toString() {
        return "DeleteAccountRequest[]";
    }

}
