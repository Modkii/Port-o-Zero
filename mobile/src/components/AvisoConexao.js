import { StyleSheet, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { cores, espaco, raio } from '../theme/tokens';
import { hora } from '../utils/formato';
import Texto from './Texto';

/** Faixa mostrada quando a API nao responde: o app segue com os dados salvos. */
export default function AvisoConexao({ salvoEm }) {
  return (
    <View style={styles.faixa} accessibilityRole="alert">
      <WifiOff size={16} color={cores.alerta} strokeWidth={2.4} />
      <Texto variante="legenda" cor={cores.alerta} style={styles.texto}>
        Sem conexão com o terminal{salvoEm ? ` · dados salvos às ${hora(salvoEm)}` : ''}
      </Texto>
    </View>
  );
}

const styles = StyleSheet.create({
  faixa: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, backgroundColor: cores.alertaSuave, borderRadius: raio.md, paddingHorizontal: espaco.md, paddingVertical: espaco.sm + 2 },
  texto: { flex: 1, fontSize: 13 },
});
