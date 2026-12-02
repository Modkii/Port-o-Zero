import { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Bell } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import IconeAviso from '../components/IconeAviso';
import { Vazio } from '../components/Estado';
import Tela from '../components/Tela';
import { useAvisos } from '../context/AvisosContext';
import { cores, espaco } from '../theme/tokens';
import { tempoRelativo } from '../utils/formato';

/** Linha do tempo dos avisos do terminal (chegam em ate 3 s). */
export default function AvisosScreen() {
  const { avisos, lidoAte, marcarLidos } = useAvisos();
  const lidoAoAbrir = useRef(lidoAte);

  useFocusEffect(useCallback(() => {
    lidoAoAbrir.current = lidoAte;
    marcarLidos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marcarLidos]));

  return (
    <Tela comAbas>
      <View>
        <Texto variante="titulo">Avisos</Texto>
        <Texto variante="legenda">Mudanças de plataforma, embarque e bagagem chegam aqui na hora.</Texto>
      </View>
      {avisos.length === 0 ? (
        <Cartao>
          <Vazio icone={Bell} titulo="Nenhum aviso ainda" texto="Quando o terminal mudar sua plataforma ou abrir o embarque, você fica sabendo aqui em segundos." />
        </Cartao>
      ) : null}
      {avisos.map((a) => {
        const novo = a.id > lidoAoAbrir.current;
        return (
          <Cartao key={a.id} style={styles.aviso} destaque={novo}>
            <IconeAviso tipo={a.tipo} />
            <View style={styles.texto}>
              <View style={styles.linha}>
                <Texto variante="forte" style={styles.flex} numberOfLines={1}>{a.titulo}</Texto>
                <Texto variante="legenda">{tempoRelativo(a.criadoEm)}</Texto>
              </View>
              <Texto variante="corpo" style={styles.mensagem}>{a.mensagem}</Texto>
              <Texto variante="legenda" cor={cores.primaria}>{a.destino} · {a.codigo}{novo ? ' · novo' : ''}</Texto>
            </View>
          </Cartao>
        );
      })}
    </Tela>
  );
}

const styles = StyleSheet.create({
  aviso: { flexDirection: 'row', gap: espaco.md, alignItems: 'flex-start' },
  texto: { flex: 1, gap: 4 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm },
  flex: { flex: 1 },
  mensagem: { fontSize: 14, lineHeight: 20 },
});
