/**
 * Bateria de testes extremos da API PortaoZero (caixa-preta, via HTTP).
 * Uso: node teste-extremo-api.js [http://localhost:8080]
 * Zera a demo no inicio e no fim. Imprime PASSOU/FALHOU por caso e um resumo.
 */
const BASE = process.argv[2] || 'http://localhost:8080';
const resultados = [];

async function req(metodo, caminho, corpo, { tipo = 'application/json', bruto } = {}) {
  const opcoes = { method: metodo, headers: {} };
  if (corpo !== undefined || bruto !== undefined) {
    opcoes.headers['Content-Type'] = tipo;
    opcoes.body = bruto !== undefined ? bruto : JSON.stringify(corpo);
  }
  const r = await fetch(BASE + caminho, opcoes);
  const texto = await r.text();
  let json = null;
  try { json = texto ? JSON.parse(texto) : null; } catch { json = null; }
  return { status: r.status, json, texto, headers: r.headers };
}

function caso(nome, ok, detalhe = '') {
  resultados.push({ nome, ok: Boolean(ok), detalhe });
  console.log(`${ok ? 'PASSOU' : 'FALHOU'}  ${nome}${!ok && detalhe ? `  ->  ${detalhe}` : ''}`);
}

const esperaStatus = async (nome, promessa, esperado, extra) => {
  const r = await promessa;
  const lista = Array.isArray(esperado) ? esperado : [esperado];
  let ok = lista.includes(r.status);
  let detalhe = `status ${r.status} (esperado ${lista.join('/')}) ${r.texto.slice(0, 160)}`;
  if (ok && extra) {
    const res = extra(r);
    if (res !== true) { ok = false; detalhe = String(res); }
  }
  caso(nome, ok, detalhe);
  return r;
};

const reset = () => req('POST', '/api/demo/reset');
let seq = 0;
const novoEmail = () => `extremo${Date.now()}${seq++}@teste.com`;
async function novaConta(prioridade = false) {
  const r = await req('POST', '/api/passageiros', { nome: 'Teste Extremo', email: novoEmail(), senha: 'segredo1', prioridade });
  return r.json;
}

