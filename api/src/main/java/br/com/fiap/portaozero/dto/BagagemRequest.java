package br.com.fiap.portaozero.dto;

import br.com.fiap.portaozero.model.TipoBagagem;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Bagagem declarada no app: tipo (bagageiro ou porta-embrulhos), peso e medidas.
 */
public record BagagemRequest(
        @NotNull(message = "informe BAGAGEIRO ou PORTA_EMBRULHOS") TipoBagagem tipo,
        @NotNull @DecimalMin(value = "0.1", message = "peso minimo 0,1 kg") @DecimalMax(value = "100", message = "peso maximo 100 kg") Double pesoKg,
        @NotNull @Min(value = 1, message = "minimo 1 cm") @Max(value = 300, message = "maximo 300 cm") Integer alturaCm,
        @NotNull @Min(value = 1, message = "minimo 1 cm") @Max(value = 300, message = "maximo 300 cm") Integer larguraCm,
        @NotNull @Min(value = 1, message = "minimo 1 cm") @Max(value = 300, message = "maximo 300 cm") Integer comprimentoCm) {
}
