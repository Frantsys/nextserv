package com.unixforge.nextserv.shared.exception;

import io.swagger.v3.oas.annotations.Hidden;
import jakarta.servlet.RequestDispatcher;
import org.springframework.boot.webmvc.error.ErrorController;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Erros ocorridos antes dos controllers, como URL recusada pelo Spring Security, no formato do GlobalExceptionHandler. */
@Hidden
@RestController
class JsonErrorController implements ErrorController {

    @RequestMapping("/error")
    void error(@RequestAttribute(RequestDispatcher.ERROR_STATUS_CODE) int status) {
        throw new ErrorResponseException(HttpStatusCode.valueOf(status));
    }

}
