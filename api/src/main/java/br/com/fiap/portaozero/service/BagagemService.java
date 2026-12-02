package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.AnaliseBagagemResponse;
import br.com.fiap.portaozero.dto.BagagemRequest;
import br.com.fiap.portaozero.dto.FranquiaResponse;
import br.com.fiap.portaozero.dto.ListaBagagensResponse;
import br.com.fiap.portaozero.exception.RegraNegocioException;
import br.com.fiap.portaozero.model.Bagagem;
import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.StatusBilhete;
import br.com.fiap.portaozero.model.TipoBagagem;
import br.com.fiap.portaozero.model.TipoEvento;
import br.com.fiap.portaozero.repository.BagagemRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Bagagem expressa: o passageiro declara a mala no app e recebe a etiqueta antes de chegar ao balcao.
 * Franquia gratuita conforme Res. ANTT 1.432/2006 (art. 3): bagageiro 30 kg e 300 dm3,
 * maior dimensao de cada volume ate 1 m; porta-embrulhos ate 5 kg.
 */
@Service
public class BagagemService {

    static final double LIMITE_PESO_BAGAGEIRO_KG = 30.0;
    static final double LIMITE_VOLUME_BAGAGEIRO_DM3 = 300.0;
    static final int LIMITE_DIMENSAO_CM = 100;
    static final double LIMITE_PORTA_EMBRULHOS_KG = 5.0;
    static final String BASE_LEGAL = "Res. ANTT 1.432/2006";

    private static final String CARACTERES = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final SecureRandom aleatorio = new SecureRandom();

    private final BagagemRepository bagagemRepository;
    private final BilheteService bilheteService;
    private final EventoService eventoService;
    private final Mapeador mapeador;
    private final ExecutorSerial serial;

    public BagagemService(BagagemRepository bagagemRepository, BilheteService bilheteService,
                          EventoService eventoService, Mapeador mapeador, ExecutorSerial serial) {
        this.serial = serial;
        this.bagagemRepository = bagagemRepository;
        this.bilheteService = bilheteService;
        this.eventoService = eventoService;
        this.mapeador = mapeador;
    }

    @Transactional(readOnly = true)
    public ListaBagagensResponse listar(String codigo) {
        Bilhete bilhete = bilheteService.buscarEntidade(codigo);
        List<Bagagem> bagagens = bagagemRepository.findByBilheteIdOrderByIdAsc(bilhete.getId());
        return new ListaBagagensResponse(bagagens.stream().map(mapeador::bagagem).toList(), franquia(bagagens));
    }

    /** Serializado: malas declaradas ao mesmo tempo nao conseguem estourar a franquia. */
    public AnaliseBagagemResponse declarar(String codigo, BagagemRequest pedido) {
        return serial.executar(() -> declararAgora(codigo, pedido));
    }

    private AnaliseBagagemResponse declararAgora(String codigo, BagagemRequest pedido) {
        Bilhete bilhete = bilheteService.buscarEntidade(codigo);
        if (bilhete.getStatus() == StatusBilhete.EMBARCADO) {
            throw new RegraNegocioException("Passageiro já embarcou; a bagagem deve ser declarada antes do embarque.");
        }
        List<Bagagem> existentes = new ArrayList<>(bagagemRepository.findByBilheteIdOrderByIdAsc(bilhete.getId()));
        List<String> motivos = pedido.tipo() == TipoBagagem.BAGAGEIRO
                ? motivosBagageiro(pedido, existentes)
                : motivosPortaEmbrulhos(pedido, existentes);

        if (!motivos.isEmpty()) {
            return new AnaliseBagagemResponse(false,
                    "Fora da franquia gratuita. Procure o guichê da viação para pagar o excesso ou reorganizar a bagagem.",
                    motivos, null, franquia(existentes));
        }

        String etiqueta = pedido.tipo() == TipoBagagem.BAGAGEIRO ? novaEtiqueta() : null;
        Bagagem bagagem = bagagemRepository.save(new Bagagem(bilhete, pedido.tipo(), pedido.pesoKg(),
                pedido.alturaCm(), pedido.larguraCm(), pedido.comprimentoCm(), etiqueta, LocalDateTime.now()));
        existentes.add(bagagem);

        String peso = String.format(Locale.forLanguageTag("pt-BR"), "%.1f kg", pedido.pesoKg());
        String mensagem = etiqueta != null
                ? "Mala de " + peso + " aprovada. Etiqueta " + etiqueta + ": mostre o QR no balcão expresso de despacho."
                : "Volume de " + peso + " liberado para o porta-embrulhos. Leve com você no ônibus.";
        eventoService.publicar(bilhete, TipoEvento.BAGAGEM, "Bagagem aprovada", mensagem);
        return new AnaliseBagagemResponse(true, mensagem, List.of(), mapeador.bagagem(bagagem), franquia(existentes));
    }

