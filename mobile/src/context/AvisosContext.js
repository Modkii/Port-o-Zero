import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { api } from '../services/api';
import { ler, salvar } from '../services/cache';
import { useSessao } from './SessaoContext';

const INTERVALO_AVISOS = 3000;
const INTERVALO_BILHETES = 10000;
const MAXIMO_AVISOS = 60;
/** Avisos que mudam a viagem: as telas recarregam os bilhetes quando um deles chega. */
const MUDAM_VIAGEM = ['PLATAFORMA_ALTERADA', 'EMBARQUE_ABERTO', 'EMBARCADO', 'CHECKIN'];

const AvisosContext = createContext({ avisos: [], naoLidos: 0, novo: null, versao: 0, marcarLidos: () => {}, dispensarNovo: () => {} });

/**
 * Avisos em tempo real: consulta o terminal a cada 3 s pelos eventos novos de cada bilhete
 * (troca de plataforma, embarque aberto, check-in, bagagem, embarque confirmado).
 * Mantem a lista, o contador de nao lidos e o aviso "novo" que aparece no banner do topo.
 */
export function AvisosProvider({ children }) {
  const { passageiro } = useSessao();
  const [avisos, setAvisos] = useState([]);
  const [lidoAte, setLidoAte] = useState(0);
  const [novo, setNovo] = useState(null);
  const [versao, setVersao] = useState(0);
  const ultimoId = useRef({});
  const bilhetes = useRef([]);
  const bilhetesCarregados = useRef(false);
  /** QR de cada bilhete na ultima consulta: se mudar, o bilhete foi recriado (demo reiniciada ou poltrona revendida). */
  const qrPorCodigo = useRef({});
  const primeiraRodada = useRef(true);
  const ocupado = useRef(false);
  const id = passageiro?.id;
  const chaveAvisos = id != null ? `pz:avisos:${id}` : null;
  const chaveLidos = id != null ? `pz:avisos-lidos:${id}` : null;

  // Troca de conta: zera tudo e carrega o que estava salvo deste passageiro.
  useEffect(() => {
    ultimoId.current = {};
    bilhetes.current = [];
    bilhetesCarregados.current = false;
    qrPorCodigo.current = {};
    primeiraRodada.current = true;
    setAvisos([]);
    setNovo(null);
    setLidoAte(0);
    if (!chaveAvisos) return;
    (async () => {
      const [salvos, lidos] = await Promise.all([ler(chaveAvisos), ler(chaveLidos)]);
      if (Array.isArray(salvos)) setAvisos(salvos);
      if (typeof lidos === 'number') setLidoAte(lidos);
    })();
  }, [chaveAvisos, chaveLidos]);

  const atualizarBilhetes = useCallback(async () => {
    if (id == null) return;
    try {
      bilhetes.current = await api.bilhetesDoPassageiro(id);
      bilhetesCarregados.current = true;
    } catch {
      // sem conexao: tenta de novo no proximo ciclo
    }
  }, [id]);

  const verificar = useCallback(async () => {
    if (id == null || ocupado.current) return;
    ocupado.current = true;
    try {
      if (!bilhetesCarregados.current) await atualizarBilhetes();
      if (!bilhetesCarregados.current) return; // sem conexao: mantem os avisos salvos como estao
      // Bilhete novo ou recriado: busca o historico inteiro e ele substitui o que estava salvo.
      const recriados = new Set();
      for (const b of bilhetes.current) {
        if (qrPorCodigo.current[b.codigo] !== b.qr) {
          recriados.add(b.codigo);
          ultimoId.current[b.codigo] = 0;
        }
      }
      const chegaram = [];
      const substituidos = new Set();
      for (const b of bilhetes.current) {
        try {
          const eventos = await api.eventos(b.codigo, ultimoId.current[b.codigo] || 0);
          const marcados = eventos.map((e) => ({ ...e, codigo: b.codigo, destino: b.partida.destino }));
          if (recriados.has(b.codigo)) {
            substituidos.add(b.codigo);
            qrPorCodigo.current[b.codigo] = b.qr;
          }
          if (eventos.length) {
            ultimoId.current[b.codigo] = eventos[eventos.length - 1].id;
            chegaram.push(...marcados);
          }
        } catch {
          // bilhete cancelado ou sem conexao: ignora neste ciclo
        }
      }
      const codigosAtuais = new Set(bilhetes.current.map((b) => b.codigo));
      setAvisos((anteriores) => {
        const mantidos = anteriores.filter((a) => codigosAtuais.has(a.codigo) && !substituidos.has(a.codigo));
        const mapa = new Map(mantidos.map((a) => [a.id, a]));
        chegaram.forEach((e) => mapa.set(e.id, e));
        const lista = [...mapa.values()].sort((a, b) => b.id - a.id).slice(0, MAXIMO_AVISOS);
        const mudou = lista.length !== anteriores.length || lista.some((a, i) => a.id !== anteriores[i]?.id);
        if (chaveAvisos && mudou) salvar(chaveAvisos, lista);
        return mudou ? lista : anteriores;
      });
      // Banner e vibracao so para avisos que chegaram agora (nao para o historico de um bilhete recriado).
      const aoVivo = chegaram.filter((e) => !substituidos.has(e.codigo));
      if (aoVivo.length && !primeiraRodada.current) {
        const ultimo = aoVivo.reduce((a, b) => (b.id > a.id ? b : a));
        setNovo(ultimo);
        if (Platform.OS !== 'web') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
      }
      if (!primeiraRodada.current && (aoVivo.some((e) => MUDAM_VIAGEM.includes(e.tipo)) || substituidos.size)) {
        setVersao((v) => v + 1);
      }
      if (substituidos.size) {
        // demo reiniciada: o banner antigo deixa de valer
        setNovo((atual) => (atual && substituidos.has(atual.codigo) ? null : atual));
      }
      primeiraRodada.current = false;
    } finally {
      ocupado.current = false;
    }
  }, [id, chaveAvisos, atualizarBilhetes]);

  useEffect(() => {
    if (id == null) return undefined;
    verificar();
    const avisosTimer = setInterval(verificar, INTERVALO_AVISOS);
    const bilhetesTimer = setInterval(atualizarBilhetes, INTERVALO_BILHETES);
    return () => {
      clearInterval(avisosTimer);
      clearInterval(bilhetesTimer);
    };
  }, [id, verificar, atualizarBilhetes]);

  const avisosRef = useRef(avisos);
  avisosRef.current = avisos;

  const marcarLidos = useCallback(() => {
    const maior = avisosRef.current.reduce((m, a) => Math.max(m, a.id), 0);
    setLidoAte((atual) => (maior > atual ? maior : atual));
    if (chaveLidos && maior > 0) salvar(chaveLidos, maior);
  }, [chaveLidos]);

  const dispensarNovo = useCallback(() => setNovo(null), []);
  const naoLidos = avisos.filter((a) => a.id > lidoAte).length;

  const valor = useMemo(
    () => ({ avisos, naoLidos, lidoAte, novo, versao, marcarLidos, dispensarNovo, atualizarBilhetes }),
    [avisos, naoLidos, lidoAte, novo, versao, marcarLidos, dispensarNovo, atualizarBilhetes],
  );
  return <AvisosContext.Provider value={valor}>{children}</AvisosContext.Provider>;
}

export const useAvisos = () => useContext(AvisosContext);
