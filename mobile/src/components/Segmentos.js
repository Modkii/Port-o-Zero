import { Pressable, StyleSheet, View } from 'react-native';
import { cores, espaco, fontes, raio } from '../theme/tokens';
import Texto from './Texto';
import Vidro from './Vidro';

/** Controle segmentado: a opcao ativa vira uma "gota" de vidro. */
export default function Segmentos({ opcoes, valor, aoMudar }) {
  return (
    <View style={styles.trilho} accessibilityRole="tablist">
      {opcoes.map((op) => {
        const ativo = op.valor === valor;
        return (
          <Pressable key={op.valor} onPress={() => aoMudar(op.valor)} style={styles.opcao} accessibilityRole="tab" accessibilityState={{ selected: ativo }}>
            {ativo ? <Vidro raio={raio.pill} opacidade={0.9} style={StyleSheet.absoluteFill} /> : null}
            <Texto style={styles.texto} cor={ativo ? cores.primaria : cores.texto2}>{op.rotulo}</Texto>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  trilho: { flexDirection: 'row', padding: 4, borderRadius: raio.pill, backgroundColor: 'rgba(23,18,43,0.06)' },
  opcao: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: raio.pill, paddingHorizontal: espaco.sm },
  texto: { fontFamily: fontes.semi, fontSize: 15 },
});
