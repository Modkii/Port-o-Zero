import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { ArrowRight, BadgeCheck, Camera, CameraOff, DoorOpen, Keyboard, RefreshCw, ShieldX } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Botao from '../components/Botao';
import Campo from '../components/Campo';
import Etiqueta, { statusPartida } from '../components/Etiqueta';
import Vidro from '../components/Vidro';
import AvisoConexao from '../components/AvisoConexao';
import { Carregando, Vazio } from '../components/Estado';
import Tela from '../components/Tela';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { chaves, ler, remover, salvar } from '../services/cache';
import { cores, espaco, raio } from '../theme/tokens';
import { emQuanto, hora } from '../utils/formato';

const RESULTADO_MS = 3500;
const MESMO_QR_MS = 4000;

/**
 * Validador do fiscal de embarque: escolhe o onibus, le o QR do passageiro com a camera
 * (ou digita o codigo) e ve na hora LIBERADO / NEGADO com o motivo.
 */
export default function FiscalScreen() {
  const [partidaId, setPartidaId] = useState(null);
  const [carregouEscolha, setCarregouEscolha] = useState(false);

  useEffect(() => {
    ler(chaves.partidaFiscal).then((id) => {
      if (id) setPartidaId(id);
      setCarregouEscolha(true);
    });
  }, []);

  const escolher = useCallback(async (id) => {
    setPartidaId(id);
    if (id) await salvar(chaves.partidaFiscal, id);
    else await remover(chaves.partidaFiscal);
  }, []);

  if (!carregouEscolha) return <Tela bordas={[]} comCabecalho><Carregando /></Tela>;
  return partidaId ? <Validador partidaId={partidaId} aoTrocar={() => escolher(null)} /> : <EscolherPartida aoEscolher={escolher} />;
}

function EscolherPartida({ aoEscolher }) {
  const { dados: partidas, carregando, erro, offline, salvoEm, recarregar, atualizando } = useDadosComCache('pz:partidas', api.partidas);
  const abertas = (partidas || []).filter((p) => p.status !== 'ENCERRADA');
  return (
    <Tela bordas={[]} comCabecalho aoAtualizar={() => recarregar()} atualizando={atualizando}>
      <View>
        <Texto variante="titulo">Qual ônibus você está embarcando?</Texto>
        <Texto variante="legenda">O validador recusa bilhetes de outros ônibus automaticamente.</Texto>
      </View>
      {offline ? <AvisoConexao salvoEm={salvoEm} /> : null}
      {carregando && !partidas ? <Carregando texto="Buscando partidas..." /> : null}
      {!partidas && erro ? <Vazio titulo="Não foi possível carregar as partidas" texto={erro.message} acao="Tentar de novo" aoAgir={() => recarregar()} /> : null}
      {abertas.map((p) => (
        <Pressable key={p.id} onPress={() => aoEscolher(p.id)} accessibilityRole="button" accessibilityLabel={`Embarcar ${p.destino} às ${hora(p.horario)}`}>
          {({ pressed }) => (
            <Cartao style={[styles.partida, pressed && styles.pressionado]}>
              <View style={styles.hora}>
                <Texto variante="numero" style={styles.horaTexto}>{hora(p.horario)}</Texto>
                <Texto variante="legenda">{emQuanto(p.horario)}</Texto>
              </View>
              <View style={styles.flex}>
                <Texto variante="subtitulo" numberOfLines={1}>{p.destino}</Texto>
                <Texto variante="legenda" numberOfLines={1}>Plataforma {p.plataforma} · ônibus {p.prefixoOnibus}</Texto>
              </View>
              <Etiqueta {...statusPartida(p.status)} />
            </Cartao>
          )}
        </Pressable>
      ))}
    </Tela>
  );
}

