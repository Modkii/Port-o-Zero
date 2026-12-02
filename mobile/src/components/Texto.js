/** Texto com a tipografia do app (Plus Jakarta Sans) em variantes: display, titulo, subtitulo, corpo, forte, legenda, rotulo e numero. */
import { StyleSheet, Text } from 'react-native';
import { cores, fontes } from '../theme/tokens';

const variantes = StyleSheet.create({
  display: { fontFamily: fontes.extra, fontSize: 30, lineHeight: 36, color: cores.tinta, letterSpacing: -0.5 },
  titulo: { fontFamily: fontes.negrito, fontSize: 22, lineHeight: 28, color: cores.tinta, letterSpacing: -0.3 },
  subtitulo: { fontFamily: fontes.semi, fontSize: 17, lineHeight: 23, color: cores.tinta },
  corpo: { fontFamily: fontes.regular, fontSize: 15, lineHeight: 22, color: cores.texto2 },
  forte: { fontFamily: fontes.semi, fontSize: 15, lineHeight: 22, color: cores.tinta },
  legenda: { fontFamily: fontes.media, fontSize: 12, lineHeight: 16, color: cores.texto3, letterSpacing: 0.3 },
  rotulo: { fontFamily: fontes.semi, fontSize: 11, lineHeight: 14, color: cores.texto3, letterSpacing: 0.8, textTransform: 'uppercase' },
  numero: { fontFamily: fontes.extra, fontSize: 26, lineHeight: 30, color: cores.tinta, letterSpacing: -0.5 },
});

export default function Texto({ variante = 'corpo', cor, style, ...props }) {
  return <Text style={[variantes[variante], cor && { color: cor }, style]} {...props} />;
}
