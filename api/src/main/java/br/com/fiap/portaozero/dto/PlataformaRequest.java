package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Nova plataforma (1 a 20) informada pelo operador no painel.
 */
public record PlataformaRequest(
        @NotNull @Min(value = 1, message = "plataformas vão de 1 a 20") @Max(value = 20, message = "plataformas vão de 1 a 20") Integer plataforma) {
}
