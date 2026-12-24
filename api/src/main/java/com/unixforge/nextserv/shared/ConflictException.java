package com.unixforge.nextserv.shared;

/**
 * Conflito com o estado atual dos dados, como email já cadastrado (HTTP 409).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }

}
