import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Cache local (AsyncStorage). Guarda o ultimo estado bom vindo da API para o app
 * continuar mostrando bilhete, QR e itinerario quando o terminal estiver sem sinal.
 */
export const chaves = {
  passageiro: 'pz:passageiro',
  servidor: 'pz:servidor',
  bilhetes: (passageiroId) => `pz:bilhetes:${passageiroId}`,
  bilhete: (codigo) => `pz:bilhete:${codigo}`,
  eventos: (codigo) => `pz:eventos:${codigo}`,
  partidaFiscal: 'pz:fiscal:partida',
};

export async function ler(chave) {
  try {
    const texto = await AsyncStorage.getItem(chave);
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

export async function salvar(chave, valor) {
  try {
    await AsyncStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    // Cache e melhor esforco: falhar aqui nao pode quebrar a tela.
  }
}

export async function remover(chave) {
  try {
    await AsyncStorage.removeItem(chave);
  } catch {
    // idem
  }
}
