package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Dados do cadastro de conta (nome, e-mail, senha de 6+ caracteres e prioridade).
 */
public record CadastroRequest(
        @NotBlank(message = "informe seu nome") @Size(min = 2, max = 100, message = "entre 2 e 100 letras") String nome,
        @NotBlank(message = "informe seu e-mail") @Email(message = "e-mail invalido") @Size(max = 120) String email,
        @NotBlank(message = "crie uma senha") @Size(min = 6, max = 60, message = "minimo de 6 caracteres") String senha,
        boolean prioridade) {

    /** Remove espacos das pontas antes da validacao (" ana@x.com " vira "ana@x.com"). */
    public CadastroRequest {
        nome = nome == null ? null : nome.trim();
        email = email == null ? null : email.trim();
    }
}
