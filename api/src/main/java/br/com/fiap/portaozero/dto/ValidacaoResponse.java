package br.com.fiap.portaozero.dto;

import java.time.LocalDateTime;

/**
 * resultado: LIBERADO ou NEGADO.
 * motivo: OK, QR_INVALIDO, NAO_ENCONTRADO, ONIBUS_ERRADO, JA_EMBARCADO, EMBARQUE_FECHADO.
 */
public record ValidacaoResponse(
        String resultado,
        String motivo,
        String mensagem,
        boolean manual,
        String codigo,
        String passageiro,
        Integer poltrona,
        String destino,
        Integer plataforma,
        LocalDateTime momento) {
}
