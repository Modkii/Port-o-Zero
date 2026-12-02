package br.com.fiap.portaozero.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.HexFormat;

/**
 * Bilhete (viagem) de um passageiro em uma partida.
 * Regras no banco: uma poltrona por partida e uma viagem por passageiro em cada partida.
 * tokenQr e trocado a cada bilhete criado, entao um QR antigo nunca vale para outro bilhete.
 */
@Entity
@Table(name = "PZ_BILHETE", uniqueConstraints = {
        @UniqueConstraint(name = "UK_BILHETE_POLTRONA", columnNames = {"PARTIDA_ID", "POLTRONA"}),
        @UniqueConstraint(name = "UK_BILHETE_PASSAGEIRO_PARTIDA", columnNames = {"PASSAGEIRO_ID", "PARTIDA_ID"})})
public class Bilhete {

    private static final SecureRandom ALEATORIO = new SecureRandom();

    @Id
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String codigo;

    @ManyToOne(optional = false)
    @JoinColumn(name = "PASSAGEIRO_ID")
    private Passageiro passageiro;

    @ManyToOne(optional = false)
    @JoinColumn(name = "PARTIDA_ID")
    private Partida partida;

    @Column(nullable = false)
    private int poltrona;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StatusBilhete status;

    @ManyToOne
    @JoinColumn(name = "PORTAO_RECOMENDADO_ID")
    private Portao portaoRecomendado;

    @Column(name = "CHECKIN_EM")
    private LocalDateTime checkinEm;

    @Column(name = "EMBARCADO_EM")
    private LocalDateTime embarcadoEm;

    /**
     * Segredo unico deste bilhete, usado na assinatura do QR. Se a viagem for cancelada e a mesma
     * poltrona (mesmo codigo) for vendida de novo, o QR antigo deixa de valer.
     */
    @Column(name = "TOKEN_QR", nullable = false, length = 32)
    private String tokenQr;

    protected Bilhete() {
    }

    public Bilhete(Long id, String codigo, Passageiro passageiro, Partida partida, int poltrona) {
        this.id = id;
        this.codigo = codigo;
        this.passageiro = passageiro;
        this.partida = partida;
        this.poltrona = poltrona;
        this.status = StatusBilhete.EMITIDO;
        byte[] bytes = new byte[12];
        ALEATORIO.nextBytes(bytes);
        this.tokenQr = HexFormat.of().formatHex(bytes);
    }

    public void registrarCheckin(Portao portao, LocalDateTime quando) {
        this.status = StatusBilhete.CHECKIN;
        this.portaoRecomendado = portao;
        this.checkinEm = quando;
    }

    public void registrarEmbarque(LocalDateTime quando) {
        this.status = StatusBilhete.EMBARCADO;
        this.embarcadoEm = quando;
    }

    public Long getId() { return id; }
    public String getCodigo() { return codigo; }
    public Passageiro getPassageiro() { return passageiro; }
    public Partida getPartida() { return partida; }
    public int getPoltrona() { return poltrona; }
    public StatusBilhete getStatus() { return status; }
    public Portao getPortaoRecomendado() { return portaoRecomendado; }
    public LocalDateTime getCheckinEm() { return checkinEm; }
    public LocalDateTime getEmbarcadoEm() { return embarcadoEm; }
    public String getTokenQr() { return tokenQr; }

    public void setPortaoRecomendado(Portao portaoRecomendado) { this.portaoRecomendado = portaoRecomendado; }
}
