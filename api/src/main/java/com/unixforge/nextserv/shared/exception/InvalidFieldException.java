package com.unixforge.nextserv.shared.exception;

import lombok.Getter;

/**
 * Campo recusado por uma regra que a validação do corpo não alcança (HTTP 400 com {@code fields}).
 */
@Getter
public class InvalidFieldException extends RuntimeException {

    private final String field;

    public InvalidFieldException(String field, String message) {
        super(message);
        this.field = field;
    }

}
