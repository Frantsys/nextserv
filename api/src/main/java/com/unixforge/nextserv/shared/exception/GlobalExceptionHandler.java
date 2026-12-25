package com.unixforge.nextserv.shared.exception;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.tomcat.util.http.InvalidParameterException;
import org.springframework.beans.TypeMismatchException;
import org.springframework.core.ResolvableType;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.util.ReflectionUtils;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

import java.lang.reflect.Field;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Converte toda exceção em {@link ErrorResponse}. A classe-mãe já trata as exceções do Spring MVC
 * (parâmetro ausente, rota inexistente, método não suportado...) e todas passam por {@link #handleExceptionInternal}.
 */
@Slf4j
@RestControllerAdvice
@RequiredArgsConstructor
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private final Clock clock;

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Object> handleNotFound(ResourceNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<Object> handleConflict(ConflictException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Object> handleBusiness(BusinessException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(InvalidFieldException.class)
    public ResponseEntity<Object> handleInvalidField(InvalidFieldException ex) {
        return build(HttpStatus.BAD_REQUEST, "Dados inválidos", Map.of(ex.getField(), ex.getMessage()));
    }

    @ExceptionHandler(ServiceUnavailableException.class)
    public ResponseEntity<Object> handleUnavailable(ServiceUnavailableException ex) {
        return build(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage(), Map.of());
    }

    // Parâmetro que não é UTF-8 válido, como ?query=%E9
    @ExceptionHandler(InvalidParameterException.class)
    public ResponseEntity<Object> handleUndecodableParameter(InvalidParameterException ex) {
        return build(HttpStatus.BAD_REQUEST, "Requisição inválida", Map.of());
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Object> handleBadCredentials(BadCredentialsException ex) {
        return build(HttpStatus.UNAUTHORIZED, ex.getMessage(), Map.of());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<Object> handleAuthentication(AuthenticationException ex) {
        return build(HttpStatus.UNAUTHORIZED, "Token ausente, inválido ou expirado", Map.of());
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Object> handleAccessDenied(AccessDeniedException ex) {
        return build(HttpStatus.FORBIDDEN, "Acesso negado", Map.of());
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> handleUnexpected(Exception ex) {
        log.error("Erro não tratado", ex);

        return build(HttpStatus.INTERNAL_SERVER_ERROR, "Erro interno do servidor", Map.of());
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {

        if (statusCode.is5xxServerError()) {
            log.error("Erro não tratado", ex);
        }

        HttpStatus status = HttpStatus.valueOf(statusCode.value());

        String message = switch (status) {
            case BAD_REQUEST -> ex instanceof MethodArgumentNotValidException ? "Dados inválidos" : "Requisição inválida";
            case NOT_FOUND -> "Rota não encontrada";
            case METHOD_NOT_ALLOWED -> "Método não permitido para esta rota";
            case NOT_ACCEPTABLE -> "Formato de resposta não suportado";
            case UNSUPPORTED_MEDIA_TYPE -> "Formato de conteúdo não suportado";
            case TOO_MANY_REQUESTS -> "Muitas tentativas. Tente novamente mais tarde";
            default -> status.is5xxServerError() ? "Erro interno do servidor" : "Não foi possível atender à requisição";
        };

        return super.handleExceptionInternal(ex, body(status, message, fields(ex)), headers, statusCode, request);
    }

    @Override
    protected ResponseEntity<Object> createResponseEntity(
            Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {

        // JSON fixo: sem isso, um cliente com outro Accept ficaria sem o corpo do erro
        return ResponseEntity.status(statusCode).headers(headers).contentType(MediaType.APPLICATION_JSON).body(body);
    }

    private static Map<String, String> fields(Exception ex) {
        Map<String, String> fields = new LinkedHashMap<>();

        switch (ex) {
            case MethodArgumentNotValidException invalid -> {
                for (FieldError error : invalid.getBindingResult().getFieldErrors()) {
                    // Na falha de conversão a mensagem padrão expõe classes internas
                    fields.putIfAbsent(jsonName(invalid.getTarget(), error.getField()),
                            error.isBindingFailure() ? "Valor inválido" : error.getDefaultMessage());
                }
            }
            case HandlerMethodValidationException invalid -> invalid.getParameterValidationResults().forEach(result ->
                    fields.putIfAbsent(result.getMethodParameter().getParameterName(),
                            result.getResolvableErrors().getFirst().getDefaultMessage()));
            case MissingServletRequestParameterException missing -> fields.put(missing.getParameterName(), "Parâmetro obrigatório");
            case MethodArgumentTypeMismatchException mismatch -> fields.put(mismatch.getName(), "Valor inválido");
            case TypeMismatchException mismatch when mismatch.getPropertyName() != null ->
                    fields.put(mismatch.getPropertyName(), "Valor inválido");
            default -> { }
        }

        return fields;
    }

    /** O caminho do campo como o cliente o enviou, que pode diferir dos nomes em Java: {@code opening_hours[2].closes_at}. */
    private static String jsonName(Object target, String path) {
        List<String> names = new ArrayList<>();
        ResolvableType type = ResolvableType.forInstance(target);

        for (String part : path.split("\\.")) {
            String name = part.replaceFirst("\\[.*", "");
            Field declared = ReflectionUtils.findField(type.toClass(), name);
            JsonProperty json = declared == null ? null : declared.getAnnotation(JsonProperty.class);
            names.add(json == null ? part : json.value() + part.substring(name.length()));

            ResolvableType next = declared == null ? ResolvableType.NONE : ResolvableType.forField(declared);
            type = part.equals(name) ? next : next.asCollection().getGeneric();
        }

        return String.join(".", names);
    }

    private ErrorResponse body(HttpStatus status, String message, Map<String, String> fields) {
        return new ErrorResponse(LocalDateTime.now(clock), status.value(), status.getReasonPhrase(), message, fields);
    }

    private ResponseEntity<Object> build(HttpStatus status, String message, Map<String, String> fields) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(body(status, message, fields));
    }

}
