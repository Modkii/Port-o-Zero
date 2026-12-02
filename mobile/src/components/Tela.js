import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cores, espaco } from '../theme/tokens';
import FundoVidro from './FundoVidro';

/**
 * Container padrao: area segura + rolagem + puxar para atualizar.
 * comAbas: espaco extra no fim para a barra de abas flutuante.
 * comCabecalho: no iOS o cabecalho e de vidro (transparente) e o conteudo se ajusta por baixo dele.
 * Cada tela desenha o proprio fundo (FundoVidro): assim a aba/tela de baixo nunca aparece por tras.
 */
export default function Tela({ children, aoAtualizar, atualizando = false, rolar = true, style, bordas = ['top'], comAbas = false, comCabecalho = false, rodape }) {
  const fim = comAbas ? 120 : rodape ? 190 : espaco.xxl;
  const conteudo = rolar ? (
    <ScrollView
      contentContainerStyle={[styles.conteudo, { paddingBottom: fim }, style]}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior={comCabecalho ? 'automatic' : 'never'}
      refreshControl={aoAtualizar ? (
        <RefreshControl refreshing={atualizando} onRefresh={aoAtualizar} tintColor={cores.primaria} colors={[cores.primaria]} />
      ) : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.conteudo, styles.cheio, style]}>{children}</View>
  );
  return (
    <View style={styles.fundo}>
      <FundoVidro />
      <SafeAreaView edges={bordas} style={styles.raiz}>
        <KeyboardAvoidingView style={styles.cheio} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {conteudo}
          {rodape}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: cores.fundo },
  raiz: { flex: 1, backgroundColor: 'transparent' },
  conteudo: { padding: espaco.lg, gap: espaco.lg },
  cheio: { flex: 1 },
});
