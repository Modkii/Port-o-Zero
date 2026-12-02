import { servidorPadrao } from '../config/servidor';

/** Erro padronizado: status 0 = sem conexao com a API. */
export class ApiError extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }

  get semConexao() {
    return this.status === 0;
  }
}

const MENSAGEM_SEM_CONEXAO = 'Sem conexão com o servidor do terminal.';
let baseUrl = servidorPadrao();

export const definirServidor = (url) => {
  baseUrl = (url || servidorPadrao()).trim().replace(/\/$/, '');
};
export const servidorAtual = () => baseUrl;

async function requisitar(caminho, { method = 'GET', body, timeout = 8000 } = {}) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), timeout);
  let resposta;
  try {
    resposta = await fetch(`${baseUrl}${caminho}`, {
      method,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: controle.signal,
    });
  } catch {
    throw new ApiError(0, MENSAGEM_SEM_CONEXAO);
  } finally {
    clearTimeout(timer);
  }

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    dados = null;
  }
  if (!resposta.ok) {
    if ([502, 503, 504].includes(resposta.status)) throw new ApiError(0, MENSAGEM_SEM_CONEXAO);
    throw new ApiError(resposta.status, dados?.mensagem || `Erro ${resposta.status}`);
  }
  return dados;
}

const cod = (codigo) => encodeURIComponent(codigo);

/** Endpoints da API PortaoZero usados pelo app. */
export const api = {
  login: (email, senha) => requisitar('/api/auth/login', { method: 'POST', body: { email, senha } }),
  cadastrar: (dados) => requisitar('/api/passageiros', { method: 'POST', body: dados }),
  passageiros: () => requisitar('/api/passageiros'),
  passageiro: (id) => requisitar(`/api/passageiros/${id}`, { timeout: 3000 }),
  bilhetesDoPassageiro: (id) => requisitar(`/api/passageiros/${id}/bilhetes`),
  bilhete: (codigo) => requisitar(`/api/bilhetes/${cod(codigo)}`),
  checkin: (codigo) => requisitar(`/api/bilhetes/${cod(codigo)}/checkin`, { method: 'POST' }),
  eventos: (codigo, desde = 0) => requisitar(`/api/bilhetes/${cod(codigo)}/eventos?desde=${desde}`, { timeout: 5000 }),
  bagagens: (codigo) => requisitar(`/api/bilhetes/${cod(codigo)}/bagagens`),
  declararBagagem: (codigo, dados) => requisitar(`/api/bilhetes/${cod(codigo)}/bagagens`, { method: 'POST', body: dados }),
  partidas: () => requisitar('/api/partidas'),
  poltronas: (partidaId) => requisitar(`/api/partidas/${partidaId}/poltronas`),
  reservar: (dados) => requisitar('/api/bilhetes', { method: 'POST', body: dados }),
  cancelar: (codigo) => requisitar(`/api/bilhetes/${cod(codigo)}`, { method: 'DELETE' }),
  validar: (dados) => requisitar('/api/validacoes', { method: 'POST', body: dados }),
  painel: () => requisitar('/api/painel/resumo', { timeout: 5000 }),
  abrirEmbarque: (partidaId) => requisitar(`/api/painel/partidas/${partidaId}/embarque`, { method: 'POST' }),
};

/** Testa um endereco sem alterar o servidor em uso. */
export async function testarServidor(url) {
  const anterior = baseUrl;
  definirServidor(url);
  try {
    await requisitar('/api/passageiros', { timeout: 5000 });
    return true;
  } finally {
    baseUrl = anterior;
  }
}
