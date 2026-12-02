package br.com.fiap.portaozero.repository;

import br.com.fiap.portaozero.model.Passageiro;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

/**
 * Acesso aos passageiros (busca por e-mail no login/cadastro e contas de demonstracao).
 */
public interface PassageiroRepository extends JpaRepository<Passageiro, Long> {

    List<Passageiro> findByPerfilDemoTrueOrderByIdAsc();

    Optional<Passageiro> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Query("select coalesce(max(p.id), 0) from Passageiro p")
    long maiorId();
}
