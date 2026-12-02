package br.com.fiap.portaozero.dto;

import br.com.fiap.portaozero.model.StatusPartida;

import java.time.LocalDateTime;

/**
 * Partida para o app e o painel, com assentos livres, preco e horario de abertura do embarque.
 */
public record PartidaResponse(
        Long id,
        String viacao,
        String origem,
        String destino,
        LocalDateTime horario,
        LocalDateTime embarqueAbreEm,
        int plataforma,
        String prefixoOnibus,
        StatusPartida status,
        int capacidade,
        int assentosLivres,
        double preco) {
}
