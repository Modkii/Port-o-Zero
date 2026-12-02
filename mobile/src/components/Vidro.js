import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { vidro } from '../theme/tokens';

let nativo = false;
try {
  nativo = Platform.OS === 'ios' && isLiquidGlassAvailable();
} catch {
  nativo = false;
}
/** true quando o aparelho tem o Liquid Glass nativo da Apple (iOS 26+). */
export const temVidroNativo = nativo;

/**
 * Superficie de vidro (Liquid Glass).
 * - iOS 26+: GlassView nativo da Apple (refracao e brilho reais).
 * - Demais: desfoque (BlurView) + camada branca translucida + brilho no topo + borda clara.
 */
export default function Vidro({ style, raio = 24, children, intensidade = 50, opacidade, interativo = false, tintura, sombra = true, borda = true, corBorda }) {
  if (nativo) {
    return (
      <GlassView glassEffectStyle="regular" isInteractive={interativo} tintColor={tintura} colorScheme="light" style={[{ borderRadius: raio }, style]}>
        {corBorda ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: raio, borderWidth: 1.5, borderColor: corBorda }]} /> : null}
        {children}
      </GlassView>
    );
  }
  const fundo = tintura || (Platform.OS === 'android' ? vidro.claroAndroid : opacidade != null ? `rgba(255,255,255,${opacidade})` : vidro.claro);
  return (
    <View style={[{ borderRadius: raio }, sombra && vidro.sombra, style]}>
      {/* zIndex -1: as camadas do vidro ficam sempre atras do conteudo (na web, input/SVG nao sao posicionados). */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.atras, { borderRadius: raio, overflow: 'hidden' }]}>
        {Platform.OS !== 'android' ? <BlurView intensity={intensidade} tint="light" style={StyleSheet.absoluteFill} /> : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fundo }]} />
        <LinearGradient colors={[vidro.brilho, 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 0.7 }} style={StyleSheet.absoluteFill} />
      </View>
      {borda || corBorda ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.atras, { borderRadius: raio, borderWidth: corBorda ? 1.5 : 1, borderColor: corBorda || vidro.borda }]} />
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  atras: { zIndex: -1 },
});
