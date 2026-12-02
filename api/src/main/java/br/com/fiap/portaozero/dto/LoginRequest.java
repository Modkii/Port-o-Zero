package br.com.fiap.portaozero.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * E-mail e senha da tela "Entrar".
 */
public record LoginRequest(
        @NotBlank(message = "informe seu e-mail") String email,
        @NotBlank(message = "informe sua senha") String senha) {

    public LoginRequest {
        email = email == null ? null : email.trim();
    }
}
