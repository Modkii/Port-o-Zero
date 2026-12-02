package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.FilaRequest;
import br.com.fiap.portaozero.dto.MensagemResponse;
import br.com.fiap.portaozero.dto.NovaPartidaRequest;
import br.com.fiap.portaozero.dto.PartidaResponse;
import br.com.fiap.portaozero.dto.PainelResponse;
import br.com.fiap.portaozero.dto.PlataformaRequest;
import br.com.fiap.portaozero.dto.PortaoPainel;
import br.com.fiap.portaozero.service.PainelService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Operacao do terminal (painel web em /painel): resumo com KPIs, cadastro de partida,
 * troca de plataforma, abertura de embarque e simulacao das filas dos portoes.
 */
@RestController
@RequestMapping("/api/painel")
@Tag(name = "Painel do terminal", description = "Operacao: partidas, filas e avisos em tempo real")
public class PainelController {

    private final PainelService painelService;

    public PainelController(PainelService painelService) {
        this.painelService = painelService;
    }

    @GetMapping("/resumo")
    @Operation(summary = "Visao geral: partidas, filas por portao e KPI de tempo economizado")
    public PainelResponse resumo() {
        return painelService.resumo();
    }

    @PostMapping("/partidas")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Cadastra uma partida de hoje (horario HH:mm no futuro); aparece no app em Nova viagem")
    public PartidaResponse cadastrarPartida(@Valid @RequestBody NovaPartidaRequest pedido) {
        return painelService.cadastrarPartida(pedido);
    }

    @PutMapping("/partidas/{id}/plataforma")
    @Operation(summary = "Troca a plataforma e avisa os passageiros no app")
    public MensagemResponse trocarPlataforma(@PathVariable Long id, @Valid @RequestBody PlataformaRequest pedido) {
        return painelService.trocarPlataforma(id, pedido.plataforma());
    }

    @PostMapping("/partidas/{id}/embarque")
    @Operation(summary = "Abre o embarque e avisa os passageiros no app")
    public MensagemResponse abrirEmbarque(@PathVariable Long id) {
        return painelService.abrirEmbarque(id);
    }

    @PutMapping("/portoes/{id}/fila")
    @Operation(summary = "Atualiza a fila de um portao (simula o movimento do terminal)")
    public PortaoPainel atualizarFila(@PathVariable Long id, @Valid @RequestBody FilaRequest pedido) {
        return painelService.atualizarFila(id, pedido.fila());
    }
}
