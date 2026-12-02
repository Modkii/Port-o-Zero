package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.model.Passageiro;
import br.com.fiap.portaozero.model.Portao;
import br.com.fiap.portaozero.model.Terminal;
import br.com.fiap.portaozero.repository.BagagemRepository;
import br.com.fiap.portaozero.repository.BilheteRepository;
import br.com.fiap.portaozero.repository.EventoRepository;
import br.com.fiap.portaozero.repository.PartidaRepository;
import br.com.fiap.portaozero.repository.PassageiroRepository;
import br.com.fiap.portaozero.repository.PortaoRepository;
import br.com.fiap.portaozero.repository.TerminalRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.Set;

/**
 * Dados de exemplo da demo (Terminal Tiete). Os horarios sao relativos ao momento em que o servidor sobe,
 * para que a demo sempre mostre partidas "de hoje". POST /api/demo/reset recria tudo.
 */
@Service
public class DadosDemoService implements ApplicationRunner {

    private static final String ORIGEM = "São Paulo (Tietê)";
    private static final String[] NOMES = {"Marcos", "Juliana", "Pedro", "Larissa", "Rafael", "Camila", "Diego",
            "Fernanda", "Lucas", "Patrícia", "Thiago", "Aline", "Gustavo", "Beatriz", "Rodrigo", "Vanessa"};
    private static final String[] SOBRENOMES = {"Almeida", "Barbosa", "Costa", "Dias", "Esteves", "Gomes",
            "Moreira", "Nunes", "Oliveira", "Pereira", "Ribeiro", "Santos"};

    private final TerminalRepository terminalRepository;
    private final PortaoRepository portaoRepository;
    private final PartidaRepository partidaRepository;
    private final PassageiroRepository passageiroRepository;
    private final BilheteRepository bilheteRepository;
    private final BagagemRepository bagagemRepository;
    private final EventoRepository eventoRepository;
    private final PasswordEncoder passwordEncoder;
    /** Senha das contas de demonstracao: 123456 (hash calculado uma vez). */
    public static final String SENHA_DEMO = "123456";
    private String hashSenhaDemo;
    private ExecutorSerial serial;

    @org.springframework.beans.factory.annotation.Autowired
    void setSerial(ExecutorSerial serial) {
        this.serial = serial;
    }

    public DadosDemoService(TerminalRepository terminalRepository, PortaoRepository portaoRepository,
                            PartidaRepository partidaRepository, PassageiroRepository passageiroRepository,
                            BilheteRepository bilheteRepository, BagagemRepository bagagemRepository,
                            EventoRepository eventoRepository, PasswordEncoder passwordEncoder) {
        this.passwordEncoder = passwordEncoder;
        this.terminalRepository = terminalRepository;
        this.portaoRepository = portaoRepository;
        this.partidaRepository = partidaRepository;
        this.passageiroRepository = passageiroRepository;
        this.bilheteRepository = bilheteRepository;
        this.bagagemRepository = bagagemRepository;
        this.eventoRepository = eventoRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        recriar();
    }

    /** Recria os dados (serializado com as demais alteracoes). */
    public void recriar() {
        if (hashSenhaDemo == null) {
            hashSenhaDemo = passwordEncoder.encode(SENHA_DEMO);
        }
        serial.executar(this::recriarAgora);
    }

