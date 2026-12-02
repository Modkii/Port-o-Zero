package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.LoginRequest;
import br.com.fiap.portaozero.dto.PassageiroResponse;
import br.com.fiap.portaozero.service.PassageiroService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Login do passageiro (e-mail + senha conferidos com BCrypt).
 * Nao ha token: o app guarda a conta no aparelho e confere em GET /api/passageiros/{id} ao abrir.
 */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Acesso", description = "Login do passageiro")
public class AuthController {

    private final PassageiroService passageiroService;

    public AuthController(PassageiroService passageiroService) {
        this.passageiroService = passageiroService;
    }

    @PostMapping("/login")
    @Operation(summary = "Entra com e-mail e senha (401 se estiverem incorretos)")
    public PassageiroResponse entrar(@Valid @RequestBody LoginRequest pedido) {
        return passageiroService.entrar(pedido);
    }
}
