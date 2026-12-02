package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.KpiResponse;
import br.com.fiap.portaozero.dto.MensagemResponse;
import br.com.fiap.portaozero.dto.NovaPartidaRequest;
import br.com.fiap.portaozero.dto.PartidaResponse;
import br.com.fiap.portaozero.dto.OpcaoPortao;
import br.com.fiap.portaozero.dto.PainelResponse;
import br.com.fiap.portaozero.dto.PartidaPainel;
import br.com.fiap.portaozero.dto.PortaoPainel;
import br.com.fiap.portaozero.exception.NaoEncontradoException;
import br.com.fiap.portaozero.exception.RegraNegocioException;
import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Portao;
import br.com.fiap.portaozero.model.Terminal;
import br.com.fiap.portaozero.model.StatusBilhete;
import br.com.fiap.portaozero.model.StatusPartida;
import br.com.fiap.portaozero.model.TipoEvento;
import br.com.fiap.portaozero.repository.BilheteRepository;
import br.com.fiap.portaozero.repository.PartidaRepository;
import br.com.fiap.portaozero.repository.PortaoRepository;
import br.com.fiap.portaozero.repository.TerminalRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

/** Operacao do terminal: visao geral, troca de plataforma, abertura de embarque e filas. */
@Service
public class PainelService {

    private final TerminalRepository terminalRepository;
    private final PortaoRepository portaoRepository;
    private final PartidaRepository partidaRepository;
    private final BilheteRepository bilheteRepository;
    private final RecomendacaoService recomendacaoService;
    private final EventoService eventoService;
    private final Mapeador mapeador;
    private final int segundosManual;
    private final int segundosQr;
    private final ExecutorSerial serial;

    public PainelService(TerminalRepository terminalRepository, PortaoRepository portaoRepository,
                         PartidaRepository partidaRepository, BilheteRepository bilheteRepository,
                         RecomendacaoService recomendacaoService, EventoService eventoService, Mapeador mapeador,
                         @Value("${portaozero.kpi.segundos-validacao-manual}") int segundosManual,
                         @Value("${portaozero.kpi.segundos-validacao-qr}") int segundosQr, ExecutorSerial serial) {
        this.serial = serial;
        this.terminalRepository = terminalRepository;
        this.portaoRepository = portaoRepository;
        this.partidaRepository = partidaRepository;
        this.bilheteRepository = bilheteRepository;
        this.recomendacaoService = recomendacaoService;
        this.eventoService = eventoService;
        this.mapeador = mapeador;
        this.segundosManual = segundosManual;
        this.segundosQr = segundosQr;
    }

    @Transactional(readOnly = true)
    public PainelResponse resumo() {
        String terminal = terminalRepository.findAll().stream().findFirst()
                .map(t -> t.getNome() + " · " + t.getCidade()).orElse("Terminal");

        List<PortaoPainel> portoes = portaoRepository.findAllByOrderByIdAsc().stream()
                .map(p -> new PortaoPainel(p.getId(), p.getNome(), p.getFilaAtual(),
                        (int) Math.ceil(p.getFilaAtual() * p.getSegundosPorPessoa() / 60.0), p.getPosicaoMetros()))
                .toList();

        List<PartidaPainel> partidas = partidaRepository.findAllByOrderByHorarioAsc().stream()
                .map(p -> new PartidaPainel(mapeador.partida(p),
                        bilheteRepository.countByPartidaId(p.getId()),
                        bilheteRepository.countByPartidaIdAndStatus(p.getId(), StatusBilhete.CHECKIN)
                                + bilheteRepository.countByPartidaIdAndStatus(p.getId(), StatusBilhete.EMBARCADO),
                        bilheteRepository.countByPartidaIdAndStatus(p.getId(), StatusBilhete.EMBARCADO)))
                .toList();

        long bilhetes = bilheteRepository.count();
        long embarcados = bilheteRepository.countByStatus(StatusBilhete.EMBARCADO);
        long checkins = bilheteRepository.countByStatus(StatusBilhete.CHECKIN) + embarcados;
        int economiaPorPessoa = segundosManual - segundosQr;
        KpiResponse kpi = new KpiResponse(bilhetes, checkins, embarcados,
                umaCasa(embarcados * economiaPorPessoa / 60.0),
                umaCasa(bilhetes * economiaPorPessoa / 60.0),
                segundosManual, segundosQr,
                "Estimativa: validação manual ~" + segundosManual + " s x QR ~" + segundosQr + " s por passageiro.");

        return new PainelResponse(terminal, LocalDateTime.now(), kpi, portoes, partidas);
    }

