package com.unixforge.nextserv.shared.exception;

/**
 * Recurso não configurado neste servidor (HTTP 503).
 */
public class ServiceUnavailableException extends RuntimeException {

    public ServiceUnavailableException(String message) {
        super(message);
    }

}
