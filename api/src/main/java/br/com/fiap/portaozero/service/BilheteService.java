package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.BilheteResponse;
import br.com.fiap.portaozero.dto.EventoResponse;
import br.com.fiap.portaozero.dto.OpcaoPortao;
import br.com.fiap.portaozero.dto.NovaViagemRequest;
import br.com.fiap.portaozero.dto.RecomendacaoResponse;
import br.com.fiap.portaozero.exception.ConflitoException;
import br.com.fiap.portaozero.exception.NaoEncontradoException;
import br.com.fiap.portaozero.exception.RegraNegocioException;
import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Passageiro;
import br.com.fiap.portaozero.model.Portao;
import br.com.fiap.portaozero.model.StatusBilhete;
import br.com.fiap.portaozero.model.StatusPartida;
import br.com.fiap.portaozero.model.TipoEvento;
import br.com.fiap.portaozero.repository.BagagemRepository;
import br.com.fiap.portaozero.repository.BilheteRepository;
import br.com.fiap.portaozero.repository.EventoRepository;
import br.com.fiap.portaozero.repository.PartidaRepository;
import br.com.fiap.portaozero.repository.PassageiroRepository;
import br.com.fiap.portaozero.repository.PortaoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Regras do bilhete: reservar poltrona (adicionar viagem), cancelar, check-in com portao
 * recomendado e consulta incremental de avisos. Operacoes que alteram dados passam pelo ExecutorSerial.
 */
@Service
public class BilheteService {

    private final BilheteRepository bilheteRepository;
    private final PortaoRepository portaoRepository;
    private final RecomendacaoService recomendacaoService;
    private final EventoService eventoService;
    private final Mapeador mapeador;
    private final PassageiroRepository passageiroRepository;
    private final PartidaRepository partidaRepository;
    private final BagagemRepository bagagemRepository;
    private final EventoRepository eventoRepository;
    private final ExecutorSerial serial;

    public BilheteService(BilheteRepository bilheteRepository, PortaoRepository portaoRepository,
                          RecomendacaoService recomendacaoService, EventoService eventoService, Mapeador mapeador,
                          PassageiroRepository passageiroRepository, PartidaRepository partidaRepository,
                          BagagemRepository bagagemRepository, EventoRepository eventoRepository, ExecutorSerial serial) {
        this.serial = serial;
        this.bilheteRepository = bilheteRepository;
        this.portaoRepository = portaoRepository;
        this.recomendacaoService = recomendacaoService;
        this.eventoService = eventoService;
        this.mapeador = mapeador;
        this.passageiroRepository = passageiroRepository;
        this.partidaRepository = partidaRepository;
        this.bagagemRepository = bagagemRepository;
        this.eventoRepository = eventoRepository;
    }

    /** Adicionar viagem: reserva a poltrona escolhida (simula a compra feita no app ClickBus). */
    public BilheteResponse reservar(NovaViagemRequest pedido) {
        return serial.executar(() -> reservarAgora(pedido));
    }

    private BilheteResponse reservarAgora(NovaViagemRequest pedido) {
        Passageiro passageiro = passageiroRepository.findById(pedido.passageiroId())
                .orElseThrow(() -> new NaoEncontradoException("Passageiro " + pedido.passageiroId() + " não encontrado"));
        Partida partida = partidaRepository.findById(pedido.partidaId())
                .orElseThrow(() -> new NaoEncontradoException("Partida " + pedido.partidaId() + " não encontrada"));
        int poltrona = pedido.poltrona();

        if (partida.getStatus() == StatusPartida.ENCERRADA || partida.getHorario().isBefore(LocalDateTime.now())) {
            throw new RegraNegocioException("Este ônibus já partiu. Escolha outro horário.");
        }
        if (poltrona > partida.getCapacidade()) {
            throw new RegraNegocioException("A poltrona " + poltrona + " não existe neste ônibus (1 a "
                    + partida.getCapacidade() + ").");
        }
        if (bilheteRepository.existsByPassageiroIdAndPartidaId(passageiro.getId(), partida.getId())) {
            throw new ConflitoException("Você já tem uma viagem neste ônibus.");
        }
        if (bilheteRepository.existsByPartidaIdAndPoltrona(partida.getId(), poltrona)) {
            throw new ConflitoException("A poltrona " + poltrona + " acabou de ser escolhida por outra pessoa. Escolha outra.");
        }

        Bilhete bilhete = new Bilhete(bilheteRepository.maiorId() + 1, novoCodigo(partida, poltrona), passageiro,
                partida, poltrona);
        return mapeador.bilhete(bilheteRepository.save(bilhete));
    }

