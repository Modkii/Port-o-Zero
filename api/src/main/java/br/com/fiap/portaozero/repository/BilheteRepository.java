package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Bilhete;
import br.com.fiap.portaozero.model.StatusBilhete;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Acesso aos bilhetes: busca por codigo, viagens do passageiro e contagens usadas no painel.
 */
public interface BilheteRepository extends JpaRepository<Bilhete, Long> {

    Optional<Bilhete> findByCodigoIgnoreCase(String codigo);

    List<Bilhete> findByPassageiroIdOrderByPartidaHorarioAsc(Long passageiroId);

    List<Bilhete> findByPartidaId(Long partidaId);

    long countByPartidaId(Long partidaId);

    long countByPartidaIdAndStatus(Long partidaId, StatusBilhete status);

    long countByStatus(StatusBilhete status);

    boolean existsByCodigoIgnoreCase(String codigo);

    boolean existsByPartidaIdAndPoltrona(Long partidaId, int poltrona);

    boolean existsByPassageiroIdAndPartidaId(Long passageiroId, Long partidaId);

    @Query("select b.poltrona from Bilhete b where b.partida.id = :partidaId order by b.poltrona")
    List<Integer> poltronasOcupadas(@Param("partidaId") Long partidaId);

    @Query("select coalesce(max(b.id), 0) from Bilhete b")
    long maiorId();
}
