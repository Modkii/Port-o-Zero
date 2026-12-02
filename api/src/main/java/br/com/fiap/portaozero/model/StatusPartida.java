package br.com.fiap.portaozero.model;

/**
 * Ciclo da partida: PROGRAMADA -> EMBARQUE_ABERTO (o fiscal ja pode liberar) -> ENCERRADA.
 */
public enum StatusPartida {
    PROGRAMADA,
    EMBARQUE_ABERTO,
    ENCERRADA
}
