import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CheckCircle2, Link, XCircle } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Botao from '../components/Botao';
import Campo from '../components/Campo';
import Tela from '../components/Tela';
import { useSessao } from '../context/SessaoContext';
import { servidorPadrao } from '../config/servidor';
import { testarServidor } from '../services/api';
import { cores, espaco, raio } from '../theme/tokens';

/** Endereco da API do terminal (util quando o IP do computador muda). */
export default function ServidorScreen({ navigation }) {
  const { servidor, trocarServidor } = useSessao();
  const [url, setUrl] = useState(servidor);
  const [testando, setTestando] = useState(false);
  const [resultado, setResultado] = useState(null);

  async function testarESalvar(endereco) {
    setTestando(true);
    setResultado(null);
    const alvo = (endereco || '').trim();
    try {
      await testarServidor(alvo);
      await trocarServidor(alvo === servidorPadrao() ? null : alvo);
      setResultado({ ok: true, texto: 'Conectado! Servidor salvo.' });
      setTimeout(() => navigation.goBack(), 700);
    } catch (e) {
      setResultado({ ok: false, texto: e.semConexao ? 'Não respondeu. Confira o IP, a porta 8080 e o Wi-Fi.' : e.message });
    } finally {
      setTestando(false);
    }
  }

  return (
    <Tela bordas={['bottom']} comCabecalho>
      <Texto>Endereço da API do PortãoZero (o computador que roda o Spring Boot, na mesma rede Wi-Fi).</Texto>
      <Cartao style={styles.cartao}>
        <Campo
          rotulo="Endereço do servidor"
          icone={Link}
          value={url}
          onChangeText={setUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          placeholder="http://192.168.0.3:8080"
          onSubmitEditing={() => testarESalvar(url)}
        />
        <Botao titulo="Testar e salvar" onPress={() => testarESalvar(url)} carregando={testando} />
        <Botao titulo="Usar o padrão (IP deste Expo)" variante="secundario" onPress={() => { setUrl(servidorPadrao()); testarESalvar(servidorPadrao()); }} />
      </Cartao>
      {resultado ? (
        <View style={[styles.resultado, { backgroundColor: resultado.ok ? cores.sucessoSuave : cores.perigoSuave }]}>
          {resultado.ok ? <CheckCircle2 size={18} color={cores.sucesso} /> : <XCircle size={18} color={cores.perigo} />}
          <Texto variante="forte" cor={resultado.ok ? cores.sucesso : cores.perigo} style={styles.flex}>{resultado.texto}</Texto>
        </View>
      ) : null}
      <Texto variante="legenda">Padrão detectado: {servidorPadrao()}</Texto>
    </Tela>
  );
}

const styles = StyleSheet.create({
  cartao: { gap: espaco.md },
  resultado: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, padding: espaco.md, borderRadius: raio.md },
  flex: { flex: 1 },
});
