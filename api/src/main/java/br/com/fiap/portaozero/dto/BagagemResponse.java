package br.com.fiap.portaozero.dto;

import br.com.fiap.portaozero.model.TipoBagagem;

import java.time.LocalDateTime;

/**
 * Bagagem aprovada, com a etiqueta (PZ-BG-xxxx) que vira QR no app.
 */
public record BagagemResponse(
        Long id,
        TipoBagagem tipo,
        double pesoKg,
        int alturaCm,
        int larguraCm,
        int comprimentoCm,
        double volumeDm3,
        String etiqueta,
        LocalDateTime criadaEm) {
}