async function main() {
  console.log(`\n=== Bateria extrema PortaoZero em ${BASE} ===\n`);
  await esperaStatus('Reset da demo', reset(), 200);

  // ---------- HTTP generico ----------
  await esperaStatus('Rota inexistente -> 404 em JSON', req('GET', '/api/nao-existe'), 404, (r) => (r.json?.mensagem ? true : 'sem mensagem JSON'));
  await esperaStatus('Metodo errado (GET em rota POST) -> 405', req('GET', '/api/validacoes'), 405);
  await esperaStatus('Content-Type text/plain -> 415', req('POST', '/api/auth/login', undefined, { tipo: 'text/plain', bruto: 'oi' }), 415);
  await esperaStatus('JSON malformado -> 400', req('POST', '/api/auth/login', undefined, { bruto: '{"email": ' }), 400);
  await esperaStatus('Corpo vazio -> 400', req('POST', '/api/passageiros', undefined, { bruto: '' }), 400);
  const pre = await fetch(BASE + '/api/partidas', { method: 'OPTIONS', headers: { Origin: 'http://exemplo.com', 'Access-Control-Request-Method': 'POST' } });
  caso('CORS preflight libera origem externa', pre.status === 200 && pre.headers.get('access-control-allow-origin'), `status ${pre.status}`);
  await esperaStatus('Swagger disponivel', req('GET', '/v3/api-docs'), 200, (r) => (r.json?.paths ? true : 'sem paths'));

  // ---------- Cadastro / login ----------
  const email = `  Novo.${Date.now()}@Teste.COM `;
  const emailNorm = email.trim().toLowerCase();
  await esperaStatus('Cadastro valido -> 201 e e-mail normalizado', req('POST', '/api/passageiros', { nome: 'José 🚌 Ñandú', email, senha: 'segredo1', prioridade: false }), 201,
    (r) => (r.json.email === emailNorm && r.json.nome === 'José 🚌 Ñandú' ? true : `email=${r.json.email} nome=${r.json.nome}`));
  await esperaStatus('Resposta do cadastro nao expoe senha/hash', req('POST', '/api/auth/login', { email: emailNorm, senha: 'segredo1' }), 200,
    (r) => (!/senha|hash|\$2a\$/i.test(r.texto) ? true : 'expôs senha/hash'));
  await esperaStatus('Login com e-mail em maiusculas e espacos', req('POST', '/api/auth/login', { email: `  ${emailNorm.toUpperCase()} `, senha: 'segredo1' }), 200);
  await esperaStatus('E-mail repetido (outra caixa) -> 409', req('POST', '/api/passageiros', { nome: 'Outro', email: emailNorm.toUpperCase(), senha: 'segredo1' }), 409);
  await esperaStatus('Nome com 1 letra -> 400', req('POST', '/api/passageiros', { nome: 'A', email: novoEmail(), senha: 'segredo1' }), 400);
  await esperaStatus('Nome com 101 letras -> 400', req('POST', '/api/passageiros', { nome: 'A'.repeat(101), email: novoEmail(), senha: 'segredo1' }), 400);
  await esperaStatus('Nome so com espacos -> 400', req('POST', '/api/passageiros', { nome: '     ', email: novoEmail(), senha: 'segredo1' }), 400);
  await esperaStatus('E-mail invalido -> 400', req('POST', '/api/passageiros', { nome: 'Teste', email: 'sem-arroba', senha: 'segredo1' }), 400);
  await esperaStatus('E-mail com 200 caracteres -> 400', req('POST', '/api/passageiros', { nome: 'Teste', email: `${'a'.repeat(190)}@teste.com`, senha: 'segredo1' }), 400);
  await esperaStatus('Senha com 5 caracteres -> 400', req('POST', '/api/passageiros', { nome: 'Teste', email: novoEmail(), senha: '12345' }), 400);
  await esperaStatus('Senha com 61 caracteres -> 400', req('POST', '/api/passageiros', { nome: 'Teste', email: novoEmail(), senha: 'x'.repeat(61) }), 400);
  await esperaStatus('Campos faltando -> 400', req('POST', '/api/passageiros', {}), 400);
  await esperaStatus('Tentativa de injecao SQL no e-mail nao quebra (400/201, nunca 500)', req('POST', '/api/passageiros', { nome: 'Teste', email: "x'or'1'='1@teste.com", senha: 'segredo1' }), [201, 400]);
  await esperaStatus('Injecao SQL no login -> 401', req('POST', '/api/auth/login', { email: "' OR 1=1 --", senha: "' OR 1=1 --" }), 401);
  await esperaStatus('Nome com <script> e guardado como texto', req('POST', '/api/passageiros', { nome: '<script>alert(1)</script>', email: novoEmail(), senha: 'segredo1' }), 201,
    (r) => (r.json.nome === '<script>alert(1)</script>' ? true : 'nome alterado'));
  await esperaStatus('Senha errada -> 401', req('POST', '/api/auth/login', { email: 'ana@portaozero.app', senha: 'errada' }), 401);
  await esperaStatus('E-mail inexistente -> 401 (mesma mensagem)', req('POST', '/api/auth/login', { email: 'ninguem@teste.com', senha: 'qualquer' }), 401,
    (r) => (r.json?.mensagem === 'E-mail ou senha incorretos.' ? true : r.json?.mensagem));
  await esperaStatus('Login com campos vazios -> 400', req('POST', '/api/auth/login', { email: '', senha: '' }), 400);
  await esperaStatus('Dados do passageiro 1', req('GET', '/api/passageiros/1'), 200, (r) => (r.json.email === 'ana@portaozero.app' ? true : r.json.email));
  await esperaStatus('Passageiro inexistente -> 404', req('GET', '/api/passageiros/999999'), 404);
  await esperaStatus('Conta demo Ana entra com 123456', req('POST', '/api/auth/login', { email: 'ana@portaozero.app', senha: '123456' }), 200, (r) => (r.json.id === 1 ? true : `id=${r.json.id}`));

  // ---------- Partidas / poltronas ----------
  const partidas = await esperaStatus('Lista de partidas', req('GET', '/api/partidas'), 200, (r) => (r.json.length === 6 ? true : `${r.json.length} partidas`));
  const ordenadas = partidas.json.every((p, i, a) => i === 0 || a[i - 1].horario <= p.horario);
  caso('Partidas ordenadas por horario', ordenadas);
  caso('Assentos livres coerentes (0..capacidade)', partidas.json.every((p) => p.assentosLivres >= 0 && p.assentosLivres <= p.capacidade));
  await esperaStatus('Poltronas de partida inexistente -> 404', req('GET', '/api/partidas/999/poltronas'), 404);
  await esperaStatus('Poltronas com id nao numerico -> 400', req('GET', '/api/partidas/abc/poltronas'), 400);
  const mapaRio = await esperaStatus('Mapa do Rio mostra poltrona 23 ocupada', req('GET', '/api/partidas/1/poltronas'), 200, (r) => (r.json.ocupadas.includes(23) ? true : 'sem 23'));
  caso('Livres da lista = capacidade - ocupadas do mapa', partidas.json.find((p) => p.id === 1).assentosLivres === 44 - mapaRio.json.ocupadas.length);

  // ---------- Reservar ----------
  const c1 = await novaConta();
  await esperaStatus('Reservar poltrona livre -> 201', req('POST', '/api/bilhetes', { passageiroId: c1.id, partidaId: 6, poltrona: 44 }), 201,
    (r) => (r.json.codigo === 'PZ-FL1044' && r.json.status === 'EMITIDO' ? true : r.json.codigo));
  await esperaStatus('Mesma viagem de novo (outra poltrona) -> 409', req('POST', '/api/bilhetes', { passageiroId: c1.id, partidaId: 6, poltrona: 43 }), 409);
  const c2 = await novaConta();
  await esperaStatus('Poltrona ja vendida -> 409', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 44 }), 409);
  await esperaStatus('Poltrona 0 -> 400', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 0 }), 400);
  await esperaStatus('Poltrona -1 -> 400', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: -1 }), 400);
  await esperaStatus('Poltrona 45 (acima da capacidade) -> 422', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 45 }), 422);
  await esperaStatus('Poltrona 61 -> 400', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 61 }), 400);
  await esperaStatus('Poltrona texto -> 400', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 'dez' }), 400);
  await esperaStatus('Poltrona decimal 2.5 -> 400 (nao arredonda)', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 6, poltrona: 2.5 }), 400);
  await esperaStatus('Passageiro inexistente -> 404', req('POST', '/api/bilhetes', { passageiroId: 999999, partidaId: 6, poltrona: 40 }), 404);
  await esperaStatus('Partida inexistente -> 404', req('POST', '/api/bilhetes', { passageiroId: c2.id, partidaId: 999, poltrona: 40 }), 404);
  await esperaStatus('Sem partidaId -> 400', req('POST', '/api/bilhetes', { passageiroId: c2.id, poltrona: 40 }), 400);

  // Concorrencia: 15 contas novas disputando a MESMA poltrona ao mesmo tempo
  const contas = await Promise.all(Array.from({ length: 15 }, () => novaConta()));
  caso('Criar 15 contas em paralelo sem erro', contas.every((c) => c && c.id), 'alguma conta falhou');
  caso('IDs das contas paralelas sao unicos', new Set(contas.map((c) => c?.id)).size === contas.length);
  const disputa = await Promise.all(contas.map((c) => req('POST', '/api/bilhetes', { passageiroId: c.id, partidaId: 5, poltrona: 40 })));
  const vencedores = disputa.filter((r) => r.status === 201).length;
  const recusados = disputa.filter((r) => r.status === 409).length;
  caso('Disputa pela mesma poltrona: exatamente 1 vence, resto 409', vencedores === 1 && recusados === 14, `201=${vencedores} 409=${recusados} outros=${disputa.filter((r) => ![201, 409].includes(r.status)).map((r) => r.status)}`);
  const mapaSantos = await req('GET', '/api/partidas/5/poltronas');
  caso('Poltrona 40 aparece uma unica vez no mapa', mapaSantos.json.ocupadas.filter((n) => n === 40).length === 1);
  // Concorrencia: 15 contas reservando poltronas DIFERENTES ao mesmo tempo
  const contas2 = await Promise.all(Array.from({ length: 15 }, () => novaConta()));
  const varias = await Promise.all(contas2.map((c, i) => req('POST', '/api/bilhetes', { passageiroId: c.id, partidaId: 3, poltrona: 41 - (i % 4) })));
  const codigos = varias.filter((r) => r.status === 201).map((r) => r.json.codigo);
  caso('Reservas paralelas em poltronas diferentes: codigos unicos', new Set(codigos).size === codigos.length && varias.every((r) => [201, 409].includes(r.status)), `status=${varias.map((r) => r.status)}`);

  // ---------- Check-in ----------
  await esperaStatus('Check-in de bilhete inexistente -> 404', req('POST', '/api/bilhetes/PZ-XX0000/checkin'), 404);
  await esperaStatus('Check-in aceita codigo em minusculas', req('POST', '/api/bilhetes/pz-rj1023/checkin'), 200, (r) => (r.json.status === 'CHECKIN' ? true : r.json.status));
  const filaAntes = (await req('GET', '/api/painel/resumo')).json.portoes;
  await esperaStatus('Check-in repetido e idempotente', req('POST', '/api/bilhetes/PZ-RJ1023/checkin'), 200);
  const filaDepois = (await req('GET', '/api/painel/resumo')).json.portoes;
  caso('Check-in repetido nao aumenta a fila', JSON.stringify(filaAntes) === JSON.stringify(filaDepois));
  const ev = await req('GET', '/api/bilhetes/PZ-RJ1023/eventos');
  caso('Check-in repetido gera 1 aviso so', ev.json.filter((e) => e.tipo === 'CHECKIN').length === 1, `${ev.json.length} avisos`);
  // Check-in duplo simultaneo
  const duplo = await Promise.all([1, 2, 3, 4, 5].map(() => req('POST', '/api/bilhetes/PZ-RJ1007/checkin')));
  const evCida = await req('GET', '/api/bilhetes/PZ-RJ1007/eventos');
  caso('5 check-ins simultaneos geram 1 aviso so', duplo.every((r) => r.status === 200) && evCida.json.filter((e) => e.tipo === 'CHECKIN').length === 1,
    `status=${duplo.map((r) => r.status)} avisos=${evCida.json.length}`);
  await esperaStatus('Eventos com desde nao numerico -> 400', req('GET', '/api/bilhetes/PZ-RJ1023/eventos?desde=abc'), 400);
  await esperaStatus('Eventos com desde negativo -> 200', req('GET', '/api/bilhetes/PZ-RJ1023/eventos?desde=-5'), 200);
  await esperaStatus('Eventos com desde enorme -> lista vazia', req('GET', '/api/bilhetes/PZ-RJ1023/eventos?desde=999999999'), 200, (r) => (r.json.length === 0 ? true : 'nao vazia'));

  // ---------- Bagagem ----------
  const B = (corpo) => req('POST', '/api/bilhetes/PZ-RJ1023/bagagens', corpo);
  await esperaStatus('Mala de exatamente 30 kg / 1 m / 300 dm3 -> aprovada', B({ tipo: 'BAGAGEIRO', pesoKg: 30, alturaCm: 100, larguraCm: 60, comprimentoCm: 50 }), 201,
    (r) => (r.json.aprovada && /^PZ-BG-[A-Z0-9]{4}$/.test(r.json.bagagem.etiqueta) ? true : JSON.stringify(r.json).slice(0, 120)));
  await esperaStatus('Mais 0,1 kg passa da franquia -> recusada', B({ tipo: 'BAGAGEIRO', pesoKg: 0.1, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 200, (r) => (r.json.aprovada === false ? true : 'aprovou'));
  await esperaStatus('Porta-embrulhos 5 kg -> aprovado sem etiqueta', B({ tipo: 'PORTA_EMBRULHOS', pesoKg: 5, alturaCm: 30, larguraCm: 20, comprimentoCm: 15 }), 201, (r) => (r.json.bagagem.etiqueta === null ? true : 'tem etiqueta'));
  await esperaStatus('Porta-embrulhos acima de 5 kg no total -> recusado', B({ tipo: 'PORTA_EMBRULHOS', pesoKg: 0.5, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 200, (r) => (r.json.aprovada === false ? true : 'aprovou'));
  const BC = (corpo) => req('POST', '/api/bilhetes/PZ-CT1018/bagagens', corpo);
  await esperaStatus('Volume com 101 cm -> recusado', BC({ tipo: 'BAGAGEIRO', pesoKg: 10, alturaCm: 101, larguraCm: 20, comprimentoCm: 20 }), 200, (r) => (r.json.aprovada === false ? true : 'aprovou'));
  await esperaStatus('Volume total acima de 300 dm3 -> recusado', BC({ tipo: 'BAGAGEIRO', pesoKg: 10, alturaCm: 100, larguraCm: 70, comprimentoCm: 50 }), 200, (r) => (r.json.aprovada === false ? true : 'aprovou'));
  await esperaStatus('Peso zero -> 400', BC({ tipo: 'BAGAGEIRO', pesoKg: 0, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 400);
  await esperaStatus('Peso negativo -> 400', BC({ tipo: 'BAGAGEIRO', pesoKg: -3, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 400);
  await esperaStatus('Tipo invalido -> 400', BC({ tipo: 'MALA', pesoKg: 3, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 400);
  await esperaStatus('Medida 0 -> 400', BC({ tipo: 'BAGAGEIRO', pesoKg: 3, alturaCm: 0, larguraCm: 10, comprimentoCm: 10 }), 400);
  await esperaStatus('Bagagem em bilhete inexistente -> 404', req('POST', '/api/bilhetes/PZ-XX0000/bagagens', { tipo: 'BAGAGEIRO', pesoKg: 3, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 404);
  // Malas simultaneas tentando estourar a franquia (10 x 5 kg = 50 kg)
  const malas = await Promise.all(Array.from({ length: 10 }, () => BC({ tipo: 'BAGAGEIRO', pesoKg: 5, alturaCm: 20, larguraCm: 20, comprimentoCm: 20 })));
  const lista = await req('GET', '/api/bilhetes/PZ-CT1018/bagagens');
  caso('10 malas simultaneas nao estouram os 30 kg', lista.json.franquia.pesoUsadoKg <= 30, `peso usado=${lista.json.franquia.pesoUsadoKg} status=${malas.map((r) => r.status)}`);

  // ---------- Validacao no portao ----------
  const qrAna = (await req('GET', '/api/bilhetes/PZ-RJ1023')).json.qr;
  await esperaStatus('Validacao sem QR e sem codigo -> 422', req('POST', '/api/validacoes', {}), 422);
  await esperaStatus('Embarque fechado -> NEGADO', req('POST', '/api/validacoes', { qr: qrAna, partidaId: 1 }), 200, (r) => (r.json.motivo === 'EMBARQUE_FECHADO' ? true : r.json.motivo));
  await esperaStatus('QR adulterado -> NEGADO QR_INVALIDO', req('POST', '/api/validacoes', { qr: qrAna.slice(0, -1) + (qrAna.endsWith('A') ? 'B' : 'A'), partidaId: 1 }), 200, (r) => (r.json.motivo === 'QR_INVALIDO' ? true : r.json.motivo));
  await esperaStatus('QR de outro bilhete com assinatura trocada -> QR_INVALIDO', req('POST', '/api/validacoes', { qr: 'PZ-RJ1007.' + qrAna.split('.')[1] }), 200, (r) => (r.json.motivo === 'QR_INVALIDO' ? true : r.json.motivo));
  await esperaStatus('QR gigante (20 mil caracteres) -> NEGADO sem erro', req('POST', '/api/validacoes', { qr: 'A'.repeat(20000) + '.x' }), 200, (r) => (r.json.resultado === 'NEGADO' ? true : r.json.resultado));
  await esperaStatus('QR so com ponto -> NEGADO', req('POST', '/api/validacoes', { qr: '.' }), 200, (r) => (r.json.resultado === 'NEGADO' ? true : 'liberou'));
  await esperaStatus('Abrir embarque do Rio', req('POST', '/api/painel/partidas/1/embarque'), 200);
  await esperaStatus('Abrir embarque de novo -> 422', req('POST', '/api/painel/partidas/1/embarque'), 422);
  await esperaStatus('Onibus errado -> NEGADO', req('POST', '/api/validacoes', { qr: qrAna, partidaId: 2 }), 200, (r) => (r.json.motivo === 'ONIBUS_ERRADO' ? true : r.json.motivo));
  // Duas leituras do mesmo QR ao mesmo tempo (dois fiscais)
  const leituras = await Promise.all([1, 2, 3, 4, 5, 6].map(() => req('POST', '/api/validacoes', { qr: qrAna, partidaId: 1 })));
  const liberados = leituras.filter((r) => r.json?.resultado === 'LIBERADO').length;
  caso('6 leituras simultaneas do mesmo QR: so 1 LIBERADO', liberados === 1, `liberados=${liberados} status=${leituras.map((r) => r.status)}`);
  await esperaStatus('Leitura posterior -> JA_EMBARCADO', req('POST', '/api/validacoes', { qr: qrAna, partidaId: 1 }), 200, (r) => (r.json.motivo === 'JA_EMBARCADO' ? true : r.json.motivo));
  await esperaStatus('Codigo manual em minusculas funciona', req('POST', '/api/validacoes', { codigo: ' pz-rj1007 ', partidaId: 1 }), 200, (r) => (r.json.resultado === 'LIBERADO' && r.json.manual ? true : JSON.stringify(r.json).slice(0, 100)));
  await esperaStatus('Bagagem depois do embarque -> 422', B({ tipo: 'BAGAGEIRO', pesoKg: 1, alturaCm: 10, larguraCm: 10, comprimentoCm: 10 }), 422);
  await esperaStatus('Check-in depois do embarque -> 422', req('POST', '/api/bilhetes/PZ-RJ1023/checkin'), 422);
  await esperaStatus('Cancelar viagem embarcada -> 422', req('DELETE', '/api/bilhetes/PZ-RJ1023'), 422);

  // ---------- Cancelar ----------
  await esperaStatus('Cancelar inexistente -> 404', req('DELETE', '/api/bilhetes/PZ-XX0000'), 404);
  await esperaStatus('Check-in do Bruno', req('POST', '/api/bilhetes/PZ-CT1018/checkin'), 200);
  const qrBrunoAntigo = (await req('GET', '/api/bilhetes/PZ-CT1018')).json.qr;
  const portoesAntes = (await req('GET', '/api/painel/resumo')).json.portoes.reduce((s, p) => s + p.fila, 0);
  await esperaStatus('Cancelar viagem com check-in e bagagem -> 204', req('DELETE', '/api/bilhetes/PZ-CT1018'), 204);
  const portoesDepois = (await req('GET', '/api/painel/resumo')).json.portoes.reduce((s, p) => s + p.fila, 0);
  caso('Cancelar tira o passageiro da fila', portoesDepois === portoesAntes - 1, `antes=${portoesAntes} depois=${portoesDepois}`);
  await esperaStatus('Avisos do bilhete cancelado -> 404', req('GET', '/api/bilhetes/PZ-CT1018/eventos'), 404);
  await esperaStatus('Cancelar duas vezes -> 404', req('DELETE', '/api/bilhetes/PZ-CT1018'), 404);
  const c3 = await novaConta();
  const novoBilhete = await esperaStatus('Poltrona liberada pode ser reservada por outra pessoa', req('POST', '/api/bilhetes', { passageiroId: c3.id, partidaId: 2, poltrona: 18 }), 201);
  await esperaStatus('Abrir embarque de Curitiba', req('POST', '/api/painel/partidas/2/embarque'), 200);
  await esperaStatus('QR (print) do bilhete cancelado NAO vale para o novo dono da poltrona', req('POST', '/api/validacoes', { qr: qrBrunoAntigo, partidaId: 2 }), 200,
    (r) => (r.json.resultado === 'NEGADO' ? true : `LIBERADO para ${r.json.passageiro} com QR antigo (codigo reutilizado ${novoBilhete.json?.codigo})`));
  await esperaStatus('QR do novo bilhete funciona', req('POST', '/api/validacoes', { qr: novoBilhete.json?.qr, partidaId: 2 }), 200, (r) => (r.json.resultado === 'LIBERADO' ? true : r.json.motivo));

  // ---------- Painel ----------
  await esperaStatus('Plataforma 0 -> 400', req('PUT', '/api/painel/partidas/2/plataforma', { plataforma: 0 }), 400);
  await esperaStatus('Plataforma 21 -> 400', req('PUT', '/api/painel/partidas/2/plataforma', { plataforma: 21 }), 400);
  await esperaStatus('Plataforma igual a atual -> 422', req('PUT', '/api/painel/partidas/2/plataforma', { plataforma: 5 }), 422);
  await esperaStatus('Plataforma em partida inexistente -> 404', req('PUT', '/api/painel/partidas/999/plataforma', { plataforma: 3 }), 404);
  await esperaStatus('Trocar plataforma avisa passageiros', req('PUT', '/api/painel/partidas/2/plataforma', { plataforma: 9 }), 200, (r) => (/passageiros avisados/.test(r.json.mensagem) ? true : r.json.mensagem));
  await esperaStatus('Fila negativa -> 400', req('PUT', '/api/painel/portoes/1/fila', { fila: -1 }), 400);
  await esperaStatus('Fila 501 -> 400', req('PUT', '/api/painel/portoes/1/fila', { fila: 501 }), 400);
  await esperaStatus('Fila em portao inexistente -> 404', req('PUT', '/api/painel/portoes/99/fila', { fila: 3 }), 404);
  await esperaStatus('Fila valida -> 200', req('PUT', '/api/painel/portoes/1/fila', { fila: 0 }), 200, (r) => (r.json.fila === 0 ? true : r.json.fila));
  const resumo = await esperaStatus('Resumo do painel', req('GET', '/api/painel/resumo'), 200);
  const k = resumo.json.kpi;
  caso('KPI coerente (embarcados <= check-ins <= bilhetes)', k.embarcados <= k.checkins && k.checkins <= k.bilhetesHoje, JSON.stringify(k));
  caso('KPI minutos = embarcados x 19 s', Math.abs(k.minutosEconomizados - Math.round(k.embarcados * 19 / 6) / 10) < 0.11, JSON.stringify(k));

  // ---------- Painel web e cadastro de partidas (Passo 7) ----------
  const raiz = await fetch(BASE + '/', { redirect: 'manual' });
  caso('"/" redireciona para o painel', [301, 302].includes(raiz.status) && /\/painel\/$/.test(raiz.headers.get('location') || ''), `status ${raiz.status} location=${raiz.headers.get('location')}`);
  await esperaStatus('Pagina /painel/ abre', req('GET', '/painel/'), 200, (r) => (r.texto.includes('Painel do terminal') ? true : 'sem titulo'));
  await esperaStatus('JS do painel nao usa innerHTML (anti-XSS)', req('GET', '/painel/painel.js'), 200, (r) => (!r.texto.includes('innerHTML =') ? true : 'usa innerHTML'));
  const hhmm = (min) => { const d = new Date(Date.now() + min * 60000); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const partidaBase = { destino: 'São José dos Campos', viacao: 'Viação Horizonte', horario: hhmm(120), plataforma: 7, preco: 59.9, capacidade: 20 };
  const nova = await esperaStatus('Cadastrar partida -> 201', req('POST', '/api/painel/partidas', partidaBase), 201,
    (r) => (r.json.status === 'PROGRAMADA' && r.json.assentosLivres === 20 && r.json.origem.includes('Tietê') ? true : JSON.stringify(r.json)));
  const listaApp = await req('GET', '/api/partidas');
  caso('Partida nova aparece na lista do app, em ordem de horario', listaApp.json.some((p) => p.id === nova.json?.id)
    && listaApp.json.every((p, i, a) => i === 0 || a[i - 1].horario <= p.horario));
  const contaSj = await novaConta();
  await esperaStatus('Reserva na partida nova usa a sigla do destino', req('POST', '/api/bilhetes', { passageiroId: contaSj.id, partidaId: nova.json?.id, poltrona: 20 }), 201,
    (r) => (/^PZ-SJ\d{4}$/.test(r.json.codigo) ? true : r.json.codigo));
  await esperaStatus('Poltrona acima da capacidade da partida nova -> 422', req('POST', '/api/bilhetes', { passageiroId: (await novaConta()).id, partidaId: nova.json?.id, poltrona: 21 }), 422);
  const invalidas = [
    ['horario 24:00', { horario: '24:00' }], ['horario "9h"', { horario: '9h' }], ['plataforma 21', { plataforma: 21 }],
    ['capacidade 9', { capacidade: 9 }], ['capacidade 61', { capacidade: 61 }], ['preco negativo', { preco: -5 }],
    ['preco texto', { preco: 'abc' }], ['destino em branco', { destino: '   ' }], ['destino com 81 letras', { destino: 'x'.repeat(81) }],
    ['sem viacao', { viacao: null }],
  ];
  for (const [nome, alteracao] of invalidas) {
    await esperaStatus(`Partida com ${nome} -> 400`, req('POST', '/api/painel/partidas', { ...partidaBase, ...alteracao }), 400);
  }
  if (new Date().getHours() >= 7) {
    await esperaStatus('Partida com horario que ja passou -> 422', req('POST', '/api/painel/partidas', { ...partidaBase, horario: hhmm(-420) }), 422);
  }
  const xss = '<img src=x onerror="alert(1)">';
  await esperaStatus('Destino com HTML e guardado como texto (o painel escapa)', req('POST', '/api/painel/partidas', { ...partidaBase, destino: xss }), 201,
    (r) => (r.json.destino === xss ? true : r.json.destino));
  const paralelas = await Promise.all(Array.from({ length: 10 }, (_, i) => req('POST', '/api/painel/partidas', { ...partidaBase, destino: `Cidade Paralela ${i}` })));
  caso('10 partidas cadastradas em paralelo: todas 201 e IDs unicos', paralelas.every((r) => r.status === 201) && new Set(paralelas.map((r) => r.json?.id)).size === 10,
    `status=${paralelas.map((r) => r.status)}`);
  await esperaStatus('Abrir embarque da partida nova', req('POST', '/api/painel/partidas/' + nova.json?.id + '/embarque'), 200);
  await esperaStatus('Abrir embarque de novo -> 422', req('POST', '/api/painel/partidas/' + nova.json?.id + '/embarque'), 422);
  await esperaStatus('Reset apaga as partidas cadastradas', reset(), 200);
  const depoisReset = await req('GET', '/api/partidas');
  caso('Depois do reset voltam as 6 partidas da demo', depoisReset.json.length === 6, `${depoisReset.json.length} partidas`);

  // ---------- Carga ----------
  const t0 = Date.now();
  const carga = await Promise.all(Array.from({ length: 100 }, (_, i) => req('GET', i % 2 ? '/api/painel/resumo' : '/api/passageiros/1/bilhetes')));
  const ms = Date.now() - t0;
  caso(`100 requisicoes simultaneas sem erro (${ms} ms)`, carga.every((r) => r.status === 200), `falhas=${carga.filter((r) => r.status !== 200).length}`);

  await esperaStatus('Reset final', reset(), 200);
  const falhas = resultados.filter((r) => !r.ok);
  console.log(`\n=== Resultado: ${resultados.length - falhas.length}/${resultados.length} passaram ===`);
  falhas.forEach((f) => console.log(`  FALHOU: ${f.nome} -> ${f.detalhe}`));
  process.exit(falhas.length ? 1 : 0);
}

main().catch((e) => { console.error('Erro na bateria:', e); process.exit(2); });
