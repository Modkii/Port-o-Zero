import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

/** Fundo do app: gradiente claro com "manchas" de cor, para o vidro ter o que refratar. */
export default function FundoVidro() {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.corte]}>
      <LinearGradient colors={['#EEE8FF', '#F7F4FD', '#E9F6F2']} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id="pzVioleta" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#7C5CFF" stopOpacity="0.42" />
            <Stop offset="1" stopColor="#7C5CFF" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="pzCiano" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#1FC3B2" stopOpacity="0.30" />
            <Stop offset="1" stopColor="#1FC3B2" stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="pzRosa" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FF7FAE" stopOpacity="0.26" />
            <Stop offset="1" stopColor="#FF7FAE" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={width * 0.05} cy={height * 0.06} r={Math.max(width, 380) * 0.8} fill="url(#pzVioleta)" />
        <Circle cx={width * 1.02} cy={height * 0.46} r={Math.max(width, 380) * 0.72} fill="url(#pzCiano)" />
        <Circle cx={width * 0.12} cy={height * 0.98} r={Math.max(width, 380) * 0.8} fill="url(#pzRosa)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  // Corta o desenho no tamanho da tela (nas telas com cabecalho ele comeca mais abaixo e vazaria).
  corte: { overflow: 'hidden' },
});