    /** Cancela a viagem (antes do embarque) e libera a poltrona. */
    public void cancelar(String codigo) {
        serial.executar(() -> cancelarAgora(codigo));
    }

    private void cancelarAgora(String codigo) {
        Bilhete bilhete = buscarEntidade(codigo);
        if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
            throw new RegraNegocioException("Viagem já embarcada não pode ser cancelada.");
        }
        Portao portao = bilhete.getPortaoRecomendado();
        if (portao != null) {
            portao.setFilaAtual(portao.getFilaAtual() - 1);
        }
        eventoRepository.deleteByBilheteId(bilhete.getId());
        bagagemRepository.deleteByBilheteId(bilhete.getId());
        bilheteRepository.delete(bilhete);
    }

    private String novoCodigo(Partida partida, int poltrona) {
        String codigo = "PZ-" + partida.getSigla() + (1000 + poltrona);
        while (bilheteRepository.existsByCodigoIgnoreCase(codigo)) {
            codigo = "PZ-" + partida.getSigla() + ThreadLocalRandom.current().nextInt(2000, 10000);
        }
        return codigo;
    }

    public Bilhete buscarEntidade(String codigo) {
        return bilheteRepository.findByCodigoIgnoreCase(codigo.trim())
                .orElseThrow(() -> new NaoEncontradoException("Bilhete " + codigo + " não encontrado"));
    }

    @Transactional(readOnly = true)
    public BilheteResponse buscar(String codigo) {
        return mapeador.bilhete(buscarEntidade(codigo));
    }

    /**
     * "Cheguei na rodoviaria": o app entrou no raio do terminal.
     * Registra o check-in, escolhe o portao mais rapido e coloca o passageiro na fila dele.
     * Serializado: check-ins repetidos/simultaneos do mesmo bilhete geram um unico aviso.
     */
    public BilheteResponse checkin(String codigo) {
        return serial.executar(() -> checkinAgora(codigo));
    }

    private BilheteResponse checkinAgora(String codigo) {
        Bilhete bilhete = buscarEntidade(codigo);
        if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
            throw new RegraNegocioException("Este bilhete já foi usado no embarque.");
        }
        if (bilhete.getPartida().getStatus() == StatusPartida.ENCERRADA) {
            throw new RegraNegocioException("O embarque desta partida já foi encerrado.");
        }
        if (bilhete.getStatus() == StatusBilhete.CHECKIN) {
            return mapeador.bilhete(bilhete);
        }

        RecomendacaoResponse recomendacao = recomendacaoService.calcular(
                bilhete.getPartida(), bilhete.getPassageiro().isPrioridade());
        OpcaoPortao melhor = recomendacao.melhor();
        Portao portao = portaoRepository.findById(melhor.portaoId()).orElseThrow();
        portao.setFilaAtual(portao.getFilaAtual() + 1);
        bilhete.registrarCheckin(portao, LocalDateTime.now());

        String mensagem = "Vá pelo " + portao.getNome() + ": " + Tempo.duracao(melhor.esperaSeg())
                + " de fila e " + Tempo.duracao(melhor.caminhadaSeg()) + " de caminhada até a plataforma "
                + bilhete.getPartida().getPlataforma() + ".";
        if (recomendacao.economiaSeg() >= 60) {
            mensagem += " Você economiza " + Tempo.duracao(recomendacao.economiaSeg())
                    + " em relação ao portão mais lento.";
        }
        eventoService.publicar(bilhete, TipoEvento.CHECKIN, "Check-in feito", mensagem);
        return mapeador.bilhete(bilhete);
    }

    @Transactional(readOnly = true)
    public List<EventoResponse> eventos(String codigo, long desde) {
        Bilhete bilhete = buscarEntidade(codigo);
        return eventoService.desde(bilhete, desde).stream().map(mapeador::evento).toList();
    }
}
