package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Bagagem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Acesso as bagagens declaradas de cada bilhete.
 */
public interface BagagemRepository extends JpaRepository<Bagagem, Long> {

    List<Bagagem> findByBilheteIdOrderByIdAsc(Long bilheteId);

    void deleteByBilheteId(Long bilheteId);
}
