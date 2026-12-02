import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useAvisos } from '../context/AvisosContext';
import { cores, espaco, raio } from '../theme/tokens';
import IconeAviso from './IconeAviso';
import Texto from './Texto';
import Vidro from './Vidro';

const DURACAO_MS = 6000;

/** Banner de vidro que desce do topo quando chega um aviso novo (troca de plataforma, embarque...). */
export default function BannerAviso({ aoAbrir }) {
  const { novo, dispensarNovo } = useAvisos();
  const insets = useSafeAreaInsets();
  const desloca = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    if (!novo) return undefined;
    Animated.spring(desloca, { toValue: 0, useNativeDriver: true, friction: 8 }).start();
    const timer = setTimeout(fechar, DURACAO_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novo?.id]);

  function fechar() {
    Animated.timing(desloca, { toValue: -160, duration: 220, useNativeDriver: true }).start(() => dispensarNovo());
  }

  if (!novo) return null;
  return (
    <Animated.View pointerEvents="box-none" style={[styles.posicao, { top: insets.top + 8, transform: [{ translateY: desloca }] }]}>
      <Pressable onPress={() => { fechar(); aoAbrir?.(); }} accessibilityRole="alert" accessibilityLabel={`${novo.titulo}. ${novo.mensagem}`}>
        <Vidro raio={raio.lg} style={styles.banner} intensidade={80} opacidade={0.82}>
          <IconeAviso tipo={novo.tipo} tamanho={42} />
          <View style={styles.texto}>
            <Texto variante="forte" numberOfLines={1}>{novo.titulo} · {novo.destino}</Texto>
            <Texto variante="legenda" cor={cores.texto2} numberOfLines={3}>{novo.mensagem}</Texto>
          </View>
          <Pressable onPress={fechar} hitSlop={12} accessibilityLabel="Fechar aviso" style={styles.fechar}>
            <View><X size={18} color={cores.texto3} /></View>
          </Pressable>
        </Vidro>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  posicao: { position: 'absolute', left: espaco.md, right: espaco.md, zIndex: 50, elevation: 50 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, padding: espaco.md },
  texto: { flex: 1, gap: 2 },
  fechar: { padding: 4 },
});
