package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.Evento;
import br.com.fiap.portaozero.model.TipoEvento;
import br.com.fiap.portaozero.repository.EventoRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Publica e consulta os avisos de cada bilhete (o app busca os novos a cada 3 s).
 */
@Service
public class EventoService {

    private final EventoRepository eventoRepository;

    public EventoService(EventoRepository eventoRepository) {
        this.eventoRepository = eventoRepository;
    }

    public Evento publicar(Bilhete bilhete, TipoEvento tipo, String titulo, String mensagem) {
        return eventoRepository.save(new Evento(bilhete, tipo, titulo, mensagem, LocalDateTime.now()));
    }

    public List<Evento> desde(Bilhete bilhete, long ultimoId) {
        return eventoRepository.findByBilheteIdAndIdGreaterThanOrderByIdAsc(bilhete.getId(), ultimoId);
    }
}
