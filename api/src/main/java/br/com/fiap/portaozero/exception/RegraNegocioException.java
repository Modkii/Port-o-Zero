package br.com.fiap.portaozero.exception;

/** Pedido valido no formato, mas que fere uma regra de negocio -> HTTP 422. */
public class RegraNegocioException extends RuntimeException {

    public RegraNegocioException(String mensagem) {
        super(mensagem);
    }
}
