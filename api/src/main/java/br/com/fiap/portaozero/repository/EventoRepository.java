package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Evento;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Acesso aos avisos (eventos) de cada bilhete, em ordem de id para a consulta incremental do app.
 */
public interface EventoRepository extends JpaRepository<Evento, Long> {

    List<Evento> findByBilheteIdAndIdGreaterThanOrderByIdAsc(Long bilheteId, Long desde);

    void deleteByBilheteId(Long bilheteId);
}
