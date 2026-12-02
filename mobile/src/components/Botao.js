/**
 * Botao padrao do app. Variantes: primario, sucesso e perigoForte (cor cheia com brilho),
 * secundario (vidro), suave e perigo (fundo claro). Mostra carregando e fica desabilitado quando pedido.
 */
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { cores, espaco, fontes, raio } from '../theme/tokens';
import Texto from './Texto';
import Vidro from './Vidro';

const estilos = {
  primario: { fundo: cores.primaria, texto: cores.branco, brilho: true },
  sucesso: { fundo: cores.sucesso, texto: cores.branco, brilho: true },
  perigoForte: { fundo: cores.perigo, texto: cores.branco, brilho: true },
  secundario: { vidro: true, texto: cores.primaria },
  suave: { fundo: 'rgba(91,46,230,0.10)', texto: cores.primaria },
  perigo: { fundo: 'rgba(217,45,32,0.10)', texto: cores.perigo },
};

export default function Botao({ titulo, onPress, variante = 'primario', icone: Icone, carregando = false, desabilitado = false, style, compacto = false }) {
  const e = estilos[variante];
  const inativo = desabilitado || carregando;
  const r = compacto ? raio.sm + 2 : raio.md;
  return (
    <Pressable
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      style={({ pressed }) => [styles.base, compacto && styles.compacto, { borderRadius: r }, pressed && !inativo && styles.pressionado, inativo && styles.inativo, style]}
    >
      {e.vidro ? (
        <Vidro raio={r} sombra={false} style={StyleSheet.absoluteFill} interativo />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: e.fundo, borderRadius: r }]} />
      )}
      {e.brilho ? (
        <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']} end={{ x: 0.5, y: 0.9 }} style={[StyleSheet.absoluteFill, { borderRadius: r }]} />
      ) : null}
      {carregando ? (
        <ActivityIndicator color={e.texto} />
      ) : (
        <View style={styles.conteudo}>
          {Icone ? <Icone size={compacto ? 16 : 20} color={e.texto} strokeWidth={2.4} /> : null}
          <Texto style={[styles.texto, compacto && styles.textoCompacto]} cor={e.texto}>{titulo}</Texto>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 54, alignItems: 'center', justifyContent: 'center', paddingHorizontal: espaco.lg },
  compacto: { minHeight: 40, paddingHorizontal: espaco.md },
  conteudo: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  texto: { fontFamily: fontes.negrito, fontSize: 16 },
  textoCompacto: { fontSize: 14 },
  pressionado: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  inativo: { opacity: 0.5 },
});
