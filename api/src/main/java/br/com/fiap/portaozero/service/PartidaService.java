package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.PartidaResponse;
import br.com.fiap.portaozero.dto.PoltronasResponse;
import br.com.fiap.portaozero.exception.NaoEncontradoException;
import br.com.fiap.portaozero.model.Partida;
import br.com.fiap.portaozero.repository.BilheteRepository;
import br.com.fiap.portaozero.repository.PartidaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Lista as partidas do dia e monta o mapa de poltronas (1 a 4 sao preferenciais).
 */
@Service
public class PartidaService {

    /** Poltronas perto da porta, indicadas para passageiros com prioridade. */
    static final List<Integer> PREFERENCIAIS = List.of(1, 2, 3, 4);

    private final PartidaRepository partidaRepository;
    private final BilheteRepository bilheteRepository;
    private final Mapeador mapeador;

    public PartidaService(PartidaRepository partidaRepository, BilheteRepository bilheteRepository, Mapeador mapeador) {
        this.partidaRepository = partidaRepository;
        this.bilheteRepository = bilheteRepository;
        this.mapeador = mapeador;
    }

    @Transactional(readOnly = true)
    public PoltronasResponse poltronas(Long partidaId) {
        Partida partida = partidaRepository.findById(partidaId)
                .orElseThrow(() -> new NaoEncontradoException("Partida " + partidaId + " não encontrada"));
        return new PoltronasResponse(partida.getId(), partida.getCapacidade(),
                bilheteRepository.poltronasOcupadas(partidaId), PREFERENCIAIS);
    }

    @Transactional(readOnly = true)
    public List<PartidaResponse> listar() {
        return partidaRepository.findAllByOrderByHorarioAsc().stream().map(mapeador::partida).toList();
    }
}