    private List<String> motivosBagageiro(BagagemRequest pedido, List<Bagagem> existentes) {
        List<String> motivos = new ArrayList<>();
        int maiorDimensao = Math.max(pedido.alturaCm(), Math.max(pedido.larguraCm(), pedido.comprimentoCm()));
        if (maiorDimensao > LIMITE_DIMENSAO_CM) {
            motivos.add("A maior medida (" + maiorDimensao + " cm) passa do limite de 1 m por volume.");
        }
        double pesoTotal = soma(existentes, TipoBagagem.BAGAGEIRO, false) + pedido.pesoKg();
        if (pesoTotal > LIMITE_PESO_BAGAGEIRO_KG) {
            motivos.add(String.format(Locale.forLanguageTag("pt-BR"),
                    "O peso no bagageiro ficaria em %.1f kg; a franquia é de 30 kg.", pesoTotal));
        }
        double volume = pedido.alturaCm() * pedido.larguraCm() * pedido.comprimentoCm() / 1000.0;
        double volumeTotal = soma(existentes, TipoBagagem.BAGAGEIRO, true) + volume;
        if (volumeTotal > LIMITE_VOLUME_BAGAGEIRO_DM3) {
            motivos.add(String.format(Locale.forLanguageTag("pt-BR"),
                    "O volume no bagageiro ficaria em %.0f dm³; a franquia é de 300 dm³.", volumeTotal));
        }
        return motivos;
    }

    private List<String> motivosPortaEmbrulhos(BagagemRequest pedido, List<Bagagem> existentes) {
        double pesoTotal = soma(existentes, TipoBagagem.PORTA_EMBRULHOS, false) + pedido.pesoKg();
        if (pesoTotal > LIMITE_PORTA_EMBRULHOS_KG) {
            return List.of(String.format(Locale.forLanguageTag("pt-BR"),
                    "No porta-embrulhos o limite é de 5 kg (ficaria em %.1f kg). Despache no bagageiro.", pesoTotal));
        }
        return List.of();
    }

    private FranquiaResponse franquia(List<Bagagem> bagagens) {
        return new FranquiaResponse(
                arredondar(soma(bagagens, TipoBagagem.BAGAGEIRO, false)), LIMITE_PESO_BAGAGEIRO_KG,
                arredondar(soma(bagagens, TipoBagagem.BAGAGEIRO, true)), LIMITE_VOLUME_BAGAGEIRO_DM3,
                LIMITE_DIMENSAO_CM, LIMITE_PORTA_EMBRULHOS_KG, BASE_LEGAL);
    }

    private static double soma(List<Bagagem> bagagens, TipoBagagem tipo, boolean volume) {
        return bagagens.stream()
                .filter(b -> b.getTipo() == tipo)
                .mapToDouble(b -> volume ? b.getVolumeDm3() : b.getPesoKg())
                .sum();
    }

    private static double arredondar(double valor) {
        return Math.round(valor * 10) / 10.0;
    }

    private String novaEtiqueta() {
        StringBuilder sb = new StringBuilder("PZ-BG-");
        for (int i = 0; i < 4; i++) {
            sb.append(CARACTERES.charAt(aleatorio.nextInt(CARACTERES.length())));
        }
        return sb.toString();
    }
}
