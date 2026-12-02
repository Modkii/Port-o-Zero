package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.OpcaoPortao;
import br.com.fiap.portaozero.dto.RecomendacaoResponse;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Portao;
import br.com.fiap.portaozero.repository.PortaoRepository;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;

/**
 * Escolhe o portao de acesso que leva o passageiro mais rapido ate o onibus.
 * tempo total = fila x segundos por pessoa + caminhada ate a plataforma.
 */
@Service
public class RecomendacaoService {

    /** Distancia entre plataformas vizinhas no saguao (m). */
    static final int METROS_POR_PLATAFORMA = 10;
    /** Trecho fixo entre o portao e a linha das plataformas (m). */
    static final int PROFUNDIDADE_SAGUAO = 30;
    /** Ritmo de caminhada com bagagem (s/m), cerca de 0,8 m/s. */
    static final double SEGUNDOS_POR_METRO = 1.2;
    /** A fila preferencial anda, em media, com 1/3 das pessoas da fila comum. */
    static final int DIVISOR_FILA_PREFERENCIAL = 3;

    private final PortaoRepository portaoRepository;

    public RecomendacaoService(PortaoRepository portaoRepository) {
        this.portaoRepository = portaoRepository;
    }

    /** Passageiro que ainda nao entrou em nenhuma fila (antes do check-in). */
    public RecomendacaoResponse calcular(Partida partida, boolean prioridade) {
        return calcular(partida, prioridade, null, false);
    }

    /**
     * @param naFila       portao em cuja fila o passageiro ja esta (check-in feito): ele nao conta a si mesmo nela.
     * @param manterPortao true = o "melhor" continua sendo o portao em que ele ja esta, para o cartao do app
     *                     nunca contradizer o aviso do check-in (o caminho so muda com troca de plataforma).
     */
    public RecomendacaoResponse calcular(Partida partida, boolean prioridade, Portao naFila, boolean manterPortao) {
        Long portaoNaFila = naFila == null ? null : naFila.getId();
        List<OpcaoPortao> opcoes = portaoRepository.findAllByOrderByIdAsc().stream()
                .map(portao -> avaliar(portao, partida.getPlataforma(), prioridade,
                        portao.getId().equals(portaoNaFila) ? 1 : 0))
                .sorted(Comparator.comparingInt(OpcaoPortao::totalSeg))
                .toList();
        if (opcoes.isEmpty()) {
            throw new IllegalStateException("Nenhum portao cadastrado");
        }
        OpcaoPortao melhor = manterPortao && portaoNaFila != null
                ? opcoes.stream().filter(o -> o.portaoId().equals(portaoNaFila)).findFirst().orElse(opcoes.get(0))
                : opcoes.get(0);
        int economia = Math.max(0, opcoes.get(opcoes.size() - 1).totalSeg() - melhor.totalSeg());
        return new RecomendacaoResponse(melhor, opcoes, economia);
    }

    OpcaoPortao avaliar(Portao portao, int plataforma, boolean prioridade) {
        return avaliar(portao, plataforma, prioridade, 0);
    }

    OpcaoPortao avaliar(Portao portao, int plataforma, boolean prioridade, int descontar) {
        int filaBase = Math.max(0, portao.getFilaAtual() - descontar);
        int fila = prioridade
                ? (int) Math.ceil(filaBase / (double) DIVISOR_FILA_PREFERENCIAL)
                : filaBase;
        int espera = fila * portao.getSegundosPorPessoa();
        int metros = Math.abs(portao.getPosicaoMetros() - plataforma * METROS_POR_PLATAFORMA) + PROFUNDIDADE_SAGUAO;
        int caminhada = (int) Math.round(metros * SEGUNDOS_POR_METRO);
        return new OpcaoPortao(portao.getId(), portao.getNome(), fila, espera, metros, caminhada,
                espera + caminhada, prioridade);
    }
}
