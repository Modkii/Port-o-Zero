import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowRight, Bus, ChevronRight, Clock, Footprints, LogOut, MapPin, Plus, Server, Ticket, Users, XCircle } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Etiqueta, { statusBilhete, statusPartida } from '../components/Etiqueta';
import Botao from '../components/Botao';
import IconeVidro from '../components/IconeVidro';
import AvisoConexao from '../components/AvisoConexao';
import { Carregando, Vazio } from '../components/Estado';
import Tela from '../components/Tela';
import { useSessao } from '../context/SessaoContext';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { chaves, salvar } from '../services/cache';
import { cores, espaco, raio } from '../theme/tokens';
import { contagem, duracao, hora, primeiroNome, saudacao } from '../utils/formato';
import { proximaViagem } from '../utils/viagens';
import { useAvisos } from '../context/AvisosContext';


export default function ViagensScreen({ navigation, route }) {
  const { passageiro, sair } = useSessao();
  const { versao } = useAvisos();
  const chave = chaves.bilhetes(passageiro.id);
  const { dados: bilhetes, setDados, carregando, atualizando, erro, offline, salvoEm, recarregar } = useDadosComCache(
    chave, () => api.bilhetesDoPassageiro(passageiro.id), { intervalo: 10000 });
  const [selecionado, setSelecionado] = useState(null);
  const [acao, setAcao] = useState(null);
  const [erroAcao, setErroAcao] = useState(null);
  const [confirmandoCancelar, setConfirmandoCancelar] = useState(false);

  // Ao voltar para a aba (ex.: depois de adicionar uma viagem), atualiza a lista.
  useFocusEffect(useCallback(() => { recarregar({ silencioso: true }); }, [recarregar]));

  // Quando chega um aviso que muda a viagem (plataforma, embarque), atualiza na hora.
  useEffect(() => { if (versao) recarregar({ silencioso: true }); }, [versao, recarregar]);

  useEffect(() => {
    const codigo = route?.params?.selecionar;
    if (codigo) {
      setSelecionado(codigo);
      navigation.setParams({ selecionar: undefined });
    }
  }, [route?.params?.selecionar, navigation]);

  const foco = bilhetes?.find((b) => b.codigo === selecionado) || proximaViagem(bilhetes);
  const outras = (bilhetes || []).filter((b) => b !== foco);

  useEffect(() => { setConfirmandoCancelar(false); setErroAcao(null); }, [foco?.codigo]);

  async function guardar(lista) {
    setDados(lista);
    await salvar(chave, { dados: lista, salvoEm: new Date().toISOString() });
  }

  async function cheguei() {
    setAcao('checkin');
    setErroAcao(null);
    try {
      const atualizado = await api.checkin(foco.codigo);
      await guardar(bilhetes.map((b) => (b.codigo === atualizado.codigo ? atualizado : b)));
    } catch (e) {
      setErroAcao(e.semConexao ? 'Sem conexão: tente de novo quando o sinal voltar.' : e.message);
    } finally {
      setAcao(null);
    }
  }

  async function cancelar() {
    setAcao('cancelar');
    setErroAcao(null);
    try {
      await api.cancelar(foco.codigo);
      setSelecionado(null);
      await guardar(bilhetes.filter((b) => b.codigo !== foco.codigo));
    } catch (e) {
      setErroAcao(e.semConexao ? 'Sem conexão: não foi possível cancelar agora.' : e.message);
    } finally {
      setAcao(null);
      setConfirmandoCancelar(false);
    }
  }

  const novaViagem = () => navigation.navigate('NovaViagem');
  // 404 no passageiro = a conta nao existe mais no servidor (ex.: a demo foi reiniciada).
  // Segunda protecao: bilhetes de outra pessoa (mesmo numero de conta, outro e-mail) nunca sao mostrados.
  const deOutraPessoa = Boolean(passageiro.email) && (bilhetes || []).some((b) => b.passageiro?.email && b.passageiro.email !== passageiro.email);
  const contaSumiu = deOutraPessoa || (erro?.status === 404 && /^Passageiro/.test(erro.message));
  useEffect(() => { if (deOutraPessoa) sair(); }, [deOutraPessoa, sair]);

  return (
    <Tela aoAtualizar={() => recarregar()} atualizando={atualizando} comAbas>
      <View style={styles.cabecalho}>
        <View style={styles.flex}>
          <Texto variante="legenda">{saudacao()},</Texto>
          <Texto variante="titulo">{primeiroNome(passageiro.nome)}</Texto>
        </View>
        <IconeVidro icone={Plus} onPress={novaViagem} rotulo="Adicionar viagem" destaque />
        <IconeVidro icone={Server} onPress={() => navigation.navigate('Servidor')} rotulo="Servidor do terminal" />
        <IconeVidro icone={LogOut} onPress={sair} rotulo="Sair da conta" />
      </View>

      {offline ? <AvisoConexao salvoEm={salvoEm} /> : null}
      {contaSumiu ? (
        <Cartao>
          <Vazio icone={LogOut} titulo="Sua conta não foi encontrada" texto="O servidor do terminal foi reiniciado e esta conta não existe mais. Entre de novo ou crie outra conta." acao="Entrar novamente" aoAgir={sair} />
        </Cartao>
      ) : null}
      {carregando && !bilhetes ? <Carregando texto="Buscando suas viagens..." /> : null}
      {!bilhetes && erro && !carregando && !contaSumiu ? (
        <Vazio icone={Bus} titulo="Não foi possível carregar suas viagens" texto={erro.message} acao="Tentar de novo" aoAgir={() => recarregar()} />
      ) : null}
      {bilhetes && bilhetes.length === 0 && !contaSumiu ? (
        <Cartao>
          <Vazio icone={Ticket} titulo="Você ainda não tem viagens" texto="Adicione a passagem que você comprou: escolha a partida e a poltrona." acao="Adicionar viagem" aoAgir={novaViagem} />
        </Cartao>
      ) : null}

      {foco && !contaSumiu ? (
        <CartaoViagem
          bilhete={foco}
          acao={acao}
          erroAcao={erroAcao}
          confirmandoCancelar={confirmandoCancelar}
          aoChegar={cheguei}
          aoPedirCancelar={() => setConfirmandoCancelar(true)}
          aoDesistirCancelar={() => setConfirmandoCancelar(false)}
          aoCancelar={cancelar}
          aoVerBilhete={() => navigation.navigate('Bilhete', { codigo: foco.codigo })}
          aoBagagem={() => navigation.navigate('Bagagem', { codigo: foco.codigo })}
        />
      ) : null}

      {outras.length > 0 && !contaSumiu ? (
        <View style={styles.lista}>
          <Texto variante="rotulo">Outras viagens</Texto>
          {outras.map((b) => (
            <Pressable key={b.codigo} onPress={() => setSelecionado(b.codigo)} accessibilityRole="button" accessibilityLabel={`Ver viagem para ${b.partida.destino}`}>
              {({ pressed }) => (
                <Cartao style={[styles.outra, pressed && styles.pressionado]}>
                  <View style={styles.horaMini}><Texto variante="forte">{hora(b.partida.horario)}</Texto></View>
                  <View style={styles.flex}>
                    <Texto variante="forte" numberOfLines={1}>{b.partida.destino}</Texto>
                    <Texto variante="legenda" numberOfLines={1}>plataforma {b.partida.plataforma} · poltrona {b.poltrona}</Texto>
                    <View style={styles.statusLinha}>
                      <View style={[styles.ponto, { backgroundColor: corStatus(b.status) }]} />
                      <Texto variante="legenda" cor={corStatus(b.status)}>{statusBilhete(b.status).texto}</Texto>
                    </View>
                  </View>
                  <ChevronRight size={18} color={cores.texto3} />
                </Cartao>
              )}
            </Pressable>
          ))}
        </View>
      ) : null}

      {bilhetes && bilhetes.length > 0 && !contaSumiu ? (
        <Botao titulo="Adicionar viagem" icone={Plus} variante="secundario" onPress={novaViagem} />
      ) : null}
    </Tela>
  );
}

