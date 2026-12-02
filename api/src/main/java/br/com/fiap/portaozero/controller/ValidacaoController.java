package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.ValidacaoRequest;
import br.com.fiap.portaozero.dto.ValidacaoResponse;
import br.com.fiap.portaozero.service.ValidacaoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Validacao no portao de embarque (tela do Fiscal): recebe o QR lido pela camera
 * ou o codigo digitado e responde LIBERADO ou NEGADO com o motivo.
 */
@RestController
@RequestMapping("/api/validacoes")
@Tag(name = "Validacao", description = "Fiscal de embarque le o QR no portao")
public class ValidacaoController {

    private final ValidacaoService validacaoService;

    public ValidacaoController(ValidacaoService validacaoService) {
        this.validacaoService = validacaoService;
    }

    @PostMapping
    @Operation(summary = "Valida o QR (ou o codigo digitado): resultado LIBERADO ou NEGADO com o motivo")
    public ValidacaoResponse validar(@RequestBody ValidacaoRequest pedido) {
        return validacaoService.validar(pedido);
    }
}
