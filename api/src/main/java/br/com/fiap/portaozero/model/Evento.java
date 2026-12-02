package br.com.fiap.portaozero.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/** Aviso enviado ao app do passageiro (o app consulta os novos a cada 3 s). */
@Entity
@Table(name = "PZ_EVENTO")
public class Evento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "BILHETE_ID")
    private Bilhete bilhete;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private TipoEvento tipo;

    @Column(nullable = false, length = 80)
    private String titulo;

    @Column(nullable = false, length = 400)
    private String mensagem;

    @Column(name = "CRIADO_EM", nullable = false)
    private LocalDateTime criadoEm;

    protected Evento() {
    }

    public Evento(Bilhete bilhete, TipoEvento tipo, String titulo, String mensagem, LocalDateTime criadoEm) {
        this.bilhete = bilhete;
        this.tipo = tipo;
        this.titulo = titulo;
        this.mensagem = mensagem;
        this.criadoEm = criadoEm;
    }

    public Long getId() { return id; }
    public Bilhete getBilhete() { return bilhete; }
    public TipoEvento getTipo() { return tipo; }
    public String getTitulo() { return titulo; }
    public String getMensagem() { return mensagem; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
}
