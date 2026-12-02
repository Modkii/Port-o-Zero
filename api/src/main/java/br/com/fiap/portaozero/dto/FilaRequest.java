package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Nova quantidade de pessoas na fila de um portao (0 a 500), usada pelo painel.
 */
public record FilaRequest(@NotNull @Min(0) @Max(500) Integer fila) {
}
