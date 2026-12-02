package br.com.fiap.portaozero.dto;

/**
 * qr: conteudo lido pela camera (codigo.assinatura).
 * codigo: digitado pelo fiscal quando a camera nao funciona (validacao manual).
 * partidaId: onibus em que o fiscal esta embarcando (opcional; detecta "onibus errado").
 */
public record ValidacaoRequest(String qr, String codigo, Long partidaId) {
}
