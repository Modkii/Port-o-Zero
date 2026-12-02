package br.com.fiap.portaozero.dto;

import br.com.fiap.portaozero.model.StatusBilhete;

import java.time.LocalDateTime;

/**
 * Bilhete completo para o app: QR assinado, partida, passageiro, status, portao
 * recomendado (fixo depois do check-in) e quantidade de bagagens.
 */
public record BilheteResponse(
        String codigo,
        int poltrona,
        StatusBilhete status,
        String qr,
        PassageiroResponse passageiro,
        PartidaResponse partida,
        String portaoRecomendado,
        LocalDateTime checkinEm,
        LocalDateTime embarcadoEm,
        RecomendacaoResponse recomendacao,
        int bagagens) {
}
