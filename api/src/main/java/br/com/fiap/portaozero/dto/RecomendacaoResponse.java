package br.com.fiap.portaozero.dto;

import java.util.List;

/**
 * melhor: portao com menor tempo total (fila + caminhada).
 * opcoes: todos os portoes, do mais rapido ao mais lento.
 * economiaSeg: diferenca entre o pior e o melhor portao.
 */
public record RecomendacaoResponse(OpcaoPortao melhor, List<OpcaoPortao> opcoes, int economiaSeg) {
}
