package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.BilheteResponse;
import br.com.fiap.portaozero.dto.CadastroRequest;
import br.com.fiap.portaozero.dto.PassageiroResponse;
import br.com.fiap.portaozero.service.PassageiroService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Conta do passageiro: cadastro, contas de demonstracao, dados da conta e "Minhas viagens".
 */
@RestController
@RequestMapping("/api/passageiros")
@Tag(name = "Passageiros", description = "Cadastro, contas de demonstracao e viagens do passageiro")
public class PassageiroController {

    private final PassageiroService passageiroService;

    public PassageiroController(PassageiroService passageiroService) {
        this.passageiroService = passageiroService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cria a conta do passageiro (409 se o e-mail ja existir)")
    public PassageiroResponse cadastrar(@Valid @RequestBody CadastroRequest pedido) {
        return passageiroService.cadastrar(pedido);
    }

    @GetMapping
    @Operation(summary = "Lista as contas de demonstracao (senha 123456)")
    public List<PassageiroResponse> listar() {
        return passageiroService.perfisDemo();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Dados do passageiro (o app confere a sessao salva ao abrir)")
    public PassageiroResponse buscar(@PathVariable Long id) {
        return passageiroService.buscar(id);
    }

    @GetMapping("/{id}/bilhetes")
    @Operation(summary = "Minhas viagens: bilhetes do passageiro, da proxima partida para a mais distante")
    public List<BilheteResponse> bilhetes(@PathVariable Long id) {
        return passageiroService.bilhetes(id);
    }
}
