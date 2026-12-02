package br.com.fiap.portaozero.exception;

/** Recurso inexistente -> HTTP 404. */
public class NaoEncontradoException extends RuntimeException {

    public NaoEncontradoException(String mensagem) {
        super(mensagem);
    }
}