    /** Cadastra uma partida de hoje; ela aparece na hora em "Nova viagem" no app do passageiro. */
    public PartidaResponse cadastrarPartida(NovaPartidaRequest pedido) {
        return serial.executar(() -> cadastrarPartidaAgora(pedido));
    }

    private PartidaResponse cadastrarPartidaAgora(NovaPartidaRequest pedido) {
        LocalDateTime horario = proximoHorario(pedido.horario(), LocalDateTime.now());
        Terminal terminal = terminalRepository.findAll().stream().findFirst()
                .orElseThrow(() -> new IllegalStateException("Terminal nao cadastrado"));
        String prefixo = pedido.prefixoOnibus() != null ? pedido.prefixoOnibus()
                : String.valueOf(ThreadLocalRandom.current().nextInt(1000, 10000));
        Partida partida = new Partida(partidaRepository.maiorId() + 1, terminal, pedido.viacao(), "São Paulo (Tietê)",
                pedido.destino(), horario, pedido.plataforma(), prefixo, sigla(pedido.destino()), pedido.capacidade(),
                Math.round(pedido.preco() * 100) / 100.0);
        return mapeador.partida(partidaRepository.save(partida));
    }

    /**
     * "HH:mm" vira a proxima ocorrencia desse horario: hoje, ou amanha de madrugada quando faltam ate 6 h
     * (ex.: 23:10 cadastrando 00:40). Um horario que ja passou hoje e recusado.
     */
    static LocalDateTime proximoHorario(String hhmm, LocalDateTime agora) {
        LocalDateTime hoje = agora.toLocalDate().atTime(LocalTime.parse(hhmm));
        if (hoje.isAfter(agora)) {
            return hoje;
        }
        LocalDateTime amanha = hoje.plusDays(1);
        if (!amanha.isAfter(agora.plusHours(6))) {
            return amanha;
        }
        throw new RegraNegocioException("O horário " + hhmm + " já passou. Cadastre uma partida para mais tarde.");
    }

    /** "São José dos Campos" -> "SJ", "Santos" -> "SA" (usada no codigo dos bilhetes). */
    static String sigla(String destino) {
        String limpo = Normalizer.normalize(destino, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .toUpperCase(Locale.ROOT).replaceAll("[^A-Z ]", " ").trim();
        List<String> palavras = Arrays.stream(limpo.split("\\s+"))
                .filter(p -> p.length() > 2).toList();
        if (palavras.size() >= 2) {
            return "" + palavras.get(0).charAt(0) + palavras.get(1).charAt(0);
        }
        String base = palavras.isEmpty() ? limpo.replace(" ", "") : palavras.get(0);
        return base.length() >= 2 ? base.substring(0, 2) : (base + "XX").substring(0, 2);
    }

    /** Troca a plataforma, recalcula o portao de quem ja fez check-in e avisa todos os passageiros. */
    public MensagemResponse trocarPlataforma(Long partidaId, int nova) {
        return serial.executar(() -> trocarPlataformaAgora(partidaId, nova));
    }

    private MensagemResponse trocarPlataformaAgora(Long partidaId, int nova) {
        Partida partida = buscarPartida(partidaId);
        if (partida.getStatus() == StatusPartida.ENCERRADA) {
            throw new RegraNegocioException("Partida encerrada: não é possível trocar a plataforma.");
        }
        int anterior = partida.getPlataforma();
        if (anterior == nova) {
            throw new RegraNegocioException("A partida já está na plataforma " + nova + ".");
        }
        partida.setPlataforma(nova);

        int avisados = 0;
        for (Bilhete bilhete : bilheteRepository.findByPartidaId(partidaId)) {
            if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
                continue;
            }
            String mensagem = "Seu ônibus para " + partida.getDestino() + " mudou da plataforma " + anterior
                    + " para a " + nova + ".";
            if (bilhete.getStatus() == StatusBilhete.CHECKIN) {
                mensagem += " " + reorientar(bilhete, partida);
            }
            eventoService.publicar(bilhete, TipoEvento.PLATAFORMA_ALTERADA, "Mudança de plataforma", mensagem);
            avisados++;
        }
        return MensagemResponse.de("Plataforma alterada de " + anterior + " para " + nova + ". "
                + avisados + " passageiros avisados no app.");
    }

