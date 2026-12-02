package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.PartidaResponse;
import br.com.fiap.portaozero.dto.PoltronasResponse;
import br.com.fiap.portaozero.service.PartidaService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Partidas do dia (tela "Nova viagem") e mapa de poltronas de cada onibus.
 */
@RestController
@RequestMapping("/api/partidas")
@Tag(name = "Partidas", description = "Partidas do dia (o fiscal escolhe o onibus que esta embarcando)")
public class PartidaController {

    private final PartidaService partidaService;

    public PartidaController(PartidaService partidaService) {
        this.partidaService = partidaService;
    }

    @GetMapping
    @Operation(summary = "Lista as partidas do dia por horario")
    public List<PartidaResponse> listar() {
        return partidaService.listar();
    }

    @GetMapping("/{id}/poltronas")
    @Operation(summary = "Mapa de assentos: poltronas ocupadas e preferenciais")
    public PoltronasResponse poltronas(@PathVariable Long id) {
        return partidaService.poltronas(id);
    }
}
