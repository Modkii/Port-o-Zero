import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, definirServidor, servidorAtual } from '../services/api';
import { chaves, ler, remover, salvar } from '../services/cache';

/** Sessao: qual passageiro esta usando o app e qual servidor do terminal. */
const SessaoContext = createContext(null);

export function SessaoProvider({ children }) {
  const [passageiro, setPassageiro] = useState(null);
  const [servidor, setServidor] = useState(servidorAtual());
  const [carregando, setCarregando] = useState(true);

  /** Sai da conta e apaga os dados salvos dela neste aparelho. */
  const encerrar = useCallback(async (p) => {
    setPassageiro(null);
    await remover(chaves.passageiro);
    if (p?.id != null) await remover(chaves.bilhetes(p.id));
  }, []);

  useEffect(() => {
    (async () => {
      const [salvo, url] = await Promise.all([ler(chaves.passageiro), ler(chaves.servidor)]);
      if (url) {
        definirServidor(url);
        setServidor(servidorAtual());
      }
      // Confere a conta salva ANTES de abrir a area logada: a demo pode ter sido reiniciada e o numero
      // da conta reaproveitado por outra pessoa. Sem conexao, segue com a sessao salva (modo offline).
      let valido = Boolean(salvo);
      if (salvo) {
        try {
          const atual = await api.passageiro(salvo.id);
          if (salvo.email && atual.email !== salvo.email) valido = false;
        } catch (e) {
          // So invalida se o servidor disser que o PASSAGEIRO nao existe (404 de rota, por API antiga, nao conta).
          if (e.status === 404 && /^Passageiro/.test(e.message)) valido = false;
        }
      }
      if (valido) setPassageiro(salvo);
      else if (salvo) await encerrar(salvo);
      setCarregando(false);
    })();
  }, [encerrar]);

  const entrar = useCallback(async (p) => {
    setPassageiro(p);
    await salvar(chaves.passageiro, p);
  }, []);

  const sair = useCallback(() => encerrar(passageiro), [encerrar, passageiro]);

  const trocarServidor = useCallback(async (url) => {
    definirServidor(url);
    setServidor(servidorAtual());
    if (url) await salvar(chaves.servidor, servidorAtual());
    else await remover(chaves.servidor);
  }, []);

  const valor = useMemo(
    () => ({ passageiro, servidor, carregando, entrar, sair, trocarServidor }),
    [passageiro, servidor, carregando, entrar, sair, trocarServidor],
  );
  return <SessaoContext.Provider value={valor}>{children}</SessaoContext.Provider>;
}

export function useSessao() {
  const ctx = useContext(SessaoContext);
  if (!ctx) throw new Error('useSessao fora do SessaoProvider');
  return ctx;
}
