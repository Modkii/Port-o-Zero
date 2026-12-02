/**
 * Tela inicial: entrar com e-mail e senha ou criar conta (nome, e-mail, senha e prioridade).
 * Tem atalhos para as contas de demonstracao, o acesso ao modo Fiscal e o ajuste do endereco do servidor.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Accessibility, Lock, Mail, ScanLine, Server, User } from 'lucide-react-native';
import Texto from '../components/Texto';
import Cartao from '../components/Cartao';
import Botao from '../components/Botao';
import Campo from '../components/Campo';
import Segmentos from '../components/Segmentos';
import Vidro from '../components/Vidro';
import Tela from '../components/Tela';
import { useSessao } from '../context/SessaoContext';
import { useDadosComCache } from '../hooks/useDadosComCache';
import { api } from '../services/api';
import { cores, espaco, raio } from '../theme/tokens';
import { iniciais, primeiroNome } from '../utils/formato';

const SENHA_DEMO = '123456';
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function EntrarScreen({ navigation }) {
  const { entrar, servidor } = useSessao();
  const [modo, setModo] = useState('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [prioridade, setPrioridade] = useState(false);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const { dados: demos } = useDadosComCache('pz:perfis', api.passageiros);

  function validar() {
    const e = {};
    if (modo === 'cadastro' && nome.trim().length < 2) e.nome = 'Informe seu nome.';
    if (!EMAIL_VALIDO.test(email.trim())) e.email = 'E-mail inválido.';
    if (senha.length < (modo === 'cadastro' ? 6 : 1)) e.senha = modo === 'cadastro' ? 'Mínimo de 6 caracteres.' : 'Informe sua senha.';
    setErros(e);
    return Object.keys(e).length === 0;
  }

  async function enviar() {
    setErroGeral(null);
    if (!validar()) return;
    setEnviando(true);
    try {
      const p = modo === 'cadastro'
        ? await api.cadastrar({ nome: nome.trim(), email: email.trim(), senha, prioridade })
        : await api.login(email.trim(), senha);
      await entrar(p);
    } catch (e) {
      setErroGeral(e.semConexao ? `Sem conexão com o servidor (${servidor}).` : e.message);
    } finally {
      setEnviando(false);
    }
  }

  async function entrarDemo(perfil) {
    setErroGeral(null);
    setEnviando(true);
    try {
      await entrar(await api.login(perfil.email, SENHA_DEMO));
    } catch (e) {
      setErroGeral(e.message);
    } finally {
      setEnviando(false);
    }
  }

  const trocarModo = (m) => { setModo(m); setErros({}); setErroGeral(null); };

  return (
    <Tela>
      <View style={styles.marca}>
        <Vidro raio={14} style={styles.logo}><Texto variante="titulo" cor={cores.primaria}>0</Texto></Vidro>
        <Texto variante="subtitulo">PortãoZero</Texto>
      </View>
      <View style={styles.chamada}>
        <Texto variante="display">Embarque <Texto variante="display" cor={cores.primaria}>sem fila</Texto> no terminal.</Texto>
        <Texto>Check-in ao chegar, portão mais rápido e bilhete que funciona sem internet.</Texto>
      </View>

      <Cartao style={styles.formulario}>
        <Segmentos opcoes={[{ valor: 'entrar', rotulo: 'Entrar' }, { valor: 'cadastro', rotulo: 'Criar conta' }]} valor={modo} aoMudar={trocarModo} />
        {modo === 'cadastro' ? (
          <Campo rotulo="Nome" icone={User} value={nome} onChangeText={setNome} placeholder="Como no documento" autoCapitalize="words" erro={erros.nome} textContentType="name" />
        ) : null}
        <Campo rotulo="E-mail" icone={Mail} value={email} onChangeText={setEmail} placeholder="voce@email.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} erro={erros.email} textContentType="emailAddress" />
        <Campo rotulo="Senha" icone={Lock} value={senha} onChangeText={setSenha} placeholder={modo === 'cadastro' ? 'Mínimo 6 caracteres' : 'Sua senha'} secureTextEntry erro={erros.senha} onSubmitEditing={enviar} textContentType={modo === 'cadastro' ? 'newPassword' : 'password'} />
        {modo === 'cadastro' ? (
          <Pressable style={styles.prioridade} onPress={() => setPrioridade(!prioridade)} accessibilityRole="switch" accessibilityState={{ checked: prioridade }}>
            <Accessibility size={20} color={cores.alerta} />
            <View style={styles.flex}>
              <Texto variante="forte">Tenho prioridade</Texto>
              <Texto variante="legenda">Idoso, gestante ou PCD: o app considera a fila preferencial.</Texto>
            </View>
            <Switch value={prioridade} onValueChange={setPrioridade} trackColor={{ true: cores.primaria, false: '#D9D4E6' }} thumbColor={cores.branco} />
          </Pressable>
        ) : null}
        {erroGeral ? <Texto variante="legenda" cor={cores.perigo} style={styles.centro}>{erroGeral}</Texto> : null}
        <Botao titulo={modo === 'cadastro' ? 'Criar conta e entrar' : 'Entrar'} onPress={enviar} carregando={enviando} />
      </Cartao>

      {demos?.length ? (
        <View style={styles.demos}>
          <Texto variante="rotulo">Contas de demonstração · senha 123456</Texto>
          <View style={styles.linhaDemos}>
            {demos.map((p) => (
              <Pressable key={p.id} onPress={() => entrarDemo(p)} style={styles.flex} accessibilityRole="button" accessibilityLabel={`Entrar como ${p.nome}`}>
                {({ pressed }) => (
                  <Vidro raio={raio.md} style={[styles.demo, pressed && styles.pressionado]} interativo>
                    <View style={[styles.avatar, p.prioridade && styles.avatarPrioridade]}>
                      <Texto variante="forte" cor={p.prioridade ? cores.alerta : cores.primaria}>{iniciais(p.nome)}</Texto>
                    </View>
                    <Texto variante="legenda" cor={cores.tinta} numberOfLines={1}>{primeiroNome(p.nome)}</Texto>
                  </Vidro>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <Botao titulo="Sou fiscal de embarque" icone={ScanLine} variante="secundario" onPress={() => navigation.navigate('Fiscal')} />

      <Pressable onPress={() => navigation.navigate('Servidor')} style={styles.servidor} accessibilityRole="button">
        <Server size={14} color={cores.texto3} />
        <Texto variante="legenda" numberOfLines={1} style={styles.flex}>Servidor: {servidor}</Texto>
        <Texto variante="legenda" cor={cores.primaria}>Alterar</Texto>
      </Pressable>
    </Tela>
  );
}

const styles = StyleSheet.create({
  marca: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, marginTop: espaco.sm },
  logo: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  chamada: { gap: espaco.sm },
  formulario: { gap: espaco.md, padding: espaco.lg + 2 },
  prioridade: { flexDirection: 'row', alignItems: 'center', gap: espaco.md, padding: espaco.md, borderRadius: raio.md, backgroundColor: 'rgba(255,243,220,0.7)' },
  flex: { flex: 1 },
  centro: { textAlign: 'center' },
  demos: { gap: espaco.sm },
  linhaDemos: { flexDirection: 'row', gap: espaco.sm },
  demo: { alignItems: 'center', gap: 6, paddingVertical: espaco.md, paddingHorizontal: espaco.sm },
  pressionado: { transform: [{ scale: 0.96 }] },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(91,46,230,0.12)', alignItems: 'center', justifyContent: 'center' },
  avatarPrioridade: { backgroundColor: 'rgba(184,110,0,0.14)' },
  servidor: { flexDirection: 'row', alignItems: 'center', gap: espaco.sm, paddingVertical: espaco.sm },
});