function CartaoViagem({ bilhete, acao, erroAcao, confirmandoCancelar, aoChegar, aoPedirCancelar, aoDesistirCancelar, aoCancelar, aoVerBilhete, aoBagagem }) {
  const { partida, recomendacao } = bilhete;
  const melhor = recomendacao?.melhor;
  const podeCancelar = bilhete.status !== 'EMBARCADO';
  return (
    <Cartao destaque style={styles.hero}>
      <View style={styles.linha}>
        <Etiqueta {...statusPartida(partida.status)} />
        <Etiqueta {...statusBilhete(bilhete.status)} />
      </View>

      <View>
        <Texto variante="legenda">{partida.origem}</Texto>
        <View style={styles.rota}>
          <ArrowRight size={20} color={cores.primaria} strokeWidth={2.6} />
          <Texto variante="display" style={styles.flex}>{partida.destino}</Texto>
        </View>
        <Texto variante="legenda">{partida.viacao} · ônibus {partida.prefixoOnibus}</Texto>
      </View>

      <View style={styles.grade}>
        <Info rotulo="Partida" valor={hora(partida.horario)} />
        <Info rotulo="Plataforma" valor={String(partida.plataforma)} />
        <Info rotulo="Poltrona" valor={String(bilhete.poltrona)} />
      </View>
      <View style={styles.dado}>
        <Clock size={15} color={cores.primaria} />
        <Texto variante="legenda" cor={cores.texto2} style={styles.flex}>
          {contagem(partida.horario)} · embarque abre às {hora(partida.embarqueAbreEm)} · bilhete {bilhete.codigo}
        </Texto>
      </View>

      {bilhete.status === 'CHECKIN' && melhor ? (
        <View style={styles.rotaPortao}>
          <Texto variante="rotulo" cor={cores.primaria}>Seu caminho mais rápido</Texto>
          <Texto variante="subtitulo">Vá pelo {melhor.portaoNome}</Texto>
          <View style={styles.linha}>
            <View style={styles.dado}><Users size={15} color={cores.texto2} /><Texto variante="legenda">fila {duracao(melhor.esperaSeg)}{melhor.filaPreferencial ? ' (preferencial)' : ''}</Texto></View>
            <View style={styles.dado}><Footprints size={15} color={cores.texto2} /><Texto variante="legenda">caminhada {duracao(melhor.caminhadaSeg)}</Texto></View>
          </View>
          {recomendacao.economiaSeg >= 60 ? (
            <Etiqueta texto={`${duracao(recomendacao.economiaSeg)} mais rápido que o portão mais lento`} tom="sucesso" />
          ) : null}
        </View>
      ) : null}

      {bilhete.status === 'EMITIDO' ? (
        <View style={styles.acoes}>
          <Botao titulo="Cheguei na rodoviária" icone={MapPin} onPress={aoChegar} carregando={acao === 'checkin'} />
          <Botao titulo="Ver bilhete (QR)" icone={Ticket} variante="suave" onPress={aoVerBilhete} />
          <Texto variante="legenda" style={styles.centro}>Na versão final o app faz isso sozinho ao entrar no raio de 500 m do terminal.</Texto>
        </View>
      ) : null}
      {bilhete.status === 'CHECKIN' ? (
        <View style={styles.acoes}>
          <Botao titulo="Abrir bilhete (QR)" icone={Ticket} onPress={aoVerBilhete} />
          <Botao titulo="Declarar bagagem" variante="suave" onPress={aoBagagem} />
        </View>
      ) : null}
      {bilhete.status === 'EMBARCADO' ? (
        <Texto variante="forte" cor={cores.sucesso} style={styles.centro}>Embarque confirmado. Boa viagem!</Texto>
      ) : null}

      {podeCancelar && !confirmandoCancelar ? (
        <Pressable onPress={aoPedirCancelar} style={styles.cancelar} accessibilityRole="button">
          <XCircle size={15} color={cores.texto3} />
          <Texto variante="legenda">Cancelar viagem</Texto>
        </Pressable>
      ) : null}
      {confirmandoCancelar ? (
        <View style={styles.confirmar}>
          <Texto variante="forte" cor={cores.perigo} style={styles.centro}>Cancelar a viagem para {partida.destino}? A poltrona {bilhete.poltrona} fica livre.</Texto>
          <View style={styles.linhaBotoes}>
            <Botao titulo="Voltar" variante="secundario" compacto onPress={aoDesistirCancelar} style={styles.flex} />
            <Botao titulo="Sim, cancelar" variante="perigoForte" compacto onPress={aoCancelar} carregando={acao === 'cancelar'} style={styles.flex} />
          </View>
        </View>
      ) : null}
      {erroAcao ? <Texto variante="legenda" cor={cores.perigo} style={styles.centro}>{erroAcao}</Texto> : null}
    </Cartao>
  );
}