function Validador({ partidaId, aoTrocar }) {
  const { dados: painel, recarregar: recarregarPainel, offline } = useDadosComCache('pz:fiscal:painel', api.painel, { intervalo: 5000 });
  const [permissao, pedirPermissao] = useCameraPermissions();
  const [codigo, setCodigo] = useState('');
  const [processando, setProcessando] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [contagem, setContagem] = useState({ liberados: 0, negados: 0 });
  const [abrindo, setAbrindo] = useState(false);
  const [erro, setErro] = useState(null);
  const ultimoQr = useRef({ texto: null, quando: 0 });
  const opacidade = useRef(new Animated.Value(0)).current;

  const linha = painel?.partidas?.find((x) => x.partida.id === partidaId);
  const partida = linha?.partida;

  const fecharResultado = useCallback(() => {
    Animated.timing(opacidade, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setResultado(null));
  }, [opacidade]);

  useEffect(() => {
    if (!resultado) return undefined;
    Animated.timing(opacidade, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    const timer = setTimeout(fecharResultado, RESULTADO_MS);
    return () => clearTimeout(timer);
  }, [resultado, opacidade, fecharResultado]);

  async function validar(dados, { manual = false } = {}) {
    if (processando) return;
    if (resultado) {
      // camera: espera o resultado anterior sumir; codigo digitado: troca o resultado na hora
      if (!manual) return;
      opacidade.setValue(0);
      setResultado(null);
    }
    setProcessando(true);
    setErro(null);
    try {
      const r = await api.validar({ ...dados, partidaId });
      setResultado(r);
      const liberado = r.resultado === 'LIBERADO';
      setContagem((c) => ({ liberados: c.liberados + (liberado ? 1 : 0), negados: c.negados + (liberado ? 0 : 1) }));
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(liberado ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
      if (liberado) {
        setCodigo('');
        recarregarPainel({ silencioso: true });
      }
    } catch (e) {
      setErro(e.semConexao ? 'Sem conexão com o terminal: não dá para validar agora.' : e.message);
    } finally {
      setProcessando(false);
    }
  }

  /** Codigo digitado (PZ-RJ1023) ou texto inteiro do QR colado / lido por leitor USB (PZ-RJ1023.assinatura). */
  function validarDigitado() {
    const texto = codigo.trim();
    if (!texto) return;
    validar(texto.includes('.') ? { qr: texto } : { codigo: texto.toUpperCase() }, { manual: true });
  }

  function aoLerQr({ data }) {
    const agora = Date.now();
    // A camera dispara varias vezes por segundo: ignora o mesmo QR lido de novo logo em seguida.
    if (!data || (ultimoQr.current.texto === data && agora - ultimoQr.current.quando < MESMO_QR_MS)) return;
    ultimoQr.current = { texto: data, quando: agora };
    validar({ qr: data });
  }

  async function abrirEmbarque() {
    setAbrindo(true);
    setErro(null);
    try {
      await api.abrirEmbarque(partidaId);
      await recarregarPainel({ silencioso: true });
    } catch (e) {
      setErro(e.message);
    } finally {
      setAbrindo(false);
    }
  }

  const cameraDisponivel = Platform.OS !== 'web' && permissao?.granted;
  const lendo = !processando && !resultado;

  return (
    <View style={styles.flex}>
      <Tela bordas={[]} comCabecalho>
        {offline ? <AvisoConexao /> : null}
        <Cartao style={styles.onibus}>
          {partida ? (
            <>
              <View style={styles.linha}>
                <ArrowRight size={18} color={cores.primaria} strokeWidth={2.6} />
                <Texto variante="titulo" style={styles.flex} numberOfLines={1}>{partida.destino}</Texto>
                <Texto variante="subtitulo" cor={cores.primaria}>{hora(partida.horario)}</Texto>
              </View>
              <Texto variante="legenda">Plataforma {partida.plataforma} · ônibus {partida.prefixoOnibus} · {partida.viacao}</Texto>
              <View style={styles.linha}>
                <Etiqueta {...statusPartida(partida.status)} />
                <Texto variante="forte" style={styles.flex}>  {linha.embarcados}/{linha.bilhetes} embarcados</Texto>
              </View>
              {partida.status === 'PROGRAMADA' ? (
                <Botao titulo="Abrir embarque" icone={DoorOpen} variante="sucesso" onPress={abrirEmbarque} carregando={abrindo} />
              ) : null}
            </>
          ) : (
            <Carregando texto="Carregando ônibus..." />
          )}
          <Pressable onPress={aoTrocar} style={styles.trocar} accessibilityRole="button">
            <View><RefreshCw size={14} color={cores.primaria} /></View>
            <Texto variante="legenda" cor={cores.primaria}>Trocar de ônibus</Texto>
          </Pressable>
        </Cartao>

        <Vidro raio={raio.xl} style={styles.camera}>
          {cameraDisponivel ? (
            <View style={styles.visor}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={lendo ? aoLerQr : undefined}
              />
              <View pointerEvents="none" style={styles.mira}>
                <View style={[styles.canto, styles.cantoTE]} />
                <View style={[styles.canto, styles.cantoTD]} />
                <View style={[styles.canto, styles.cantoBE]} />
                <View style={[styles.canto, styles.cantoBD]} />
              </View>
              <View style={styles.legendaCamera}>
                <Texto variante="legenda" cor={cores.branco}>{processando ? 'Validando...' : 'Aponte para o QR do bilhete'}</Texto>
              </View>
            </View>
          ) : (
            <View style={styles.semCamera}>
              <View><CameraOff size={34} color={cores.texto3} /></View>
              {Platform.OS === 'web' ? (
                <Texto style={styles.centro}>A leitura pela câmera funciona no celular. Aqui, use o código do bilhete.</Texto>
              ) : (
                <>
                  <Texto style={styles.centro}>Permita a câmera para ler o QR dos passageiros.</Texto>
                  <Botao titulo="Permitir câmera" icone={Camera} onPress={pedirPermissao} compacto />
                </>
              )}
            </View>
          )}
        </Vidro>

        <Cartao style={styles.manual}>
          <Campo
            rotulo="Sem QR? Digite o código do bilhete"
            icone={Keyboard}
            value={codigo}
            onChangeText={(t) => setCodigo(t.includes('.') ? t : t.toUpperCase())}
            placeholder="PZ-RJ1023"
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={validarDigitado}
          />
          <Botao titulo="Validar código" variante="secundario" onPress={validarDigitado} desabilitado={!codigo.trim()} carregando={processando && !resultado} />
          {erro ? <Texto variante="legenda" cor={cores.perigo}>{erro}</Texto> : null}
        </Cartao>

        <View style={styles.contagem}>
          <Etiqueta texto={`${contagem.liberados} liberados`} tom="sucesso" />
          <Etiqueta texto={`${contagem.negados} negados`} tom="perigo" />
          <Texto variante="legenda">nesta sessão</Texto>
        </View>
      </Tela>

      {resultado ? <Resultado resultado={resultado} opacidade={opacidade} aoFechar={fecharResultado} /> : null}
    </View>
  );
}

function Resultado({ resultado, opacidade, aoFechar }) {
  const liberado = resultado.resultado === 'LIBERADO';
  const Icone = liberado ? BadgeCheck : ShieldX;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.resultado, { opacity: opacidade, backgroundColor: liberado ? 'rgba(18,161,80,0.96)' : 'rgba(217,45,32,0.96)' }]}>
      <Pressable style={styles.resultadoToque} onPress={aoFechar} accessibilityRole="alert" accessibilityLabel={`${resultado.resultado}. ${resultado.mensagem}`}>
        <View><Icone size={96} color={cores.branco} strokeWidth={1.8} /></View>
        <Texto variante="display" cor={cores.branco} style={styles.resultadoTitulo}>{liberado ? 'LIBERADO' : 'NEGADO'}</Texto>
        {resultado.passageiro ? <Texto variante="titulo" cor={cores.branco} style={styles.centro}>{resultado.passageiro}</Texto> : null}
        {liberado ? (
          <Texto variante="display" cor={cores.branco}>Poltrona {resultado.poltrona}</Texto>
        ) : null}
        <Texto variante="subtitulo" cor={cores.branco} style={[styles.centro, styles.resultadoMensagem]}>{resultado.mensagem}</Texto>
        {resultado.manual ? <Texto variante="legenda" cor="rgba(255,255,255,0.85)">Validado pelo código digitado</Texto> : null}
        <Texto variante="legenda" cor="rgba(255,255,255,0.85)" style={styles.proximo}>Toque para o próximo passageiro</Texto>
      </Pressable>
    </Animated.View>
  );
}

