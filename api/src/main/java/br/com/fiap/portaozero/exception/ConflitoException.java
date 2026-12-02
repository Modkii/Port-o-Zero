package br.com.fiap.portaozero.exception;

/** Recurso ja existe ou esta ocupado (e-mail cadastrado, poltrona vendida) -> HTTP 409. */
public class ConflitoException extends RuntimeException {

    public ConflitoException(String mensagem) {
        super(mensagem);
    }
}
