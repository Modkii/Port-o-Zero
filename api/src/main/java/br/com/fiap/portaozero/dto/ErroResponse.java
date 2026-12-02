package br.com.fiap.portaozero.dto;

import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;

/**
 * Formato padrao de erro devolvido pela API (status, tipo, mensagem para o usuario e momento).
 */
public record ErroResponse(int status, String erro, String mensagem, LocalDateTime momento) {

    public static ErroResponse de(HttpStatus status, String mensagem) {
        return new ErroResponse(status.value(), status.getReasonPhrase(), mensagem, LocalDateTime.now());
    }
}
