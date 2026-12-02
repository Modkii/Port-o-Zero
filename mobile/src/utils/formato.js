/** Datas da API chegam como "2026-11-27T20:05:00" (horario local do terminal). */
export function paraData(iso) {
  return iso ? new Date(iso) : null;
}

export function hora(iso) {
  const d = paraData(iso);
  if (!d) return '--:--';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function minutosAte(iso, agora = new Date()) {
  const d = paraData(iso);
  return d ? Math.round((d.getTime() - agora.getTime()) / 60000) : null;
}

/** "sai em 38 min", "sai em 1 h 05", "saiu há 3 min". */
export function contagem(iso, agora = new Date()) {
  const min = minutosAte(iso, agora);
  if (min === null) return '';
  if (min < 0) return `saiu há ${Math.abs(min)} min`;
  if (min === 0) return 'saindo agora';
  if (min < 60) return `sai em ${min} min`;
  return `sai em ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}

/** 45 -> "< 1 min", 96 -> "2 min". */
export function duracao(segundos) {
  if (segundos == null) return '';
  if (segundos < 60) return '< 1 min';
  return `${Math.ceil(segundos / 60)} min`;
}

/** Versao curta para listas: "em 20 min", "em 1h10", "partiu". */
export function emQuanto(iso, agora = new Date()) {
  const min = minutosAte(iso, agora);
  if (min === null) return '';
  if (min <= 0) return 'partiu';
  if (min < 60) return `em ${min} min`;
  return `em ${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}

export function saudacao(agora = new Date()) {
  const h = agora.getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function iniciais(nome = '') {
  const partes = nome.replace(/^Dona\s+/i, '').trim().split(/\s+/);
  return ((partes[0]?.[0] || '') + (partes[partes.length - 1]?.[0] || '')).toUpperCase();
}

export function primeiroNome(nome = '') {
  const partes = nome.trim().split(/\s+/);
  return partes[0] === 'Dona' && partes[1] ? `Dona ${partes[1]}` : partes[0];
}

/** 129.9 -> "R$ 129,90" (sem depender de Intl, que varia entre motores JS). */
export function moeda(valor) {
  if (valor == null) return '';
  const [inteiro, centavos] = Number(valor).toFixed(2).split('.');
  return `R$ ${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${centavos}`;
}

/** "agora", "há 3 min", "há 2 h" ou o horario. */
export function tempoRelativo(iso, agora = new Date()) {
  const d = paraData(iso);
  if (!d) return '';
  const min = Math.floor((agora.getTime() - d.getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 180) return `há ${Math.floor(min / 60)} h`;
  return hora(iso);
}

/** "18,5" -> 18.5 ; texto invalido -> NaN */
export function numero(texto) {
  return Number(String(texto ?? '').trim().replace(',', '.'));
}
