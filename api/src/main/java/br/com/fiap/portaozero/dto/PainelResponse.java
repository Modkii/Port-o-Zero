package br.com.fiap.portaozero.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Tudo o que o painel do terminal mostra: KPIs, filas por portao e partidas do dia.
 */
public record PainelResponse(
        String terminal,
        LocalDateTime atualizadoEm,
        KpiResponse kpi,
        List<PortaoPainel> portoes,
        List<PartidaPainel> partidas) {
}
