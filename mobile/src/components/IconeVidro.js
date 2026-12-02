import { Pressable, StyleSheet, View } from 'react-native';
import { cores } from '../theme/tokens';
import Vidro from './Vidro';

/** Botao redondo de vidro para icones do cabecalho. */
export default function IconeVidro({ icone: Icone, onPress, rotulo, cor = cores.texto2, destaque = false }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} style={({ pressed }) => [styles.toque, pressed && styles.pressionado]}>
      <Vidro raio={22} style={styles.circulo} interativo tintura={destaque ? 'rgba(91,46,230,0.92)' : undefined}>
        {/* O View garante que o icone fique acima das camadas de vidro (na web o SVG nao e posicionado). */}
        <View><Icone size={20} color={destaque ? cores.branco : cor} strokeWidth={2.2} /></View>
      </Vidro>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toque: { borderRadius: 22 },
  circulo: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  pressionado: { transform: [{ scale: 0.94 }] },
});
