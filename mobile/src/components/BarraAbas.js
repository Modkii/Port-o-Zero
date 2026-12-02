import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cores, fontes } from '../theme/tokens';
import Texto from './Texto';
import Vidro from './Vidro';

/** Barra de abas flutuante de vidro (estilo Liquid Glass): a aba ativa ganha uma "gota" clara. */
export default function BarraAbas({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.posicao, { bottom: Math.max(insets.bottom - 6, 14) }]}>
      <Vidro raio={34} style={styles.barra} interativo intensidade={60}>
        {state.routes.map((rota, i) => {
          const foco = state.index === i;
          const { options } = descriptors[rota.key];
          const cor = foco ? cores.primaria : cores.texto2;
          const rotulo = options.tabBarLabel ?? options.title ?? rota.name;
          const aoTocar = () => {
            const evento = navigation.emit({ type: 'tabPress', target: rota.key, canPreventDefault: true });
            if (!foco && !evento.defaultPrevented) navigation.navigate(rota.name);
          };
          return (
            <Pressable key={rota.key} onPress={aoTocar} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: foco }} accessibilityLabel={rotulo}>
              {foco ? <View style={styles.gota} /> : null}
              {options.tabBarIcon ? <View>{options.tabBarIcon({ color: cor, size: 22, focused: foco })}</View> : null}
              <Texto style={styles.rotulo} cor={cor}>{rotulo}</Texto>
              {options.tabBarBadge ? <View style={styles.selo}><Texto style={styles.seloTexto} cor={cores.branco}>{options.tabBarBadge}</Texto></View> : null}
            </Pressable>
          );
        })}
      </Vidro>
    </View>
  );
}

const styles = StyleSheet.create({
  posicao: { position: 'absolute', left: 18, right: 18 },
  barra: { flexDirection: 'row', height: 68, padding: 6 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 28 },
  gota: { ...StyleSheet.absoluteFillObject, borderRadius: 28, backgroundColor: 'rgba(91,46,230,0.10)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  rotulo: { fontFamily: fontes.semi, fontSize: 11.5 },
  selo: { position: 'absolute', top: 6, right: '28%', minWidth: 18, height: 18, borderRadius: 9, backgroundColor: cores.perigo, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  seloTexto: { fontFamily: fontes.negrito, fontSize: 10 },
});
