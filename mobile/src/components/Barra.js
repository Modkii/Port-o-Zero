import { StyleSheet, View } from 'react-native';
import { cores } from '../theme/tokens';
import Texto from './Texto';

/** Barra de uso (ex.: franquia de bagagem). Fica laranja acima de 80% e vermelha acima de 100%. */
export default function Barra({ rotulo, usado, limite, unidade }) {
  const fracao = limite > 0 ? usado / limite : 0;
  const cor = fracao > 1 ? cores.perigo : fracao > 0.8 ? cores.alerta : cores.primaria;
  const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  return (
    <View style={styles.grupo} accessible accessibilityLabel={`${rotulo}: ${fmt(usado)} de ${fmt(limite)} ${unidade}`}>
      <View style={styles.linha}>
        <Texto variante="legenda" cor={cores.texto2}>{rotulo}</Texto>
        <Texto variante="legenda" cor={cor}>{fmt(usado)} / {fmt(limite)} {unidade}</Texto>
      </View>
      <View style={styles.trilho}>
        <View style={[styles.preenchido, { width: `${Math.min(100, fracao * 100)}%`, backgroundColor: cor }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  linha: { flexDirection: 'row', justifyContent: 'space-between' },
  trilho: { height: 8, borderRadius: 4, backgroundColor: 'rgba(23,18,43,0.08)', overflow: 'hidden' },
  preenchido: { height: '100%', borderRadius: 4 },
});
