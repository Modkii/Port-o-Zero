import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import QRCode from 'react-native-qrcode-svg';
import { ArrowRight, BadgeCheck, ShieldCheck, Sun, Ticket } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Etiqueta, { statusBilhete } from '../components/Etiqueta';
import AvisoConexao from '../components/AvisoConexao';
import { Carregando, Vazio } from '../components/Estado';
import Vidro from '../components/Vidro';
import Tela from '../components/Tela';
import { useSessao } from '../context/SessaoContext';
import { useAvisos } from '../context/AvisosContext';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { chaves } from '../services/cache';
import { cores, espaco, raio } from '../theme/tokens';
import { hora } from '../utils/formato';
import { proximaViagem } from '../utils/viagens';

/** Bilhete com QR assinado. Fica salvo no celular: funciona sem internet no terminal. */
export default function BilheteScreen({ navigation, route }) {
  const { passageiro } = useSessao();
  const { versao } = useAvisos();
  const { width } = useWindowDimensions();
  const { dados: bilhetes, carregando, atualizando, offline, salvoEm, recarregar } = useDadosComCache(
    chaves.bilhetes(passageiro.id), () => api.bilhetesDoPassageiro(passageiro.id), { intervalo: 10000 });
  const [codigo, setCodigo] = useState(null);

  useEffect(() => {
    const pedido = route?.params?.codigo;
    if (pedido) {
      setCodigo(pedido);
      navigation.setParams({ codigo: undefined });
    }
  }, [route?.params?.codigo, navigation]);
  useEffect(() => { if (versao) recarregar({ silencioso: true }); }, [versao, recarregar]);

  const lista = bilhetes || [];
  const bilhete = lista.find((b) => b.codigo === codigo) || proximaViagem(lista);
  const tamanhoQr = Math.min(250, width - 128);

  return (
    <Tela comAbas aoAtualizar={() => recarregar()} atualizando={atualizando}>
      <Texto variante="titulo">Seu bilhete</Texto>
      {offline ? <AvisoConexao salvoEm={salvoEm} /> : null}
      {carregando && !bilhetes ? <Carregando texto="Carregando bilhete..." /> : null}
      {bilhetes && lista.length === 0 ? (
        <Cartao>
          <Vazio icone={Ticket} titulo="Nenhum bilhete ainda" texto="Adicione uma viagem para ver o QR de embarque aqui." acao="Adicionar viagem" aoAgir={() => navigation.navigate('NovaViagem')} />
        </Cartao>
      ) : null}

      {lista.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {lista.map((b) => {
            const ativo = b.codigo === bilhete?.codigo;
            return (
              <Pressable key={b.codigo} onPress={() => setCodigo(b.codigo)} accessibilityRole="tab" accessibilityState={{ selected: ativo }}>
                <Vidro raio={raio.pill} style={styles.chip} tintura={ativo ? 'rgba(91,46,230,0.92)' : undefined} sombra={false}>
                  <Texto variante="legenda" cor={ativo ? cores.branco : cores.tinta}>{b.partida.destino} · {hora(b.partida.horario)}</Texto>
                </Vidro>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {bilhete ? (
        <Vidro raio={raio.xl} style={styles.ticket}>
          <LinearGradient colors={[cores.primaria, cores.primariaEscura]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.topo}>
            <View style={styles.linhaTopo}>
              <Texto variante="legenda" cor="#DCD3FF">{bilhete.partida.origem}</Texto>
              <Texto variante="legenda" cor="#DCD3FF">{bilhete.partida.viacao}</Texto>
            </View>
            <View style={styles.rota}>
              <ArrowRight size={20} color={cores.branco} strokeWidth={2.6} />
              <Texto variante="titulo" cor={cores.branco} style={styles.flex} numberOfLines={1}>{bilhete.partida.destino}</Texto>
              <Texto variante="titulo" cor={cores.branco}>{hora(bilhete.partida.horario)}</Texto>
            </View>
          </LinearGradient>

          <View style={styles.corpo}>
            <View style={styles.qrCaixa} accessible accessibilityLabel={`QR do bilhete ${bilhete.codigo}`}>
              <QRCode value={bilhete.qr} size={tamanhoQr} color={cores.tinta} backgroundColor="#FFFFFF" ecl="M" />
              {bilhete.status === 'EMBARCADO' ? (
                <View style={styles.embarcado}>
                  <BadgeCheck size={54} color={cores.sucesso} />
                  <Texto variante="subtitulo" cor={cores.sucesso}>Embarcado às {hora(bilhete.embarcadoEm)}</Texto>
                </View>
              ) : null}
            </View>
            <Texto variante="subtitulo" style={styles.codigo}>{bilhete.codigo}</Texto>
            <Texto variante="legenda" style={styles.centro}>Mostre este QR ao fiscal no portão de embarque.</Texto>

            <View style={styles.grade}>
              <Info rotulo="Plataforma" valor={String(bilhete.partida.plataforma)} />
              <Info rotulo="Poltrona" valor={String(bilhete.poltrona)} />
              <Info rotulo="Embarque" valor={hora(bilhete.partida.embarqueAbreEm)} />
            </View>
            {bilhete.portaoRecomendado ? (
              <View style={styles.portao}>
                <Texto variante="rotulo" cor={cores.primaria}>Entre pelo</Texto>
                <Texto variante="forte">{bilhete.recomendacao?.melhor?.portaoNome || bilhete.portaoRecomendado}</Texto>
              </View>
            ) : null}
            <View style={styles.linhaEtiquetas}>
              <Etiqueta {...statusBilhete(bilhete.status)} />
              <Etiqueta texto="Salvo no celular" tom="sucesso" icone={ShieldCheck} />
            </View>
          </View>
        </Vidro>
      ) : null}

      {bilhete ? (
        <View style={styles.dica}>
          <Sun size={16} color={cores.alerta} />
          <Texto variante="legenda" cor={cores.texto2} style={styles.flex}>
            Funciona sem internet: o QR fica guardado no aparelho{salvoEm ? ` (atualizado às ${hora(salvoEm)})` : ''}. Aumente o brilho da tela para o leitor.
          </Texto>
        </View>
      ) : null}
    </Tela>
  );
}

function Info({ rotulo, valor }) {
  return (
    <View style={styles.info}>
      <Texto variante="rotulo" style={styles.rotuloInfo}>{rotulo}</Texto>
      <Texto variante="numero" style={styles.valorInfo}>{valor}</Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  chips: { gap: espaco.sm, paddingVertical: 2 },
  chip: { paddingHorizontal: espaco.md, paddingVertical: espaco.sm },
  ticket: { overflow: 'hidden' },
  topo: { padding: espaco.lg, gap: espaco.sm, borderTopLeftRadius: raio.xl, borderTopRightRadius: raio.xl },
  linhaTopo: { flexDirection: 'row', justifyContent: 'space-between' },
  rota: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  corpo: { padding: espaco.lg, gap: espaco.md, alignItems: 'center' },
  qrCaixa: { padding: espaco.lg, backgroundColor: '#FFFFFF', borderRadius: raio.lg, borderWidth: 1, borderColor: 'rgba(23,18,43,0.06)' },
  embarcado: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: raio.lg, alignItems: 'center', justifyContent: 'center', gap: espaco.sm },
  codigo: { letterSpacing: 2 },
  grade: { flexDirection: 'row', gap: espaco.sm, alignSelf: 'stretch' },
  info: { flex: 1, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.6)', borderRadius: raio.md, paddingVertical: espaco.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  rotuloInfo: { fontSize: 10, letterSpacing: 0.3 },
  valorInfo: { fontSize: 22, lineHeight: 28 },
  portao: { alignSelf: 'stretch', alignItems: 'center', padding: espaco.md, borderRadius: raio.md, backgroundColor: 'rgba(91,46,230,0.08)', gap: 2 },
  linhaEtiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: espaco.sm, justifyContent: 'center' },
  dica: { flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-start', padding: espaco.md, borderRadius: raio.md, backgroundColor: 'rgba(255,243,220,0.7)' },
});
