import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { createNavigationContainerRef, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Bell, Bus, Ticket } from 'lucide-react-native';
import { SessaoProvider, useSessao } from './src/context/SessaoContext';
import { AvisosProvider, useAvisos } from './src/context/AvisosContext';
import BannerAviso from './src/components/BannerAviso';
import FundoVidro from './src/components/FundoVidro';
import BarraAbas from './src/components/BarraAbas';
import EntrarScreen from './src/screens/EntrarScreen';
import ViagensScreen from './src/screens/ViagensScreen';
import NovaViagemScreen from './src/screens/NovaViagemScreen';
import PoltronaScreen from './src/screens/PoltronaScreen';
import ServidorScreen from './src/screens/ServidorScreen';
import BilheteScreen from './src/screens/BilheteScreen';
import BagagemScreen from './src/screens/BagagemScreen';
import AvisosScreen from './src/screens/AvisosScreen';
import FiscalScreen from './src/screens/FiscalScreen';
import { cores, fontes } from './src/theme/tokens';

const Pilha = createNativeStackNavigator();
const Abas = createBottomTabNavigator();
const ios = Platform.OS === 'ios';
const navegacao = createNavigationContainerRef();

/** Fundo transparente em toda a navegacao: o FundoVidro aparece atras das telas de vidro. */
const tema = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: cores.primaria, background: 'transparent', card: 'transparent', text: cores.tinta, border: 'transparent' },
};

/** Cabecalho de vidro no iOS (transparente com desfoque); nas outras plataformas, translucido. */
const cabecalho = {
  headerShadowVisible: false,
  headerTransparent: ios,
  headerBlurEffect: ios ? 'systemChromeMaterialLight' : undefined,
  headerStyle: ios ? undefined : { backgroundColor: 'rgba(242,238,252,0.92)' },
  headerTitleStyle: { fontFamily: fontes.negrito, fontSize: 17, color: cores.tinta },
  headerTintColor: cores.primaria,
  headerBackTitle: 'Voltar',
  contentStyle: { backgroundColor: 'transparent' },
};

function AbasPassageiro() {
  const { naoLidos } = useAvisos();
  return (
    <Abas.Navigator tabBar={(props) => <BarraAbas {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' } }}>
      <Abas.Screen name="Viagens" component={ViagensScreen} options={{ title: 'Minhas viagens', tabBarLabel: 'Viagens', tabBarIcon: ({ color, size }) => <Bus color={color} size={size} /> }} />
      <Abas.Screen name="Bilhete" component={BilheteScreen} options={{ title: 'Bilhete', tabBarIcon: ({ color, size }) => <Ticket color={color} size={size} /> }} />
      <Abas.Screen name="Avisos" component={AvisosScreen} options={{ title: 'Avisos', tabBarBadge: naoLidos ? String(Math.min(naoLidos, 9)) : undefined, tabBarIcon: ({ color, size }) => <Bell color={color} size={size} /> }} />
    </Abas.Navigator>
  );
}

function Rotas() {
  const { passageiro, carregando } = useSessao();
  if (carregando) return <View style={styles.centro}><ActivityIndicator color={cores.primaria} /></View>;
  return (
    <Pilha.Navigator screenOptions={cabecalho}>
      {passageiro ? (
        <>
          <Pilha.Screen name="Abas" component={AbasPassageiro} options={{ headerShown: false, title: 'PortãoZero' }} />
          <Pilha.Screen name="NovaViagem" component={NovaViagemScreen} options={{ title: 'Nova viagem' }} />
          <Pilha.Screen name="Poltrona" component={PoltronaScreen} options={{ title: 'Escolha a poltrona' }} />
          <Pilha.Screen name="Bagagem" component={BagagemScreen} options={{ title: 'Bagagem expressa' }} />
        </>
      ) : (
        <Pilha.Screen name="Entrar" component={EntrarScreen} options={{ headerShown: false, title: 'PortãoZero' }} />
      )}
      <Pilha.Screen name="Fiscal" component={FiscalScreen} options={{ title: 'Validador · fiscal' }} />
      <Pilha.Screen name="Servidor" component={ServidorScreen} options={{ title: 'Servidor do terminal', presentation: 'modal' }} />
    </Pilha.Navigator>
  );
}

export default function App() {
  const [fontesProntas] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  return (
    <SafeAreaProvider>
      <View style={styles.raiz}>
        <FundoVidro />
        <StatusBar style="dark" />
        {fontesProntas ? (
          <SessaoProvider>
            <AvisosProvider>
              <NavigationContainer ref={navegacao} theme={tema} documentTitle={{ formatter: (opcoes) => (opcoes?.title && opcoes.title !== 'PortãoZero' ? `${opcoes.title} · PortãoZero` : 'PortãoZero') }}>
                <Rotas />
              </NavigationContainer>
              <BannerAviso aoAbrir={() => navegacao.isReady() && navegacao.navigate('Abas', { screen: 'Avisos' })} />
            </AvisosProvider>
          </SessaoProvider>
        ) : (
          <View style={styles.centro}><ActivityIndicator color={cores.primaria} /></View>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: cores.fundo },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
