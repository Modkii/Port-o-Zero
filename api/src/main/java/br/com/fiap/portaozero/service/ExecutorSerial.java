package br.com.fiap.portaozero.service;

import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.concurrent.locks.ReentrantLock;
import java.util.function.Supplier;

/**
 * Executa as operacoes que ALTERAM dados uma de cada vez, com o commit acontecendo dentro da trava.
 * Evita corridas como: o mesmo QR liberado duas vezes por dois fiscais, malas simultaneas estourando
 * a franquia ou duas pessoas levando a mesma poltrona. As leituras continuam em paralelo.
 * (O MVP roda em uma instancia; com varias instancias, trocar por lock pessimista no banco.)
 */
@Component
public class ExecutorSerial {

    private final ReentrantLock trava = new ReentrantLock(true);
    private final TransactionTemplate transacao;

    public ExecutorSerial(TransactionTemplate transacao) {
        this.transacao = transacao;
    }

    public <T> T executar(Supplier<T> acao) {
        trava.lock();
        try {
            return transacao.execute(status -> acao.get());
        } finally {
            trava.unlock();
        }
    }

    public void executar(Runnable acao) {
        executar(() -> {
            acao.run();
            return null;
        });
    }
}
