package br.com.fiap.portaozero.service;

import br.com.fiap.portaozero.dto.BilheteResponse;
import br.com.fiap.portaozero.dto.CadastroRequest;
import br.com.fiap.portaozero.dto.LoginRequest;
import br.com.fiap.portaozero.dto.PassageiroResponse;
import br.com.fiap.portaozero.exception.ConflitoException;
import br.com.fiap.portaozero.exception.NaoAutorizadoException;
import br.com.fiap.portaozero.exception.NaoEncontradoException;
import br.com.fiap.portaozero.model.Passageiro;
import br.com.fiap.portaozero.repository.BilheteRepository;
import br.com.fiap.portaozero.repository.PassageiroRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Conta do passageiro: cadastro (e-mail unico, senha em BCrypt), login e "Minhas viagens".
 */
@Service
public class PassageiroService {

    private final PassageiroRepository passageiroRepository;
    private final BilheteRepository bilheteRepository;
    private final Mapeador mapeador;
    private final PasswordEncoder passwordEncoder;
    private final ExecutorSerial serial;

    public PassageiroService(PassageiroRepository passageiroRepository, BilheteRepository bilheteRepository,
                             Mapeador mapeador, PasswordEncoder passwordEncoder, ExecutorSerial serial) {
        this.serial = serial;
        this.passageiroRepository = passageiroRepository;
        this.bilheteRepository = bilheteRepository;
        this.mapeador = mapeador;
        this.passwordEncoder = passwordEncoder;
    }

    /** Cria a conta do passageiro (senha guardada em hash BCrypt). */
    public PassageiroResponse cadastrar(CadastroRequest pedido) {
        // O hash (lento de proposito) e feito fora da trava; so a gravacao e serializada.
        String hash = passwordEncoder.encode(pedido.senha());
        return serial.executar(() -> cadastrarAgora(pedido, hash));
    }

    private PassageiroResponse cadastrarAgora(CadastroRequest pedido, String hash) {
        String email = pedido.email().trim().toLowerCase();
        if (passageiroRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflitoException("Já existe uma conta com este e-mail. Entre com sua senha.");
        }
        Passageiro novo = new Passageiro(passageiroRepository.maiorId() + 1, pedido.nome().trim(), pedido.prioridade(),
                false, email, hash);
        return mapeador.passageiro(passageiroRepository.save(novo));
    }

    @Transactional(readOnly = true)
    public PassageiroResponse entrar(LoginRequest pedido) {
        return passageiroRepository.findByEmailIgnoreCase(pedido.email().trim())
                .filter(p -> p.getSenhaHash() != null && passwordEncoder.matches(pedido.senha(), p.getSenhaHash()))
                .map(mapeador::passageiro)
                .orElseThrow(() -> new NaoAutorizadoException("E-mail ou senha incorretos."));
    }

    @Transactional(readOnly = true)
    public List<PassageiroResponse> perfisDemo() {
        return passageiroRepository.findByPerfilDemoTrueOrderByIdAsc().stream().map(mapeador::passageiro).toList();
    }

    @Transactional(readOnly = true)
    public PassageiroResponse buscar(Long id) {
        return passageiroRepository.findById(id).map(mapeador::passageiro)
                .orElseThrow(() -> new NaoEncontradoException("Passageiro " + id + " não encontrado"));
    }

    @Transactional(readOnly = true)
    public List<BilheteResponse> bilhetes(Long passageiroId) {
        if (!passageiroRepository.existsById(passageiroId)) {
            throw new NaoEncontradoException("Passageiro " + passageiroId + " não encontrado");
        }
        return bilheteRepository.findByPassageiroIdOrderByPartidaHorarioAsc(passageiroId).stream()
                .map(mapeador::bilhete).toList();
    }
}
