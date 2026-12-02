package br.com.fiap.portaozero.model;

/**
 * Ciclo do bilhete: EMITIDO (comprado) -> CHECKIN (chegou ao terminal) -> EMBARCADO (QR validado).
 */
public enum StatusBilhete {
    EMITIDO,
    CHECKIN,
    EMBARCADO
}
