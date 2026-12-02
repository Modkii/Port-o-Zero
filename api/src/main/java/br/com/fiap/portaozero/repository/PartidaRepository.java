package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Partida;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

/**
 * Acesso as partidas, sempre ordenadas por horario.
 */
public interface PartidaRepository extends JpaRepository<Partida, Long> {

    List<Partida> findAllByOrderByHorarioAsc();

    @Query("select coalesce(max(p.id), 0) from Partida p")
    long maiorId();
}
