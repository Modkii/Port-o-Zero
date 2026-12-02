package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.BagagemResponse;
import br.com.fiap.portaozero.dto.BilheteResponse;
import br.com.fiap.portaozero.dto.EventoResponse;
import br.com.fiap.portaozero.dto.PartidaResponse;
import br.com.fiap.portaozero.dto.PassageiroResponse;
import br.com.fiap.portaozero.dto.RecomendacaoResponse;
import br.com.fiap.portaozero.model.Bagagem;
import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Evento;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Passageiro;
import br.com.fiap.portaozero.model.StatusBilhete;
import br.com.fiap.portaozero.repository.BagagemRepository;
import br.com.fiap.portaozero.repository.BilheteRepository;
import org.springframework.stereotype.Component;

/** Converte entidades em DTOs de resposta. */
@Component
public class Mapeador {

    private final QrService qrService;
    private final RecomendacaoService recomendacaoService;
    private final BagagemRepository bagagemRepository;
    private final BilheteRepository bilheteRepository;

    public Mapeador(QrService qrService, RecomendacaoService recomendacaoService, BagagemRepository bagagemRepository,
                    BilheteRepository bilheteRepository) {
        this.qrService = qrService;
        this.recomendacaoService = recomendacaoService;
        this.bagagemRepository = bagagemRepository;
        this.bilheteRepository = bilheteRepository;
    }

    public PassageiroResponse passageiro(Passageiro p) {
        return new PassageiroResponse(p.getId(), p.getNome(), p.getEmail(), p.isPrioridade());
    }

    public PartidaResponse partida(Partida p) {
        int livres = (int) Math.max(0, p.getCapacidade() - bilheteRepository.countByPartidaId(p.getId()));
        return new PartidaResponse(p.getId(), p.getViacao(), p.getOrigem(), p.getDestino(), p.getHorario(),
                p.getEmbarqueAbreEm(), p.getPlataforma(), p.getPrefixoOnibus(), p.getStatus(),
                p.getCapacidade(), livres, p.getPreco());
    }

    public BilheteResponse bilhete(Bilhete b) {
        return new BilheteResponse(
                b.getCodigo(),
                b.getPoltrona(),
                b.getStatus(),
                qrService.gerar(b),
                passageiro(b.getPassageiro()),
                partida(b.getPartida()),
                b.getPortaoRecomendado() == null ? null : b.getPortaoRecomendado().getNome(),
                b.getCheckinEm(),
                b.getEmbarcadoEm(),
                recomendacao(b),
                bagagemRepository.findByBilheteIdOrderByIdAsc(b.getId()).size());
    }

    /** Depois do check-in o caminho fica no portao escolhido (sem contar o proprio passageiro na fila). */
    private RecomendacaoResponse recomendacao(Bilhete b) {
        boolean naFila = b.getStatus() == StatusBilhete.CHECKIN && b.getPortaoRecomendado() != null;
        return naFila
                ? recomendacaoService.calcular(b.getPartida(), b.getPassageiro().isPrioridade(), b.getPortaoRecomendado(), true)
                : recomendacaoService.calcular(b.getPartida(), b.getPassageiro().isPrioridade());
    }

    public EventoResponse evento(Evento e) {
        return new EventoResponse(e.getId(), e.getTipo(), e.getTitulo(), e.getMensagem(), e.getCriadoEm());
    }

    public BagagemResponse bagagem(Bagagem b) {
        return new BagagemResponse(b.getId(), b.getTipo(), b.getPesoKg(), b.getAlturaCm(), b.getLarguraCm(),
                b.getComprimentoCm(), Math.round(b.getVolumeDm3() * 10) / 10.0, b.getEtiqueta(), b.getCriadaEm());
    }
}
