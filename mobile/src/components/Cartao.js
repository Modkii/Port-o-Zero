import { StyleSheet } from 'react-native';
import { espaco, raio, vidro } from '../theme/tokens';
import Vidro from './Vidro';

/** Cartao de vidro. destaque = borda violeta (viagem em foco). */
export default function Cartao({ style, children, destaque = false }) {
  return (
    <Vidro raio={raio.lg} style={[styles.cartao, style]} corBorda={destaque ? vidro.bordaDestaque : undefined}>
      {children}
    </Vidro>
  );
}

const styles = StyleSheet.create({
  cartao: { padding: espaco.lg },
});
