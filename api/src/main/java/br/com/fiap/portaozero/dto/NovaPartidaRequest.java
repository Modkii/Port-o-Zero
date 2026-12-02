package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Operador cadastra uma partida de hoje (aparece na hora em "Nova viagem" no app). */
public record NovaPartidaRequest(
        @NotBlank(message = "informe o destino") @Size(min = 2, max = 80, message = "entre 2 e 80 letras") String destino,
        @NotBlank(message = "informe a viação") @Size(min = 2, max = 80, message = "entre 2 e 80 letras") String viacao,
        @NotBlank(message = "informe o horário") @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "use HH:mm (ex.: 22:30)") String horario,
        @NotNull(message = "informe a plataforma") @Min(value = 1, message = "plataformas vão de 1 a 20") @Max(value = 20, message = "plataformas vão de 1 a 20") Integer plataforma,
        @NotNull(message = "informe o preço") @DecimalMin(value = "0.0", message = "preço inválido") @DecimalMax(value = "2000", message = "preço inválido") Double preco,
        @NotNull(message = "informe a capacidade") @Min(value = 10, message = "mínimo 10 lugares") @Max(value = 60, message = "máximo 60 lugares") Integer capacidade,
        @Size(max = 20) String prefixoOnibus) {

    public NovaPartidaRequest {
        destino = destino == null ? null : destino.trim();
        viacao = viacao == null ? null : viacao.trim();
        horario = horario == null ? null : horario.trim();
        prefixoOnibus = prefixoOnibus == null || prefixoOnibus.isBlank() ? null : prefixoOnibus.trim();
    }
}
