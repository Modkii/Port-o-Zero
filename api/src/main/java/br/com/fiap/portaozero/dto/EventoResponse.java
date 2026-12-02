package br.com.fiap.portaozero.dto;

import br.com.fiap.portaozero.model.TipoEvento;

import java.time.LocalDateTime;

/**
 * Aviso mostrado no app (banner e aba Avisos).
 */
public record EventoResponse(Long id, TipoEvento tipo, String titulo, String mensagem, LocalDateTime criadoEm) {
}
