package br.com.fiap.portaozero.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Portao de acesso a area de embarque. A posicao (em metros) serve para calcular a caminhada ate a plataforma. */
@Entity
@Table(name = "PZ_PORTAO")
public class Portao {

    @Id
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "TERMINAL_ID")
    private Terminal terminal;

    @Column(nullable = false, length = 60)
    private String nome;

    @Column(name = "POSICAO_METROS", nullable = false)
    private int posicaoMetros;

    @Column(name = "FILA_ATUAL", nullable = false)
    private int filaAtual;

    @Column(name = "SEGUNDOS_POR_PESSOA", nullable = false)
    private int segundosPorPessoa;

    protected Portao() {
    }

    public Portao(Long id, Terminal terminal, String nome, int posicaoMetros, int filaAtual, int segundosPorPessoa) {
        this.id = id;
        this.terminal = terminal;
        this.nome = nome;
        this.posicaoMetros = posicaoMetros;
        this.filaAtual = filaAtual;
        this.segundosPorPessoa = segundosPorPessoa;
    }

    public Long getId() { return id; }
    public Terminal getTerminal() { return terminal; }
    public String getNome() { return nome; }
    public int getPosicaoMetros() { return posicaoMetros; }
    public int getFilaAtual() { return filaAtual; }
    public int getSegundosPorPessoa() { return segundosPorPessoa; }

    public void setFilaAtual(int filaAtual) { this.filaAtual = Math.max(0, filaAtual); }
}
