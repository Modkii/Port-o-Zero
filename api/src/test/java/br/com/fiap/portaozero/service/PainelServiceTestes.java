package br.com.fiap.portaozero.service;

import java.time.LocalDateTime;

/** Ponte de teste para os metodos estaticos package-private de PainelService. */
public final class PainelServiceTestes {

    private PainelServiceTestes() {
    }

    public static LocalDateTime proximoHorario(String hhmm, LocalDateTime agora) {
        return PainelService.proximoHorario(hhmm, agora);
    }

    public static String sigla(String destino) {
        return PainelService.sigla(destino);
    }
}
