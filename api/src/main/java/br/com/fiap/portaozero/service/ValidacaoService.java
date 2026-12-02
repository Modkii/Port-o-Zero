package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.ValidacaoRequest;
import br.com.fiap.portaozero.dto.ValidacaoResponse;
import br.com.fiap.portaozero.exception.RegraNegocioException;
import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Portao;
import br.com.fiap.portaozero.model.StatusBilhete;
import br.com.fiap.portaozero.model.StatusPartida;
import br.com.fiap.portaozero.model.TipoEvento;
import br.com.fiap.portaozero.repository.BilheteRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;

/** Validacao no portao: o fiscal le o QR (ou digita o codigo) e o sistema libera ou nega. */
@Service
public class ValidacaoService {

    public static final String LIBERADO = "LIBERADO";
    public static final String NEGADO = "NEGADO";

    private final QrService qrService;
    private final BilheteRepository bilheteRepository;
    private final EventoService eventoService;
    private final ExecutorSerial serial;

    public ValidacaoService(QrService qrService, BilheteRepository bilheteRepository, EventoService eventoService,
                            ExecutorSerial serial) {
        this.qrService = qrService;
        this.bilheteRepository = bilheteRepository;
        this.eventoService = eventoService;
        this.serial = serial;
    }

    /** Serializado: duas leituras simultaneas do mesmo QR nunca liberam duas vezes. */
    public ValidacaoResponse validar(ValidacaoRequest pedido) {
        return serial.executar(() -> validarAgora(pedido));
    }

    private ValidacaoResponse validarAgora(ValidacaoRequest pedido) {
        boolean temQr = pedido.qr() != null && !pedido.qr().isBlank();
        boolean temCodigo = pedido.codigo() != null && !pedido.codigo().isBlank();
        if (!temQr && !temCodigo) {
            throw new RegraNegocioException("Informe o QR lido pela câmera ou o código do bilhete.");
        }
        boolean manual = !temQr;

        String mensagemQrInvalido = "QR inválido, adulterado ou de bilhete cancelado. Peça para o passageiro abrir o bilhete no app.";
        Optional<QrService.QrLido> lido = temQr ? qrService.ler(pedido.qr()) : Optional.empty();
        if (temQr && lido.isEmpty()) {
            return negado("QR_INVALIDO", mensagemQrInvalido, false, null);
        }
        String codigo = temQr ? lido.get().codigo() : pedido.codigo().trim().toUpperCase();

        Optional<Bilhete> encontrado = bilheteRepository.findByCodigoIgnoreCase(codigo);
        if (temQr && (encontrado.isEmpty() || !qrService.confere(encontrado.get(), lido.get().assinatura()))) {
            return negado("QR_INVALIDO", mensagemQrInvalido, false, null);
        }
        if (encontrado.isEmpty()) {
            return negado("NAO_ENCONTRADO", "Bilhete " + codigo + " não encontrado.", manual, null);
        }
        Bilhete bilhete = encontrado.get();
        Partida partida = bilhete.getPartida();

        if (pedido.partidaId() != null && !partida.getId().equals(pedido.partidaId())) {
            return negado("ONIBUS_ERRADO", "Ônibus errado: este bilhete é para " + partida.getDestino() + " às "
                    + Tempo.hora(partida.getHorario()) + ", plataforma " + partida.getPlataforma() + ".", manual, bilhete);
        }
        if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
            return negado("JA_EMBARCADO", "Bilhete já utilizado às " + Tempo.hora(bilhete.getEmbarcadoEm()) + ".",
                    manual, bilhete);
        }
        if (partida.getStatus() != StatusPartida.EMBARQUE_ABERTO) {
            String msg = partida.getStatus() == StatusPartida.ENCERRADA
                    ? "O embarque desta partida já foi encerrado."
                    : "O embarque ainda não foi aberto (previsto para " + Tempo.hora(partida.getEmbarqueAbreEm()) + ").";
            return negado("EMBARQUE_FECHADO", msg, manual, bilhete);
        }

        bilhete.registrarEmbarque(LocalDateTime.now());
        Portao portao = bilhete.getPortaoRecomendado();
        if (portao != null) {
            portao.setFilaAtual(portao.getFilaAtual() - 1);
        }
        eventoService.publicar(bilhete, TipoEvento.EMBARCADO, "Embarque confirmado",
                "Boa viagem para " + partida.getDestino() + "! Poltrona " + bilhete.getPoltrona() + ".");
        return resposta(LIBERADO, "OK", "Embarque liberado · poltrona " + bilhete.getPoltrona(), manual, bilhete);
    }

    private ValidacaoResponse negado(String motivo, String mensagem, boolean manual, Bilhete bilhete) {
        return resposta(NEGADO, motivo, mensagem, manual, bilhete);
    }

    private ValidacaoResponse resposta(String resultado, String motivo, String mensagem, boolean manual, Bilhete b) {
        if (b == null) {
            return new ValidacaoResponse(resultado, motivo, mensagem, manual, null, null, null, null, null,
                    LocalDateTime.now());
        }
        return new ValidacaoResponse(resultado, motivo, mensagem, manual, b.getCodigo(), b.getPassageiro().getNome(),
                b.getPoltrona(), b.getPartida().getDestino(), b.getPartida().getPlataforma(), LocalDateTime.now());
    }
}
