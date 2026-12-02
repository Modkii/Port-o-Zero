package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Adicionar viagem: o passageiro escolhe a partida e a poltrona (simula a compra feita no app ClickBus). */
public record NovaViagemRequest(
        @NotNull(message = "informe o passageiro") Long passageiroId,
        @NotNull(message = "escolha a partida") Long partidaId,
        @NotNull(message = "escolha a poltrona") @Min(value = 1, message = "poltrona invalida") @Max(value = 60, message = "poltrona invalida") Integer poltrona) {
}
