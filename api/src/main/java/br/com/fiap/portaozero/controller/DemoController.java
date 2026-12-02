package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.MensagemResponse;
import br.com.fiap.portaozero.service.DadosDemoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Utilidade da demonstracao: recria os dados de exemplo com horarios a partir de agora.
 * Usado pelo botao "Reiniciar demo" do painel e pelas baterias de teste.
 */
@RestController
@RequestMapping("/api/demo")
@Tag(name = "Demo", description = "Volta os dados ao estado inicial antes de cada apresentacao")
public class DemoController {

    private final DadosDemoService dadosDemoService;

    public DemoController(DadosDemoService dadosDemoService) {
        this.dadosDemoService = dadosDemoService;
    }

    @PostMapping("/reset")
    @Operation(summary = "Recria os dados de exemplo (horarios recalculados a partir de agora)")
    public MensagemResponse reset() {
        dadosDemoService.recriar();
        return MensagemResponse.de("Dados da demo recriados.");
    }
}
