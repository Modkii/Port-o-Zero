package br.com.fiap.portaozero.dto;

import java.util.List;

/** Resultado da declaracao: aprovada (com etiqueta) ou recusada (com os motivos). */
public record AnaliseBagagemResponse(
        boolean aprovada,
        String mensagem,
        List<String> motivos,
        BagagemResponse bagagem,
        FranquiaResponse franquia) {
}
