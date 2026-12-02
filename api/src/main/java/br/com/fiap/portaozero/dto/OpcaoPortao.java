package br.com.fiap.portaozero.dto;

/** Tempo estimado para chegar ao onibus passando por um portao. */
public record OpcaoPortao(
        Long portaoId,
        String portaoNome,
        int filaPessoas,
        int esperaSeg,
        int caminhadaMetros,
        int caminhadaSeg,
        int totalSeg,
        boolean filaPreferencial) {
}
