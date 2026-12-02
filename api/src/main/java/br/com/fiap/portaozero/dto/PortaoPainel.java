package br.com.fiap.portaozero.dto;

/**
 * Portao no painel: fila atual, espera estimada em minutos e posicao no saguao.
 */
public record PortaoPainel(Long id, String nome, int fila, int esperaMin, int posicaoMetros) {
}
