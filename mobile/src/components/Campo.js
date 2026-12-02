import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { cores, espaco, fontes, raio, vidro } from '../theme/tokens';
import Texto from './Texto';

/** Campo de texto translucido com rotulo, icone e mensagem de erro. */
export default function Campo({ rotulo, erro, icone: Icone, style, ...props }) {
  const [foco, setFoco] = useState(false);
  return (
    <View style={[styles.grupo, style]}>
      {rotulo ? <Texto variante="rotulo">{rotulo}</Texto> : null}
      <View style={[styles.caixa, foco && styles.foco, erro && styles.erro]}>
        {Icone ? <Icone size={18} color={foco ? cores.primaria : cores.texto3} /> : null}
        <TextInput
          placeholderTextColor={cores.texto3}
          style={styles.entrada}
          onFocus={() => setFoco(true)}
          onBlur={() => setFoco(false)}
          accessibilityLabel={rotulo}
          {...props}
        />
      </View>
      {erro ? <Texto variante="legenda" cor={cores.perigo}>{erro}</Texto> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: 6 },
  caixa: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, height: 52, paddingHorizontal: espaco.md, borderRadius: raio.md, backgroundColor: vidro.campo, borderWidth: 1, borderColor: 'rgba(23,18,43,0.08)' },
  foco: { borderColor: cores.primaria, backgroundColor: 'rgba(255,255,255,0.92)' },
  erro: { borderColor: cores.perigo },
  entrada: { flex: 1, height: '100%', fontFamily: fontes.media, fontSize: 16, color: cores.tinta },
});