    public MensagemResponse abrirEmbarque(Long partidaId) {
        return serial.executar(() -> abrirEmbarqueAgora(partidaId));
    }

    private MensagemResponse abrirEmbarqueAgora(Long partidaId) {
        Partida partida = buscarPartida(partidaId);
        if (partida.getStatus() == StatusPartida.EMBARQUE_ABERTO) {
            throw new RegraNegocioException("O embarque desta partida já está aberto.");
        }
        if (partida.getStatus() == StatusPartida.ENCERRADA) {
            throw new RegraNegocioException("Partida encerrada.");
        }
        partida.setStatus(StatusPartida.EMBARQUE_ABERTO);

        int avisados = 0;
        for (Bilhete bilhete : bilheteRepository.findByPartidaId(partidaId)) {
            if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
                continue;
            }
            eventoService.publicar(bilhete, TipoEvento.EMBARQUE_ABERTO, "Embarque aberto",
                    "O embarque para " + partida.getDestino() + " começou na plataforma " + partida.getPlataforma()
                            + ". Deixe o QR do bilhete aberto para passar no portão.");
            avisados++;
        }
        return MensagemResponse.de("Embarque aberto para " + partida.getDestino() + ". "
                + avisados + " passageiros avisados no app.");
    }

    public PortaoPainel atualizarFila(Long portaoId, int fila) {
        return serial.executar(() -> atualizarFilaAgora(portaoId, fila));
    }

    private PortaoPainel atualizarFilaAgora(Long portaoId, int fila) {
        Portao portao = portaoRepository.findById(portaoId)
                .orElseThrow(() -> new NaoEncontradoException("Portão " + portaoId + " não encontrado"));
        portao.setFilaAtual(fila);
        return new PortaoPainel(portao.getId(), portao.getNome(), portao.getFilaAtual(),
                (int) Math.ceil(portao.getFilaAtual() * portao.getSegundosPorPessoa() / 60.0), portao.getPosicaoMetros());
    }

    /** Recalcula o melhor portao para a nova plataforma e move o passageiro de fila se mudar. */
    private String reorientar(Bilhete bilhete, Partida partida) {
        Portao atual = bilhete.getPortaoRecomendado();
        OpcaoPortao melhor = recomendacaoService.calcular(partida, bilhete.getPassageiro().isPrioridade(), atual, false).melhor();
        Portao novo = portaoRepository.findById(melhor.portaoId()).orElseThrow();
        if (atual != null && !atual.getId().equals(novo.getId())) {
            atual.setFilaAtual(atual.getFilaAtual() - 1);
            novo.setFilaAtual(novo.getFilaAtual() + 1);
        }
        bilhete.setPortaoRecomendado(novo);
        return "Novo caminho: " + novo.getNome() + " (cerca de " + Tempo.duracao(melhor.totalSeg()) + " até o ônibus).";
    }

    private Partida buscarPartida(Long id) {
        return partidaRepository.findById(id)
                .orElseThrow(() -> new NaoEncontradoException("Partida " + id + " não encontrada"));
    }

    private static double umaCasa(double valor) {
        return Math.round(valor * 10) / 10.0;
    }
}
