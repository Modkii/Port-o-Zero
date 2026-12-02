import { Platform } from 'react-native';
import Constants from 'expo-constants';

export const PORTA_API = 8080;

/**
 * Endereco padrao da API.
 * 1) EXPO_PUBLIC_API_URL (arquivo .env), se existir;
 * 2) na web: a propria origem da pagina (o Metro repassa /api para a API - ver metro.config.js);
 * 3) no celular: o mesmo computador que roda o Expo (o celular ja alcanca esse IP pelo Wi-Fi);
 * 4) localhost.
 */
export function servidorPadrao() {
  const doEnv = process.env.EXPO_PUBLIC_API_URL;
  if (doEnv) return doEnv.replace(/\/$/, '');
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin?.startsWith('http')) {
    return window.location.origin;
  }
  const hostUri = Constants.expoConfig?.hostUri || Constants.expoGoConfig?.debuggerHost;
  const host = hostUri ? hostUri.split(':')[0] : null;
  if (host && host !== 'localhost' && host !== '127.0.0.1') return `http://${host}:${PORTA_API}`;
  return `http://localhost:${PORTA_API}`;
}
