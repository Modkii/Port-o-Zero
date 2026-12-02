package br.com.fiap.portaozero.dto;

/**
 * Dados publicos da conta (nunca inclui a senha nem o hash).
 */
public record PassageiroResponse(Long id, String nome, String email, boolean prioridade) {
}
