import { StyleSheet, View } from 'react-native';
import { cores, espaco, fontes, raio } from '../theme/tokens';
import Texto from './Texto';

const tons = {
  neutro: { fundo: '#F0EEF5', texto: cores.texto2 },
  primaria: { fundo: cores.primariaSuave, texto: cores.primaria },
  sucesso: { fundo: cores.sucessoSuave, texto: cores.sucesso },
  alerta: { fundo: cores.alertaSuave, texto: cores.alerta },
  perigo: { fundo: cores.perigoSuave, texto: cores.perigo },
};

/** Pilula de status ("Check-in feito", "Embarque aberto", "Prioridade"...). */
export default function Etiqueta({ texto, tom = 'neutro', icone: Icone }) {
  const t = tons[tom];
  return (
    <View style={[styles.base, { backgroundColor: t.fundo }]}>
      {Icone ? <Icone size={12} color={t.texto} strokeWidth={2.6} /> : null}
      <Texto style={styles.texto} cor={t.texto}>{texto}</Texto>
    </View>
  );
}

export function statusBilhete(status) {
  switch (status) {
    case 'CHECKIN': return { texto: 'Check-in feito', tom: 'primaria' };
    case 'EMBARCADO': return { texto: 'Embarcado', tom: 'sucesso' };
    default: return { texto: 'Aguardando check-in', tom: 'neutro' };
  }
}

export function statusPartida(status) {
  switch (status) {
    case 'EMBARQUE_ABERTO': return { texto: 'Embarque aberto', tom: 'sucesso' };
    case 'ENCERRADA': return { texto: 'Encerrada', tom: 'perigo' };
    default: return { texto: 'No horário', tom: 'neutro' };
  }
}

const styles = StyleSheet.create({
  base: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: espaco.sm + 2, paddingVertical: 4, borderRadius: raio.pill },
  texto: { fontFamily: fontes.semi, fontSize: 12, lineHeight: 16 },
});
