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

/**
 * Bagagem declarada para um bilhete e aprovada dentro da franquia (gera etiqueta unica).
 */
@Entity
@Table(name = "PZ_BAGAGEM")
public class Bagagem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "BILHETE_ID")
    private Bilhete bilhete;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TipoBagagem tipo;

    @Column(name = "PESO_KG", nullable = false)
    private double pesoKg;

    @Column(name = "ALTURA_CM", nullable = false)
    private int alturaCm;

    @Column(name = "LARGURA_CM", nullable = false)
    private int larguraCm;

    @Column(name = "COMPRIMENTO_CM", nullable = false)
    private int comprimentoCm;

    /** Etiqueta (QR) para despacho no bagageiro. Nula para porta-embrulhos. */
    @Column(length = 20)
    private String etiqueta;

    @Column(name = "CRIADA_EM", nullable = false)
    private LocalDateTime criadaEm;

    protected Bagagem() {
    }

    public Bagagem(Bilhete bilhete, TipoBagagem tipo, double pesoKg, int alturaCm, int larguraCm,
                   int comprimentoCm, String etiqueta, LocalDateTime criadaEm) {
        this.bilhete = bilhete;
        this.tipo = tipo;
        this.pesoKg = pesoKg;
        this.alturaCm = alturaCm;
        this.larguraCm = larguraCm;
        this.comprimentoCm = comprimentoCm;
        this.etiqueta = etiqueta;
        this.criadaEm = criadaEm;
    }

    /** Volume em decimetros cubicos (litros). */
    public double getVolumeDm3() {
        return alturaCm * larguraCm * comprimentoCm / 1000.0;
    }

    public Long getId() { return id; }
    public Bilhete getBilhete() { return bilhete; }
    public TipoBagagem getTipo() { return tipo; }
    public double getPesoKg() { return pesoKg; }
    public int getAlturaCm() { return alturaCm; }
    public int getLarguraCm() { return larguraCm; }
    public int getComprimentoCm() { return comprimentoCm; }
    public String getEtiqueta() { return etiqueta; }
    public LocalDateTime getCriadaEm() { return criadaEm; }
}
