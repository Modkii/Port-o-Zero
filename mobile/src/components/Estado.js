import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { cores, espaco } from '../theme/tokens';
import Botao from './Botao';
import Texto from './Texto';

/** Estados de carregando / vazio / erro com acao para o usuario. */
export function Carregando({ texto = 'Carregando...' }) {
  return (
    <View style={styles.centro}>
      <ActivityIndicator size="large" color={cores.primaria} />
      <Texto variante="legenda" style={styles.espaco}>{texto}</Texto>
    </View>
  );
}

export function Vazio({ icone: Icone, titulo, texto, acao, aoAgir, acao2, aoAgir2 }) {
  return (
    <View style={styles.centro}>
      {Icone ? (
        <View style={styles.circulo}>
          <Icone size={30} color={cores.primaria} strokeWidth={2} />
        </View>
      ) : null}
      <Texto variante="subtitulo" style={styles.titulo}>{titulo}</Texto>
      {texto ? <Texto style={styles.texto}>{texto}</Texto> : null}
      {acao ? <Botao titulo={acao} onPress={aoAgir} style={styles.botao} /> : null}
      {acao2 ? <Botao titulo={acao2} onPress={aoAgir2} variante="secundario" style={styles.botao2} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: espaco.xl, minHeight: 320 },
  espaco: { marginTop: espaco.md },
  circulo: { width: 68, height: 68, borderRadius: 34, backgroundColor: cores.primariaSuave, alignItems: 'center', justifyContent: 'center', marginBottom: espaco.lg },
  titulo: { textAlign: 'center' },
  texto: { textAlign: 'center', marginTop: espaco.sm, maxWidth: 300 },
  botao: { marginTop: espaco.xl, alignSelf: 'stretch' },
  botao2: { marginTop: espaco.sm, alignSelf: 'stretch' },
});