    private void recriarAgora() {
        eventoRepository.deleteAllInBatch();
        bagagemRepository.deleteAllInBatch();
        bilheteRepository.deleteAllInBatch();
        passageiroRepository.deleteAllInBatch();
        partidaRepository.deleteAllInBatch();
        portaoRepository.deleteAllInBatch();
        terminalRepository.deleteAllInBatch();

        LocalDateTime agora = LocalDateTime.now().truncatedTo(ChronoUnit.MINUTES);
        LocalDateTime base = agora.plusMinutes((5 - agora.getMinute() % 5) % 5);

        Terminal tiete = terminalRepository.save(new Terminal(1L, "Terminal Rodoviário Tietê", "São Paulo"));

        // Portoes de acesso ao embarque: posicao ao longo do saguao, fila atual e ritmo da validacao.
        portaoRepository.saveAll(List.of(
                new Portao(1L, tiete, "Portão 1 · Entrada Metrô", 0, 35, 15),
                new Portao(2L, tiete, "Portão 2 · Praça de Alimentação", 60, 8, 15),
                new Portao(3L, tiete, "Portão 3 · Central", 120, 4, 15),
                new Portao(4L, tiete, "Portão 4 · Ala Norte", 180, 3, 15)));

        Partida rio = partidaRepository.save(new Partida(1L, tiete, "Viação Horizonte", ORIGEM, "Rio de Janeiro",
                base.plusMinutes(40), 12, "7120", "RJ", 44, 129.90));
        Partida curitiba = partidaRepository.save(new Partida(2L, tiete, "Rápido Sul", ORIGEM, "Curitiba",
                base.plusMinutes(55), 5, "4415", "CT", 44, 149.90));
        Partida bh = partidaRepository.save(new Partida(3L, tiete, "Expresso Serra Azul", ORIGEM, "Belo Horizonte",
                base.plusMinutes(75), 16, "3308", "BH", 44, 159.90));
        Partida campinas = partidaRepository.save(new Partida(4L, tiete, "Viação Bandeirante", ORIGEM, "Campinas",
                base.plusMinutes(25), 3, "2051", "CP", 44, 39.90));
        Partida santos = partidaRepository.save(new Partida(5L, tiete, "Litoral Paulista", ORIGEM, "Santos",
                base.plusMinutes(95), 8, "5512", "ST", 44, 34.90));
        Partida floripa = partidaRepository.save(new Partida(6L, tiete, "Expresso Catarinense", ORIGEM, "Florianópolis",
                base.plusMinutes(150), 19, "6630", "FL", 44, 219.90));

        // Contas de demonstracao (atalhos na tela "Entrar"); senha 123456.
        Passageiro ana = passageiroRepository.save(new Passageiro(1L, "Ana Souza", false, true,
                "ana@portaozero.app", hashSenhaDemo));
        passageiroRepository.save(new Passageiro(2L, "Bruno Lima", false, true,
                "bruno@portaozero.app", hashSenhaDemo));
        Passageiro cida = passageiroRepository.save(new Passageiro(3L, "Dona Cida Ferreira", true, true,
                "cida@portaozero.app", hashSenhaDemo));
        // Bruno comeca SEM viagens: e a conta para demonstrar "Adicionar viagem" do zero.
        // O bilhete de Curitiba (usado para mostrar "onibus errado" no fiscal) fica com outro passageiro.
        Passageiro marcos = passageiroRepository.save(new Passageiro(4L, "Marcos Oliveira", false, false));

        bilheteRepository.saveAll(List.of(
                new Bilhete(1L, "PZ-RJ1023", ana, rio, 23),
                new Bilhete(2L, "PZ-RJ1007", cida, rio, 7),
                new Bilhete(3L, "PZ-CT1018", marcos, curitiba, 18)));

        // Demais passageiros de cada partida (deixam o painel com numeros realistas).
        Random aleatorio = new Random(2026);
        long[] ids = {100L};
        preencher(rio, "RJ", 36, 14, Set.of(7, 23), ids, aleatorio, agora);
        preencher(curitiba, "CT", 28, 9, Set.of(18), ids, aleatorio, agora);
        preencher(bh, "BH", 40, 6, Set.of(), ids, aleatorio, agora);
        preencher(campinas, "CP", 22, 15, Set.of(), ids, aleatorio, agora);
        preencher(santos, "ST", 20, 0, Set.of(), ids, aleatorio, agora);
        preencher(floripa, "FL", 12, 0, Set.of(), ids, aleatorio, agora);
    }

    private void preencher(Partida partida, String sigla, int total, int comCheckin, Set<Integer> ocupadas,
                           long[] ids, Random aleatorio, LocalDateTime agora) {
        List<Bilhete> bilhetes = new ArrayList<>();
        int poltrona = 1;
        int criados = 0;
        while (criados < total - ocupadas.size()) {
            if (!ocupadas.contains(poltrona)) {
                long id = ids[0]++;
                String nome = NOMES[aleatorio.nextInt(NOMES.length)] + " " + SOBRENOMES[aleatorio.nextInt(SOBRENOMES.length)];
                Passageiro p = passageiroRepository.save(new Passageiro(id, nome, aleatorio.nextInt(10) == 0, false));
                Bilhete b = new Bilhete(id, "PZ-" + sigla + (1000 + poltrona), p, partida, poltrona);
                if (criados < comCheckin) {
                    b.registrarCheckin(null, agora.minusMinutes(1 + aleatorio.nextInt(30)));
                }
                bilhetes.add(b);
                criados++;
            }
            poltrona++;
        }
        bilheteRepository.saveAll(bilhetes);
    }
}
