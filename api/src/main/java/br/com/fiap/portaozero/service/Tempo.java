package br.com.fiap.portaozero.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/** Formatacao de tempos para as mensagens mostradas ao passageiro. */
public final class Tempo {

    private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("HH:mm");

    private Tempo() {
    }

    /** 45 -> "menos de 1 min", 96 -> "2 min". */
    public static String duracao(int segundos) {
        if (segundos < 60) {
            return "menos de 1 min";
        }
        return (int) Math.ceil(segundos / 60.0) + " min";
    }

    public static String hora(LocalDateTime momento) {
        return momento == null ? "--:--" : momento.format(HORA);
    }
}
