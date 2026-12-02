package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Terminal;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Acesso ao terminal rodoviario (na demo, um so: Tiete).
 */
public interface TerminalRepository extends JpaRepository<Terminal, Long> {
}
