import { useCallback, useEffect, useRef, useState } from 'react';
import { ler, salvar } from '../services/cache';

/**
 * Busca dados na API e guarda no cache. Se a API falhar, mostra o ultimo dado salvo
 * e marca offline = true (o app continua util sem sinal no terminal).
 */
export function useDadosComCache(chave, buscar, { intervalo = 0 } = {}) {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState(null);
  const [offline, setOffline] = useState(false);
  const [salvoEm, setSalvoEm] = useState(null);
  const buscarRef = useRef(buscar);
  buscarRef.current = buscar;

  const carregar = useCallback(async ({ silencioso = false } = {}) => {
    if (!chave) return;
    if (!silencioso) setAtualizando(true);
    try {
      const novo = await buscarRef.current();
      setDados(novo);
      setErro(null);
      setOffline(false);
      const agora = new Date().toISOString();
      setSalvoEm(agora);
      await salvar(chave, { dados: novo, salvoEm: agora });
    } catch (e) {
      setErro(e);
      setOffline(Boolean(e?.semConexao));
    } finally {
      setCarregando(false);
      setAtualizando(false);
    }
  }, [chave]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const cache = chave ? await ler(chave) : null;
      if (ativo && cache?.dados) {
        setDados(cache.dados);
        setSalvoEm(cache.salvoEm);
        setCarregando(false);
      }
      if (ativo) carregar({ silencioso: true });
    })();
    return () => {
      ativo = false;
    };
  }, [chave, carregar]);

  useEffect(() => {
    if (!intervalo) return undefined;
    const id = setInterval(() => carregar({ silencioso: true }), intervalo);
    return () => clearInterval(id);
  }, [intervalo, carregar]);

  return { dados, setDados, carregando, atualizando, erro, offline, salvoEm, recarregar: carregar };
}
