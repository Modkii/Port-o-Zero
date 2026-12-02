package br.com.fiap.portaozero.dto;

/** Quanto da franquia de bagagem do bilhete ja foi usada. */
public record FranquiaResponse(
        double pesoUsadoKg,
        double pesoLimiteKg,
        double volumeUsadoDm3,
        double volumeLimiteDm3,
        int dimensaoMaximaCm,
        double portaEmbrulhosLimiteKg,
        String base) {
}
