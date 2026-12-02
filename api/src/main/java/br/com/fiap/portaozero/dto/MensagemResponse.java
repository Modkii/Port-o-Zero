package br.com.fiap.portaozero.dto;

import java.time.LocalDateTime;

/**
 * Resposta simples com uma mensagem para o operador (ex.: "38 passageiros avisados no app").
 */
public record MensagemResponse(String mensagem, LocalDateTime momento) {

    public static MensagemResponse de(String mensagem) {
        return new MensagemResponse(mensagem, LocalDateTime.now());
    }
}
