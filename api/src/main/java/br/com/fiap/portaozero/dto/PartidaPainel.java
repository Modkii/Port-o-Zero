package br.com.fiap.portaozero.dto;

/**
 * Linha da tabela de partidas do painel: partida + bilhetes vendidos, check-ins e embarcados.
 */
public record PartidaPainel(PartidaResponse partida, long bilhetes, long checkins, long embarcados) {
}
