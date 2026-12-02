/*
 * Painel do terminal (operador). Le /api/painel/resumo a cada 3 s e permite:
 * trocar plataforma, abrir embarque, ajustar filas, cadastrar partida e reiniciar a demo.
 * Todo texto vindo da API entra via textContent (nada de innerHTML com dados), para evitar XSS.
 */
(function () {
  'use strict';

  const INTERVALO = 3000;
  const $ = (id) => document.getElementById(id);
  const linhas = new Map();   // partidaId -> elementos da linha
  const portoes = new Map();  // portaoId -> elementos do cartao
  let online = true;

  // ---------- utilidades ----------
  async function api(metodo, caminho, corpo) {
    const resposta = await fetch('/api' + caminho, {
      method: metodo,
      headers: corpo ? { 'Content-Type': 'application/json' } : {},
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    let dados = null;
    try { dados = await resposta.json(); } catch (e) { dados = null; }
    if (!resposta.ok) throw new Error((dados && dados.mensagem) || ('Erro ' + resposta.status));
    return dados;
  }

  function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  }

  const hora = (iso) => (iso ? iso.slice(11, 16) : '--:--');
  const inteiro = (n) => Number(n || 0).toLocaleString('pt-BR');
  function emQuanto(iso) {
    const min = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
    if (min <= 0) return 'partiu';
    if (min < 60) return 'em ' + min + ' min';
    return 'em ' + Math.floor(min / 60) + 'h' + String(min % 60).padStart(2, '0');
  }
  const STATUS = { PROGRAMADA: 'No horário', EMBARQUE_ABERTO: 'Embarque aberto', ENCERRADA: 'Encerrada' };

  let toastTimer = null;
  function toast(texto, erro) {
    const t = $('toast');
    t.textContent = texto;
    t.className = 'toast visivel' + (erro ? ' erro' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; }, 3800);
  }

  function registrar(texto) {
    const lista = $('atividade');
    const vazio = lista.querySelector('.vazio');
    if (vazio) vazio.remove();
    const item = el('li');
    item.appendChild(el('time', null, new Date().toLocaleTimeString('pt-BR')));
    item.appendChild(document.createTextNode(texto));
    lista.prepend(item);
    while (lista.children.length > 30) lista.lastChild.remove();
  }

  async function acao(botao, executar) {
    botao.disabled = true;
    try {
      const r = await executar();
      if (r && r.mensagem) { registrar(r.mensagem); toast(r.mensagem); }
      await atualizar();
      return r;
    } catch (e) {
      toast(e.message, true);
      return null;
    } finally {
      botao.disabled = false;
    }
  }

  // ---------- partidas ----------
  function criarLinha(id) {
    const tr = el('tr');
    const c = {};
    const tdHora = el('td'); c.hora = el('span', 'hora'); c.quando = el('span', 'sub'); tdHora.append(c.hora, c.quando);
    const tdDestino = el('td', 'col-destino'); c.destino = el('span', 'destino'); c.viacao = el('span', 'sub'); tdDestino.append(c.destino, c.viacao);
    const tdPlat = el('td'); const caixa = el('div', 'plataforma');
    c.plataforma = el('input'); c.plataforma.type = 'number'; c.plataforma.min = '1'; c.plataforma.max = '20';
    c.plataforma.setAttribute('aria-label', 'Nova plataforma');
    c.plataforma.addEventListener('input', () => { c.plataforma.dataset.editado = '1'; });
    c.plataforma.addEventListener('focus', () => c.plataforma.select()); // digitar substitui o numero atual
    c.trocar = el('button', 'botao suave', 'Trocar'); c.trocar.type = 'button';
    c.trocar.addEventListener('click', () => {
      const nova = Number(c.plataforma.value);
      acao(c.trocar, () => api('PUT', '/painel/partidas/' + id + '/plataforma', { plataforma: nova }))
        .then((r) => { if (r) delete c.plataforma.dataset.editado; });
    });
    c.plataforma.addEventListener('keydown', (e) => { if (e.key === 'Enter') c.trocar.click(); });
    caixa.append(c.plataforma, c.trocar); tdPlat.appendChild(caixa);
    const tdStatus = el('td'); c.status = el('span', 'status'); tdStatus.appendChild(c.status);
    const tdOcup = el('td'); c.ocupacao = el('span', 'numero'); c.barra = el('div', 'barra'); c.barraFill = el('span'); c.barra.appendChild(c.barraFill); tdOcup.append(c.ocupacao, c.barra);
    const tdCheck = el('td'); c.checkins = el('span', 'numero'); c.embarcados = el('span', 'sub'); tdCheck.append(c.checkins, c.embarcados);
    const tdAcoes = el('td'); c.abrir = el('button', 'botao sucesso', 'Abrir embarque'); c.abrir.type = 'button';
    c.abrir.addEventListener('click', () => acao(c.abrir, () => api('POST', '/painel/partidas/' + id + '/embarque')));
    tdAcoes.appendChild(c.abrir);
    tr.append(tdHora, tdDestino, tdPlat, tdStatus, tdOcup, tdCheck, tdAcoes);
    c.tr = tr;
    return c;
  }

  function renderPartidas(lista) {
    const corpo = $('partidas');
    const vistos = new Set();
    lista.forEach((item) => {
      const p = item.partida;
      vistos.add(p.id);
      let c = linhas.get(p.id);
      if (!c) { c = criarLinha(p.id); linhas.set(p.id, c); }
      corpo.appendChild(c.tr); // mantem a ordem por horario
      c.hora.textContent = hora(p.horario);
      c.quando.textContent = emQuanto(p.horario);
      c.destino.textContent = p.destino;
      c.destino.title = p.destino;
      c.viacao.textContent = p.viacao + ' · ônibus ' + p.prefixoOnibus;
      if (document.activeElement !== c.plataforma && !c.plataforma.dataset.editado) c.plataforma.value = p.plataforma;
      c.status.textContent = STATUS[p.status] || p.status;
      c.status.className = 'status ' + p.status;
      c.ocupacao.textContent = item.bilhetes + '/' + p.capacidade;
      c.barraFill.style.width = Math.min(100, (item.bilhetes / p.capacidade) * 100) + '%';
      c.checkins.textContent = item.checkins + ' (' + (item.bilhetes ? Math.round((item.checkins / item.bilhetes) * 100) : 0) + '%)';
      c.embarcados.textContent = item.embarcados + (item.embarcados === 1 ? ' embarcado' : ' embarcados') + ' por QR';
      c.abrir.hidden = p.status !== 'PROGRAMADA';
      c.trocar.disabled = p.status === 'ENCERRADA';
    });
    linhas.forEach((c, id) => { if (!vistos.has(id)) { c.tr.remove(); linhas.delete(id); } });
    // sugestoes de viacao no formulario
    const viacoes = [...new Set(lista.map((i) => i.partida.viacao))].sort();
    const dl = $('viacoes');
    if (dl.children.length !== viacoes.length) {
      dl.replaceChildren(...viacoes.map((v) => { const o = el('option'); o.value = v; return o; }));
    }
  }

  // ---------- portoes ----------
  function criarPortao(id) {
    const c = {};
    c.caixa = el('div', 'portao');
    const textos = el('div'); c.nome = el('div', 'nome'); c.info = el('div', 'info'); textos.append(c.nome, c.info);
    const acoes = el('div', 'acoes');
    c.menos = el('button', 'botao fantasma', '−5'); c.menos.type = 'button'; c.menos.setAttribute('aria-label', 'Diminuir fila em 5');
    c.mais = el('button', 'botao fantasma', '+5'); c.mais.type = 'button'; c.mais.setAttribute('aria-label', 'Aumentar fila em 5');
    const ajustar = (delta, botao) => acao(botao, async () => {
      const novo = Math.max(0, Math.min(500, (c.fila || 0) + delta));
      const r = await api('PUT', '/painel/portoes/' + id + '/fila', { fila: novo });
      registrar(r.nome + ': fila ajustada para ' + r.fila + ' pessoas.');
      return null;
    });
    c.menos.addEventListener('click', () => ajustar(-5, c.menos));
    c.mais.addEventListener('click', () => ajustar(5, c.mais));
    acoes.append(c.menos, c.mais);
    c.barra = el('div', 'barra'); c.barraFill = el('span'); c.barra.appendChild(c.barraFill);
    c.caixa.append(textos, acoes, c.barra);
    return c;
  }

  function renderPortoes(lista) {
    const area = $('portoes');
    lista.forEach((p) => {
      let c = portoes.get(p.id);
      if (!c) { c = criarPortao(p.id); portoes.set(p.id, c); area.appendChild(c.caixa); }
      c.fila = p.fila;
      c.nome.textContent = p.nome;
      c.info.textContent = p.fila + ' pessoas · ~' + p.esperaMin + ' min de espera';
      c.barraFill.style.width = Math.min(100, (p.fila / 40) * 100) + '%';
      c.caixa.className = 'portao' + (p.esperaMin >= 6 ? ' cheio' : p.esperaMin >= 3 ? ' medio' : '');
    });
  }

  // ---------- resumo ----------
  async function atualizar() {
    try {
      const r = await api('GET', '/painel/resumo');
      $('terminal').textContent = 'Painel do terminal · ' + r.terminal;
      const k = r.kpi;
      $('k-bilhetes').textContent = inteiro(k.bilhetesHoje);
      $('k-checkins').textContent = inteiro(k.checkins);
      $('k-checkins-pct').textContent = (k.bilhetesHoje ? Math.round((k.checkins / k.bilhetesHoje) * 100) : 0) + '% dos passageiros';
      $('k-embarcados').textContent = inteiro(k.embarcados);
      $('k-minutos').textContent = String(k.minutosEconomizados).replace('.', ',') + ' min';
      $('k-projecao').textContent = 'projeção do dia: ' + String(k.projecaoMinutosHoje).replace('.', ',') + ' min';
      $('k-obs').textContent = k.observacao;
      renderPartidas(r.partidas);
      renderPortoes(r.portoes);
      $('atualizado').textContent = 'atualizado às ' + new Date().toLocaleTimeString('pt-BR');
      definirOnline(true);
    } catch (e) {
      definirOnline(false);
    }
  }

  function definirOnline(estado) {
    if (estado === online) return;
    online = estado;
    const p = $('conexao');
    p.textContent = estado ? '● ao vivo' : '● sem conexão com a API';
    p.className = 'pilula ' + (estado ? 'ok' : 'erro');
  }

  // ---------- nova partida ----------
  function horarioSugerido() {
    const d = new Date(Date.now() + 90 * 60000);
    d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes() % 60).padStart(2, '0');
  }

  const form = $('form-partida');
  form.horario.value = horarioSugerido();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('erro-form').textContent = '';
    const dados = {
      destino: form.destino.value.trim(),
      viacao: form.viacao.value.trim(),
      horario: form.horario.value,
      plataforma: Number(form.plataforma.value),
      capacidade: Number(form.capacidade.value),
      preco: Number(String(form.preco.value).replace(',', '.')),
    };
    if (dados.destino.length < 2 || dados.viacao.length < 2 || !dados.horario) {
      $('erro-form').textContent = 'Preencha destino, viação e horário.';
      return;
    }
    const botao = form.querySelector('button[type=submit]');
    botao.disabled = true;
    try {
      const p = await api('POST', '/painel/partidas', dados);
      const msg = 'Partida cadastrada: ' + p.destino + ' às ' + hora(p.horario) + ', plataforma ' + p.plataforma + '.';
      registrar(msg);
      toast(msg);
      form.destino.value = '';
      form.horario.value = horarioSugerido();
      await atualizar();
    } catch (err) {
      $('erro-form').textContent = err.message;
    } finally {
      botao.disabled = false;
    }
  });

  // ---------- reiniciar demo (dois toques, sem janela de confirmacao) ----------
  const reset = $('btn-reset');
  let confirmarAte = 0;
  reset.addEventListener('click', async () => {
    if (Date.now() > confirmarAte) {
      confirmarAte = Date.now() + 4000;
      reset.textContent = 'Toque de novo para reiniciar';
      reset.classList.add('confirmar');
      setTimeout(() => { if (Date.now() > confirmarAte) { reset.textContent = 'Reiniciar demo'; reset.classList.remove('confirmar'); } }, 4100);
      return;
    }
    confirmarAte = 0;
    reset.textContent = 'Reiniciar demo';
    reset.classList.remove('confirmar');
    linhas.forEach((c) => delete c.plataforma.dataset.editado);
    await acao(reset, () => api('POST', '/demo/reset'));
  });

  // ---------- relogio + ciclo ----------
  function relogio() { $('relogio').textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }); }
  relogio();
  setInterval(relogio, 10000);
  atualizar();
  setInterval(atualizar, INTERVALO);
})();