const CANTO = 34;
const styles = StyleSheet.create({
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  pressionado: { transform: [{ scale: 0.985 }] },
  partida: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  hora: { width: 72 },
  horaTexto: { fontSize: 24 },
  onibus: { gap: espaco.sm },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  trocar: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  camera: { overflow: 'hidden' },
  visor: { aspectRatio: 1, borderRadius: raio.xl, overflow: 'hidden', backgroundColor: '#000' },
  mira: { ...StyleSheet.absoluteFillObject, margin: '16%' },
  canto: { position: 'absolute', width: CANTO, height: CANTO, borderColor: cores.branco },
  cantoTE: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  cantoTD: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  cantoBE: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  cantoBD: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  legendaCamera: { position: 'absolute', bottom: espaco.md, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: espaco.md, paddingVertical: 6, borderRadius: raio.pill },
  semCamera: { alignItems: 'center', gap: espaco.md, padding: espaco.xl },
  manual: { gap: espaco.md },
  contagem: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, justifyContent: 'center' },
  resultado: { zIndex: 100, elevation: 100 },
  resultadoToque: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaco.xl, gap: espaco.md },
  resultadoTitulo: { fontSize: 44, lineHeight: 50, letterSpacing: 2 },
  resultadoMensagem: { marginTop: espaco.sm },
  proximo: { position: 'absolute', bottom: 48 },
});
