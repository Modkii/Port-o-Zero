package br.com.fiap.portaozero.model;

/**
 * Tipos de aviso enviados ao app. Os que mudam a viagem fazem as telas recarregarem.
 */
public enum TipoEvento {
    CHECKIN,
    PLATAFORMA_ALTERADA,
    EMBARQUE_ABERTO,
    EMBARCADO,
    BAGAGEM
}
