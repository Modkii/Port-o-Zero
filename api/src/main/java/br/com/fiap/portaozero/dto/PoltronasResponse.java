package br.com.fiap.portaozero.dto;

import java.util.List;

/** Mapa de assentos: capacidade, poltronas ja vendidas e poltronas preferenciais (idosos/PCD). */
public record PoltronasResponse(Long partidaId, int capacidade, List<Integer> ocupadas, List<Integer> preferenciais) {
}
