import { Pressable, StyleSheet, View } from 'react-native';
import { ArrowRight, BusFront, ChevronRight, Info } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Etiqueta from '../components/Etiqueta';
import AvisoConexao from '../components/AvisoConexao';
import { Carregando, Vazio } from '../components/Estado';
import Tela from '../components/Tela';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { cores, espaco, raio } from '../theme/tokens';
import { emQuanto, hora, minutosAte, moeda } from '../utils/formato';

/** Passo 1 de "Adicionar viagem": escolher a partida do terminal. */
export default function NovaViagemScreen({ navigation }) {
  const { dados: partidas, carregando, atualizando, erro, offline, salvoEm, recarregar } = useDadosComCache('pz:partidas', api.partidas);
  const disponiveis = (partidas || []).filter((p) => p.status !== 'ENCERRADA' && minutosAte(p.horario) > 0);

  return (
    <Tela bordas={[]} comCabecalho aoAtualizar={() => recarregar()} atualizando={atualizando}>
      <View style={styles.dica}>
        <Info size={16} color={cores.primaria} />
        <Texto variante="legenda" cor={cores.texto2} style={styles.flex}>
          Partidas de hoje no Terminal Tietê. O pagamento é feito no app ClickBus; aqui você escolhe a viagem e a poltrona.
        </Texto>
      </View>
      {offline ? <AvisoConexao salvoEm={salvoEm} /> : null}
      {carregando && !partidas ? <Carregando texto="Buscando partidas..." /> : null}
      {!partidas && erro && !carregando ? (
        <Vazio icone={BusFront} titulo="Não foi possível carregar as partidas" texto={erro.message} acao="Tentar de novo" aoAgir={() => recarregar()} />
      ) : null}
      {partidas && disponiveis.length === 0 ? (
        <Vazio icone={BusFront} titulo="Sem partidas disponíveis agora" texto="Volte mais tarde ou peça ao operador para cadastrar novos horários." />
      ) : null}

      {disponiveis.map((p) => {
        const lotando = p.assentosLivres <= 8;
        const esgotado = p.assentosLivres === 0;
        return (
          <Pressable key={p.id} disabled={esgotado} onPress={() => navigation.navigate('Poltrona', { partida: p })} accessibilityRole="button" accessibilityLabel={`${p.destino} às ${hora(p.horario)}`}>
            {({ pressed }) => (
              <Cartao style={[styles.partida, pressed && styles.pressionado, esgotado && styles.esgotado]}>
                <View style={styles.horario}>
                  <Texto variante="numero" style={styles.hora}>{hora(p.horario)}</Texto>
                  <Texto variante="legenda" numberOfLines={1}>{emQuanto(p.horario)}</Texto>
                </View>
                <View style={styles.flex}>
                  <View style={styles.destino}>
                    <ArrowRight size={14} color={cores.primaria} strokeWidth={2.6} />
                    <Texto variante="subtitulo" numberOfLines={1} style={styles.flex}>{p.destino}</Texto>
                  </View>
                  <Texto variante="legenda" numberOfLines={1}>{p.viacao} · plataforma {p.plataforma}</Texto>
                  <View style={styles.rodape}>
                    <Texto variante="forte" cor={cores.primaria}>{moeda(p.preco)}</Texto>
                    <Etiqueta texto={esgotado ? 'Esgotado' : `${p.assentosLivres} livres`} tom={esgotado ? 'perigo' : lotando ? 'alerta' : 'sucesso'} />
                  </View>
                </View>
                <ChevronRight size={20} color={cores.texto3} />
              </Cartao>
            )}
          </Pressable>
        );
      })}
    </Tela>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  dica: { flexDirection: 'row', gap: espaco.sm, alignItems: 'flex-start', padding: espaco.md, borderRadius: raio.md, backgroundColor: 'rgba(91,46,230,0.07)' },
  partida: { flexDirection: 'row', alignItems: 'center', gap: espaco.md },
  horario: { width: 74, alignItems: 'flex-start' },
  hora: { fontSize: 24 },
  destino: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rodape: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: espaco.sm },
  pressionado: { transform: [{ scale: 0.985 }] },
  esgotado: { opacity: 0.55 },
});
