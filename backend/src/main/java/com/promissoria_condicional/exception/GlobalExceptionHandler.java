package com.promissoria_condicional.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;

import java.util.HashMap;
import java.util.Map;

/**
 * "Vigia" global que captura exceções lançadas por qualquer Controller
 * e as transforma em respostas HTTP padronizadas.
 */
@ControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Captura a exceção que lançamos quando um recurso não é encontrado.
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 404 (Not Found) com a mensagem de erro num formato JSON.
     */
    @ExceptionHandler(ResourceNotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public ResponseEntity<Map<String, String>> handleResourceNotFoundException(ResourceNotFoundException ex) {
        return ResponseEntity
                .status(HttpStatus.NOT_FOUND)
                .body(Map.of("erro", ex.getMessage()));
    }

    /**
     * Captura a exceção que lançamos quando há um conflito de negócio (ex: CPF duplicado).
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 409 (Conflict) com a mensagem de erro num formato JSON.
     */
    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ResponseEntity<Map<String, String>> handleIllegalStateException(IllegalStateException ex) {
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(Map.of("erro", ex.getMessage()));
    }

    /**
     * Captura a exceção para argumentos de método inválidos (ex: valor de pagamento > devido).
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 400 (Bad Request) com a mensagem de erro num formato JSON.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ResponseEntity<Map<String, String>> handleIllegalArgumentException(IllegalArgumentException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", ex.getMessage()));
    }

    /**
     * Captura os erros de validação dos DTOs anotados com @Valid.
     * @param ex A exceção lançada pelo Spring quando a validação falha.
     * @return Uma resposta HTTP 400 (Bad Request) com um mapa dos campos e os seus erros.
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();
        ex.getBindingResult().getAllErrors().forEach((error) -> {
            String fieldName = ((FieldError) error).getField();
            String errorMessage = error.getDefaultMessage();
            errors.put(fieldName, errorMessage);
        });
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errors);
    }

    /**
     * Captura exceções de usuário não encontrado (UsernameNotFoundException).
     * Retorna 400 ao invés de 401 para evitar logout automático no frontend.
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 400 (Bad Request) com a mensagem de erro.
     */
    @ExceptionHandler(UsernameNotFoundException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ResponseEntity<Map<String, String>> handleUsernameNotFoundException(UsernameNotFoundException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", ex.getMessage()));
    }

    /**
     * Captura exceções de credenciais inválidas (BadCredentialsException).
     * Retorna 400 ao invés de 401 para distinguir de problemas de autenticação de token.
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 400 (Bad Request) com a mensagem de erro.
     */
    @ExceptionHandler(BadCredentialsException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ResponseEntity<Map<String, String>> handleBadCredentialsException(BadCredentialsException ex) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(Map.of("erro", "Credenciais inválidas. Verifique seu usuário e senha."));
    }

    /**
     * Captura qualquer exceção genérica não tratada especificamente.
     * Retorna 500 (Internal Server Error) ao invés de deixar cair no 401.
     * @param ex A exceção capturada.
     * @return Uma resposta HTTP 500 com a mensagem de erro.
     */
    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public ResponseEntity<Map<String, String>> handleGenericException(Exception ex) {
        // Log do erro para debug (em produção, usar um logger apropriado)
        System.err.println("Erro não tratado: " + ex.getClass().getName() + " - " + ex.getMessage());
        ex.printStackTrace();
        
        return ResponseEntity
                .status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(Map.of("erro", "Erro interno do servidor. Por favor, tente novamente."));
    }

}
