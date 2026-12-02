package br.com.fiap.portaozero.dto;

/**
 * Indicadores do painel. Minutos economizados = embarcados x (validacao manual - QR) / 60;
 * a projecao usa todos os bilhetes do dia. Os tempos por passageiro sao estimativas configuraveis.
 */
public record KpiResponse(
        long bilhetesHoje,
        long checkins,
        long embarcados,
        double minutosEconomizados,
        double projecaoMinutosHoje,
        int segundosValidacaoManual,
        int segundosValidacaoQr,
        String observacao) {
}
