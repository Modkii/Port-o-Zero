package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Portao;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Acesso aos portoes de acesso ao embarque do terminal.
 */
public interface PortaoRepository extends JpaRepository<Portao, Long> {

    List<Portao> findAllByOrderByIdAsc();
}
