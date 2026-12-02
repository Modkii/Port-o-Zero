package br.com.fiap.portaozero.dto;

import java.util.List;

/**
 * Bagagens do bilhete e o quanto da franquia ANTT ja foi usado.
 */
public record ListaBagagensResponse(List<BagagemResponse> bagagens, FranquiaResponse franquia) {
}