const corStatus = (status) => (status === 'EMBARCADO' ? cores.sucesso : status === 'CHECKIN' ? cores.primaria : cores.texto3);

function Info({ rotulo, valor }) {
  return (
    <View style={styles.info} accessible accessibilityLabel={`${rotulo} ${valor}`}>
      <Texto variante="rotulo" numberOfLines={1} style={styles.rotuloInfo}>{rotulo}</Texto>
      <Texto variante="numero" numberOfLines={1} style={styles.valorInfo}>{valor}</Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  flex: { flex: 1 },
  hero: { gap: espaco.lg, padding: espaco.xl - 4 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, alignItems: 'center' },
  rota: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, marginVertical: 2 },
  grade: { flexDirection: 'row', gap: espaco.sm },
  info: { flex: 1, backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: raio.md, paddingVertical: espaco.md, paddingHorizontal: espaco.sm, gap: 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  rotuloInfo: { letterSpacing: 0.3, fontSize: 10 },
  valorInfo: { fontSize: 23, lineHeight: 28 },
  rotaPortao: { backgroundColor: 'rgba(91,46,230,0.08)', borderRadius: raio.md, padding: espaco.lg, gap: espaco.sm, borderWidth: 1, borderColor: 'rgba(91,46,230,0.12)' },
  dado: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  acoes: { gap: espaco.sm },
  centro: { textAlign: 'center' },
  cancelar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: espaco.xs },
  confirmar: { gap: espaco.sm, padding: espaco.md, borderRadius: raio.md, backgroundColor: 'rgba(253,231,229,0.7)' },
  linhaBotoes: { flexDirection: 'row', gap: espaco.sm },
  lista: { gap: espaco.sm },
  outra: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, paddingVertical: espaco.md },
  statusLinha: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  ponto: { width: 7, height: 7, borderRadius: 4 },
  horaMini: { paddingHorizontal: espaco.sm, paddingVertical: 6, borderRadius: raio.sm, backgroundColor: 'rgba(91,46,230,0.08)' },
  pressionado: { transform: [{ scale: 0.985 }] },
});
