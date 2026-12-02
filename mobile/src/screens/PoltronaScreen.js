import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Accessibility, ArrowRight, Check, CircleDot } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Botao from '../components/Botao';
import Vidro from '../components/Vidro';
import { Carregando, Vazio } from '../components/Estado';
import Tela from '../components/Tela';
import { useSessao } from '../context/SessaoContext';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { cores, espaco, fontes, raio } from '../theme/tokens';
import { hora, moeda } from '../utils/formato';

const POR_FILEIRA = 4;

/** Passo 2 de "Adicionar viagem": mapa de assentos (2 + corredor + 2). */
export default function PoltronaScreen({ navigation, route }) {
  const { partida } = route.params;
  const { passageiro } = useSessao();
  const insets = useSafeAreaInsets();
  const { dados: mapa, carregando, erro, recarregar } = useDadosComCache(`pz:poltronas:${partida.id}`, () => api.poltronas(partida.id));
  const [escolhida, setEscolhida] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState(null);

  const ocupadas = new Set(mapa?.ocupadas || []);
  const preferenciais = new Set(mapa?.preferenciais || []);
  const capacidade = mapa?.capacidade || partida.capacidade || 44;
  const fileiras = Array.from({ length: Math.ceil(capacidade / POR_FILEIRA) }, (_, i) =>
    Array.from({ length: POR_FILEIRA }, (__, j) => i * POR_FILEIRA + j + 1).filter((n) => n <= capacidade));

  async function confirmar() {
    setEnviando(true);
    setErroEnvio(null);
    try {
      const bilhete = await api.reservar({ passageiroId: passageiro.id, partidaId: partida.id, poltrona: escolhida });
      navigation.popToTop();
      navigation.navigate('Abas', { screen: 'Viagens', params: { selecionar: bilhete.codigo } });
    } catch (e) {
      setErroEnvio(e.semConexao ? 'Sem conexão com o terminal. Tente de novo.' : e.message);
      if (e.status === 409) {
        setEscolhida(null);
        recarregar();
      }
    } finally {
      setEnviando(false);
    }
  }

  const lado = (n) => ((n - 1) % POR_FILEIRA === 0 || (n - 1) % POR_FILEIRA === 3 ? 'janela' : 'corredor');

  const rodape = (
    <View style={[styles.rodape, { paddingBottom: Math.max(insets.bottom, espaco.md) }]} pointerEvents="box-none">
      <Vidro raio={raio.lg} style={styles.barraConfirmar} intensidade={70}>
        <View style={styles.flex}>
          <Texto variante="forte">{escolhida ? `Poltrona ${escolhida} · ${lado(escolhida)}` : 'Escolha uma poltrona'}</Texto>
          <Texto variante="legenda">{moeda(partida.preco)} · {partida.destino} {hora(partida.horario)}</Texto>
          {erroEnvio ? <Texto variante="legenda" cor={cores.perigo}>{erroEnvio}</Texto> : null}
        </View>
        <Botao titulo="Confirmar" icone={Check} onPress={confirmar} desabilitado={!escolhida} carregando={enviando} compacto style={styles.botaoConfirmar} />
      </Vidro>
    </View>
  );

  return (
    <Tela bordas={[]} comCabecalho rodape={rodape}>
      <Cartao style={styles.resumo}>
        <View style={styles.destino}>
          <ArrowRight size={18} color={cores.primaria} strokeWidth={2.6} />
          <Texto variante="titulo" style={styles.flex}>{partida.destino}</Texto>
          <Texto variante="subtitulo" cor={cores.primaria}>{hora(partida.horario)}</Texto>
        </View>
        <Texto variante="legenda">{partida.viacao} · ônibus {partida.prefixoOnibus} · plataforma {partida.plataforma}</Texto>
      </Cartao>

      <View style={styles.legenda}>
        <Legenda cor="rgba(255,255,255,0.85)" borda="rgba(23,18,43,0.12)" texto="Livre" />
        <Legenda cor={cores.primaria} texto="Sua escolha" />
        <Legenda cor="#D9D4E6" texto="Ocupada" />
        <View style={styles.itemLegenda}><Accessibility size={14} color={cores.alerta} /><Texto variante="legenda">Prioridade</Texto></View>
      </View>

      {carregando && !mapa ? <Carregando texto="Carregando assentos..." /> : null}
      {!mapa && erro ? <Vazio titulo="Não foi possível carregar os assentos" texto={erro.message} acao="Tentar de novo" aoAgir={() => recarregar()} /> : null}

      {mapa ? (
        <Vidro raio={36} style={styles.onibus}>
          <View style={styles.frente}>
            <CircleDot size={22} color={cores.texto3} />
            <Texto variante="rotulo">Frente · motorista</Texto>
          </View>
          {fileiras.map((fileira, i) => (
            <View key={i} style={styles.fileira}>
              {fileira.map((n, j) => (
                <View key={n} style={[styles.vaga, j === 1 && styles.antesCorredor]}>
                  <Assento
                    numero={n}
                    ocupada={ocupadas.has(n)}
                    preferencial={preferenciais.has(n)}
                    escolhida={escolhida === n}
                    aoEscolher={() => { setErroEnvio(null); setEscolhida(escolhida === n ? null : n); }}
                  />
                </View>
              ))}
            </View>
          ))}
        </Vidro>
      ) : null}
      {passageiro.prioridade ? (
        <Texto variante="legenda" style={styles.centro}>As poltronas 1 a 4 ficam perto da porta e são indicadas para você.</Texto>
      ) : null}
    </Tela>
  );
}

