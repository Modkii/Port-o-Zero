package br.com.fiap.portaozero.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/**
 * Partida de onibus do terminal: destino, horario, plataforma, capacidade, preco e status.
 * O embarque abre 20 minutos antes do horario (MINUTOS_ABERTURA_EMBARQUE); a sigla forma o codigo dos bilhetes (PZ-RJ1023).
 */
@Entity
@Table(name = "PZ_PARTIDA")
public class Partida {

    /** O embarque abre esta quantidade de minutos antes da partida. */
    public static final int MINUTOS_ABERTURA_EMBARQUE = 20;

    @Id
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "TERMINAL_ID")
    private Terminal terminal;

    @Column(nullable = false, length = 80)
    private String viacao;

    @Column(nullable = false, length = 80)
    private String origem;

    @Column(nullable = false, length = 80)
    private String destino;

    @Column(nullable = false)
    private LocalDateTime horario;

    @Column(nullable = false)
    private int plataforma;

    @Column(name = "PREFIXO_ONIBUS", nullable = false, length = 20)
    private String prefixoOnibus;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusPartida status;

    /** Sigla do destino, usada no codigo do bilhete (PZ-RJ1023). */
    @Column(nullable = false, length = 4)
    private String sigla;

    @Column(nullable = false)
    private int capacidade;

    /** Preco exibido ao escolher a viagem (o pagamento acontece no app ClickBus). */
    @Column(nullable = false)
    private double preco;

    protected Partida() {
    }

    public Partida(Long id, Terminal terminal, String viacao, String origem, String destino,
                   LocalDateTime horario, int plataforma, String prefixoOnibus) {
        this(id, terminal, viacao, origem, destino, horario, plataforma, prefixoOnibus, "XX", 44, 0);
    }

    public Partida(Long id, Terminal terminal, String viacao, String origem, String destino, LocalDateTime horario,
                   int plataforma, String prefixoOnibus, String sigla, int capacidade, double preco) {
        this.id = id;
        this.terminal = terminal;
        this.viacao = viacao;
        this.origem = origem;
        this.destino = destino;
        this.horario = horario;
        this.plataforma = plataforma;
        this.prefixoOnibus = prefixoOnibus;
        this.status = StatusPartida.PROGRAMADA;
        this.sigla = sigla;
        this.capacidade = capacidade;
        this.preco = preco;
    }

    public LocalDateTime getEmbarqueAbreEm() {
        return horario.minusMinutes(MINUTOS_ABERTURA_EMBARQUE);
    }

    public Long getId() { return id; }
    public Terminal getTerminal() { return terminal; }
    public String getViacao() { return viacao; }
    public String getOrigem() { return origem; }
    public String getDestino() { return destino; }
    public LocalDateTime getHorario() { return horario; }
    public int getPlataforma() { return plataforma; }
    public String getPrefixoOnibus() { return prefixoOnibus; }
    public StatusPartida getStatus() { return status; }
    public String getSigla() { return sigla; }
    public int getCapacidade() { return capacidade; }
    public double getPreco() { return preco; }

    public void setPlataforma(int plataforma) { this.plataforma = plataforma; }
    public void setStatus(StatusPartida status) { this.status = status; }
}
