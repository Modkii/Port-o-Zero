package br.com.fiap.portaozero.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Passageiro. Contas criadas no app tem e-mail e senha (hash BCrypt); os passageiros de
 * enchimento da demo nao tem login. prioridade = idoso, gestante ou PCD (fila preferencial).
 */
@Entity
@Table(name = "PZ_PASSAGEIRO")
public class Passageiro {

    @Id
    private Long id;

    @Column(nullable = false, length = 100)
    private String nome;

    /** Idoso, gestante ou PCD: usa a fila preferencial do portao. */
    @Column(nullable = false)
    private boolean prioridade;

    /** Contas de demonstracao (atalhos na tela "Entrar"). */
    @Column(name = "PERFIL_DEMO", nullable = false)
    private boolean perfilDemo;

    /** E-mail de acesso. Nulo para os passageiros de enchimento da demo. */
    @Column(unique = true, length = 120)
    private String email;

    /** Senha em hash BCrypt (nunca em texto puro). */
    @Column(name = "SENHA_HASH", length = 100)
    private String senhaHash;

    protected Passageiro() {
    }

    public Passageiro(Long id, String nome, boolean prioridade, boolean perfilDemo) {
        this(id, nome, prioridade, perfilDemo, null, null);
    }

    public Passageiro(Long id, String nome, boolean prioridade, boolean perfilDemo, String email, String senhaHash) {
        this.id = id;
        this.nome = nome;
        this.prioridade = prioridade;
        this.perfilDemo = perfilDemo;
        this.email = email == null ? null : email.trim().toLowerCase();
        this.senhaHash = senhaHash;
    }

    public Long getId() { return id; }
    public String getNome() { return nome; }
    public boolean isPrioridade() { return prioridade; }
    public boolean isPerfilDemo() { return perfilDemo; }
    public String getEmail() { return email; }
    public String getSenhaHash() { return senhaHash; }
}
