import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Backpack, CheckCircle2, Luggage, Ruler, Scale, XCircle } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Botao from '../components/Botao';
import Campo from '../components/Campo';
import Segmentos from '../components/Segmentos';
import Barra from '../components/Barra';
import Vidro from '../components/Vidro';
import AvisoConexao from '../components/AvisoConexao';
import Tela from '../components/Tela';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { cores, espaco, raio } from '../theme/tokens';
import { numero } from '../utils/formato';

const MODELOS = [
  { rotulo: 'Mala média', tipo: 'BAGAGEIRO', peso: '18', a: '70', l: '45', c: '28' },
  { rotulo: 'Mala grande', tipo: 'BAGAGEIRO', peso: '23', a: '80', l: '50', c: '30' },
  { rotulo: 'Mochila', tipo: 'PORTA_EMBRULHOS', peso: '4', a: '45', l: '30', c: '20' },
];

/** Bagagem expressa: declara a mala, confere a franquia ANTT e recebe a etiqueta antes do balcao. */
export default function BagagemScreen({ route }) {
  const { codigo } = route.params;
  const { dados, offline, salvoEm, recarregar } = useDadosComCache(`pz:bagagens:${codigo}`, () => api.bagagens(codigo));
  const [tipo, setTipo] = useState('BAGAGEIRO');
  const [peso, setPeso] = useState('');
  const [altura, setAltura] = useState('');
  const [largura, setLargura] = useState('');
  const [comprimento, setComprimento] = useState('');
  const [erro, setErro] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const medidas = [numero(altura), numero(largura), numero(comprimento)];
  const volume = medidas.every((m) => m > 0) ? (medidas[0] * medidas[1] * medidas[2]) / 1000 : null;
  const franquia = dados?.franquia;
  const pesoPortaEmbrulhos = (dados?.bagagens || []).filter((b) => b.tipo === 'PORTA_EMBRULHOS').reduce((s, b) => s + b.pesoKg, 0);

  function usarModelo(m) {
    setTipo(m.tipo); setPeso(m.peso); setAltura(m.a); setLargura(m.l); setComprimento(m.c);
    setErro(null); setResultado(null);
  }

  async function declarar() {
    setErro(null);
    setResultado(null);
    const pesoKg = numero(peso);
    if (!(pesoKg > 0) || !medidas.every((m) => m > 0 && Number.isInteger(m))) {
      setErro('Informe o peso (kg) e as três medidas em centímetros inteiros.');
      return;
    }
    setEnviando(true);
    try {
      const r = await api.declararBagagem(codigo, { tipo, pesoKg, alturaCm: medidas[0], larguraCm: medidas[1], comprimentoCm: medidas[2] });
      setResultado(r);
      if (r.aprovada) { setPeso(''); setAltura(''); setLargura(''); setComprimento(''); }
      recarregar({ silencioso: true });
    } catch (e) {
      setErro(e.semConexao ? 'Sem conexão com o terminal. Tente de novo.' : e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela bordas={['bottom']} comCabecalho>
      {offline ? <AvisoConexao salvoEm={salvoEm} /> : null}

      <Cartao style={styles.bloco}>
        <Texto variante="subtitulo">Franquia gratuita</Texto>
        <Barra rotulo="Bagageiro · peso" usado={franquia?.pesoUsadoKg || 0} limite={franquia?.pesoLimiteKg || 30} unidade="kg" />
        <Barra rotulo="Bagageiro · volume" usado={franquia?.volumeUsadoDm3 || 0} limite={franquia?.volumeLimiteDm3 || 300} unidade="dm³" />
        <Barra rotulo="Porta-embrulhos · peso" usado={pesoPortaEmbrulhos} limite={franquia?.portaEmbrulhosLimiteKg || 5} unidade="kg" />
        <Texto variante="legenda">Cada volume do bagageiro pode ter até 1 m na maior medida · {franquia?.base || 'Res. ANTT 1.432/2006'}</Texto>
      </Cartao>

      <Cartao style={styles.bloco}>
        <Texto variante="subtitulo">Declarar bagagem</Texto>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modelos}>
          {MODELOS.map((m) => (
            <Pressable key={m.rotulo} onPress={() => usarModelo(m)} accessibilityRole="button" accessibilityLabel={`Preencher com ${m.rotulo}`}>
              <Vidro raio={raio.pill} style={styles.modelo} sombra={false}>
                <Texto variante="legenda" cor={cores.primaria}>{m.rotulo} · {m.peso} kg</Texto>
              </Vidro>
            </Pressable>
          ))}
        </ScrollView>
        <Segmentos opcoes={[{ valor: 'BAGAGEIRO', rotulo: 'Bagageiro' }, { valor: 'PORTA_EMBRULHOS', rotulo: 'Porta-embrulhos' }]} valor={tipo} aoMudar={setTipo} />
        <Campo rotulo="Peso (kg)" icone={Scale} value={peso} onChangeText={setPeso} keyboardType="decimal-pad" placeholder="Ex.: 18,5" />
        <View style={styles.linha}>
          <Campo rotulo="Altura" value={altura} onChangeText={setAltura} keyboardType="number-pad" placeholder="cm" style={styles.flex} />
          <Campo rotulo="Largura" value={largura} onChangeText={setLargura} keyboardType="number-pad" placeholder="cm" style={styles.flex} />
          <Campo rotulo="Compr." value={comprimento} onChangeText={setComprimento} keyboardType="number-pad" placeholder="cm" style={styles.flex} />
        </View>
        {volume ? (
          <View style={styles.volume}><Ruler size={14} color={cores.texto2} /><Texto variante="legenda">Volume: {String(Math.round(volume * 10) / 10).replace('.', ',')} dm³</Texto></View>
        ) : null}
        {erro ? <Texto variante="legenda" cor={cores.perigo}>{erro}</Texto> : null}
        <Botao titulo="Verificar e gerar etiqueta" icone={Luggage} onPress={declarar} carregando={enviando} />
      </Cartao>

      {resultado ? <Resultado resultado={resultado} /> : null}

      {dados?.bagagens?.length ? (
        <View style={styles.bloco}>
          <Texto variante="rotulo">Suas bagagens</Texto>
          {dados.bagagens.map((b) => (
            <Cartao key={b.id} style={styles.item}>
              <View style={styles.iconeItem}>
                {b.tipo === 'BAGAGEIRO' ? <Luggage size={22} color="#0E8F86" /> : <Backpack size={22} color={cores.primaria} />}
              </View>
              <View style={styles.flex}>
                <Texto variante="forte">{String(b.pesoKg).replace('.', ',')} kg · {b.tipo === 'BAGAGEIRO' ? 'bagageiro' : 'porta-embrulhos'}</Texto>
                <Texto variante="legenda">{b.alturaCm}×{b.larguraCm}×{b.comprimentoCm} cm{b.etiqueta ? ` · etiqueta ${b.etiqueta}` : ''}</Texto>
              </View>
              {b.etiqueta ? <View style={styles.qrMini}><QRCode value={b.etiqueta} size={48} color={cores.tinta} backgroundColor="#FFFFFF" /></View> : null}
            </Cartao>
          ))}
        </View>
      ) : null}
    </Tela>
  );
}

function Resultado({ resultado }) {
  if (!resultado.aprovada) {
    return (
      <Cartao style={[styles.bloco, styles.recusado]}>
        <View style={styles.linhaTitulo}><XCircle size={22} color={cores.perigo} /><Texto variante="subtitulo" cor={cores.perigo}>Fora da franquia</Texto></View>
        {resultado.motivos.map((m) => <Texto key={m} variante="corpo">• {m}</Texto>)}
        <Texto variante="legenda">{resultado.mensagem}</Texto>
      </Cartao>
    );
  }
  const etiqueta = resultado.bagagem?.etiqueta;
  return (
    <Cartao style={[styles.bloco, styles.aprovado]}>
      <View style={styles.linhaTitulo}><CheckCircle2 size={22} color={cores.sucesso} /><Texto variante="subtitulo" cor={cores.sucesso}>Bagagem aprovada</Texto></View>
      {etiqueta ? (
        <View style={styles.etiqueta}>
          <View style={styles.qrEtiqueta}><QRCode value={etiqueta} size={150} color={cores.tinta} backgroundColor="#FFFFFF" /></View>
          <Texto variante="titulo" style={styles.codigoEtiqueta}>{etiqueta}</Texto>
        </View>
      ) : null}
      <Texto variante="corpo">{resultado.mensagem}</Texto>
    </Cartao>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bloco: { gap: espaco.md },
  modelos: { gap: espaco.sm },
  modelo: { paddingHorizontal: espaco.md, paddingVertical: espaco.sm },
  linha: { flexDirection: 'row', gap: espaco.sm },
  volume: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linhaTitulo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  recusado: { borderColor: cores.perigo },
  aprovado: {},
  etiqueta: { alignItems: 'center', gap: espaco.sm },
  qrEtiqueta: { padding: espaco.md, backgroundColor: '#FFFFFF', borderRadius: raio.md },
  codigoEtiqueta: { letterSpacing: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, paddingVertical: espaco.md },
  iconeItem: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(31,195,178,0.14)' },
  qrMini: { padding: 4, backgroundColor: '#FFFFFF', borderRadius: 8 },
});