function Assento({ numero, ocupada, preferencial, escolhida, aoEscolher }) {
  const estilo = ocupada ? styles.ocupada : escolhida ? styles.escolhida : styles.livre;
  return (
    <Pressable
      disabled={ocupada}
      onPress={aoEscolher}
      accessibilityRole="button"
      accessibilityLabel={`Poltrona ${numero}${ocupada ? ', ocupada' : ''}${preferencial ? ', indicada para prioridade' : ''}`}
      accessibilityState={{ disabled: ocupada, selected: escolhida }}
      style={({ pressed }) => [styles.assento, estilo, pressed && !ocupada && styles.pressionado]}
    >
      <Texto style={[styles.numero, { color: escolhida ? cores.branco : ocupada ? cores.texto3 : cores.tinta }]}>{numero}</Texto>
      {preferencial && !ocupada ? (
        <View style={styles.marcaPrioridade}><Accessibility size={10} color={escolhida ? cores.branco : cores.alerta} /></View>
      ) : null}
    </Pressable>
  );
}

function Legenda({ cor, borda, texto }) {
  return (
    <View style={styles.itemLegenda}>
      <View style={[styles.amostra, { backgroundColor: cor, borderColor: borda || cor }]} />
      <Texto variante="legenda">{texto}</Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  resumo: { gap: 4 },
  destino: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: espaco.md },
  itemLegenda: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  amostra: { width: 16, height: 16, borderRadius: 5, borderWidth: 1 },
  onibus: { alignSelf: 'center', paddingVertical: espaco.lg, paddingHorizontal: espaco.lg, gap: espaco.sm },
  frente: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: espaco.sm, marginBottom: espaco.sm },
  fileira: { flexDirection: 'row', gap: espaco.sm },
  vaga: {},
  antesCorredor: { marginRight: espaco.xl },
  assento: { width: 50, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  livre: { backgroundColor: 'rgba(255,255,255,0.85)', borderColor: 'rgba(23,18,43,0.12)' },
  escolhida: { backgroundColor: cores.primaria, borderColor: cores.primariaEscura },
  ocupada: { backgroundColor: '#E4E0EC', borderColor: '#E4E0EC' },
  numero: { fontFamily: fontes.negrito, fontSize: 15 },
  marcaPrioridade: { position: 'absolute', top: 3, right: 4 },
  pressionado: { transform: [{ scale: 0.92 }] },
  rodape: { position: 'absolute', left: espaco.lg, right: espaco.lg, bottom: 0 },
  barraConfirmar: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, padding: espaco.md, paddingLeft: espaco.lg },
  botaoConfirmar: { minWidth: 130 },
});
