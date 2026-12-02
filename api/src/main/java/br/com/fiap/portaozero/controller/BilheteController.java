package br.com.fiap.portaozero.controller;

import br.com.fiap.portaozero.dto.AnaliseBagagemResponse;
import br.com.fiap.portaozero.dto.BagagemRequest;
import br.com.fiap.portaozero.dto.BilheteResponse;
import br.com.fiap.portaozero.dto.EventoResponse;
import br.com.fiap.portaozero.dto.ListaBagagensResponse;
import br.com.fiap.portaozero.dto.NovaViagemRequest;
import br.com.fiap.portaozero.service.BagagemService;
import br.com.fiap.portaozero.service.BilheteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Rotas do bilhete: adicionar viagem (reservar poltrona), cancelar, detalhe com QR,
 * check-in ("Cheguei na rodoviaria"), avisos em tempo real e bagagem expressa.
 */
@RestController
@RequestMapping("/api/bilhetes")
@Tag(name = "Bilhetes", description = "Check-in, QR, avisos e bagagem do passageiro")
public class BilheteController {

    private final BilheteService bilheteService;
    private final BagagemService bagagemService;

    public BilheteController(BilheteService bilheteService, BagagemService bagagemService) {
        this.bilheteService = bilheteService;
        this.bagagemService = bagagemService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Adicionar viagem: reserva a poltrona escolhida (409 se ja estiver ocupada)")
    public BilheteResponse reservar(@Valid @RequestBody NovaViagemRequest pedido) {
        return bilheteService.reservar(pedido);
    }

    @DeleteMapping("/{codigo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Cancela a viagem antes do embarque e libera a poltrona")
    public void cancelar(@PathVariable String codigo) {
        bilheteService.cancelar(codigo);
    }

    @GetMapping("/{codigo}")
    @Operation(summary = "Detalhe do bilhete com QR assinado e portao recomendado")
    public BilheteResponse buscar(@PathVariable String codigo) {
        return bilheteService.buscar(codigo);
    }

    @PostMapping("/{codigo}/checkin")
    @Operation(summary = "Cheguei na rodoviaria: faz o check-in e indica o portao mais rapido")
    public BilheteResponse checkin(@PathVariable String codigo) {
        return bilheteService.checkin(codigo);
    }

    @GetMapping("/{codigo}/eventos")
    @Operation(summary = "Avisos do bilhete com id maior que 'desde' (o app consulta a cada 3 s)")
    public List<EventoResponse> eventos(@PathVariable String codigo,
                                        @RequestParam(defaultValue = "0") long desde) {
        return bilheteService.eventos(codigo, desde);
    }

    @GetMapping("/{codigo}/bagagens")
    @Operation(summary = "Bagagens declaradas e quanto da franquia ANTT ja foi usado")
    public ListaBagagensResponse bagagens(@PathVariable String codigo) {
        return bagagemService.listar(codigo);
    }

    @PostMapping("/{codigo}/bagagens")
    @Operation(summary = "Declara uma bagagem: 201 com etiqueta se estiver na franquia, 200 com os motivos se nao")
    public ResponseEntity<AnaliseBagagemResponse> declarar(@PathVariable String codigo,
                                                           @Valid @RequestBody BagagemRequest pedido) {
        AnaliseBagagemResponse analise = bagagemService.declarar(codigo, pedido);
        return ResponseEntity.status(analise.aprovada() ? HttpStatus.CREATED : HttpStatus.OK).body(analise);
    }
}
