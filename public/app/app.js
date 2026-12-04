'use strict';
/* GambleNumbers — app (PWA). Arquivo NOVO em /app/. BTC, BCH, ETH, USDC e USDT.
 * Login: reaproveita identity.php (login_senha). Saque: /app/api.php + digital (WebAuthn). */

/* Marca pelo dominio (18/11/2026): s4f3bank.com/.us mostram S4F3BANK; gamblenumbers.com continua igual. */
const S4F3 = /(^|\.)s4f3bank\.(com|us)$/i.test(location.hostname);
const MARCA = S4F3 ? 'S4F3BANK' : 'GambleNumbers';
if (S4F3) {
  document.title = MARCA;
  const mt = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (mt) mt.content = MARCA;
}

const APP = document.getElementById('app');
const LS = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
let SID = LS.get('gn_app_sid');
let timer = null;

/* ---------- idiomas (app 3.6, 16/11/2026) ----------
 * Os mesmos 11 idiomas do site e a mesma tabela (Site_Textos, via /textos.php).
 * tt('chave', 'texto em português', {vars}): se a chave faltar no idioma, fica o português do código.
 * Escolha guardada em localStorage gn_idioma (a mesma chave do site) e, depois do login, no perfil
 * (identity.php salvar_idioma). Os textos do idioma atual ficam em gn_app_textos_<idioma> para abrir offline. */
const IDIOMAS = [
  { codigo: 'pt-BR', nome: 'Português' }, { codigo: 'en-US', nome: 'English' }, { codigo: 'es-ES', nome: 'Español' },
  { codigo: 'fr-FR', nome: 'Français' }, { codigo: 'de-DE', nome: 'Deutsch' }, { codigo: 'it-IT', nome: 'Italiano' },
  { codigo: 'nl-NL', nome: 'Nederlands' }, { codigo: 'ru-RU', nome: 'Русский' }, { codigo: 'tr-TR', nome: 'Türkçe' },
  { codigo: 'ja-JP', nome: '日本語' }, { codigo: 'zh-CN', nome: '中文' },
];
const IDIOMA_OK = IDIOMAS.map(i => i.codigo);
function idiomaInicial() {
  const s = LS.get('gn_idioma'); if (IDIOMA_OK.includes(s)) return s;
  const n = String(navigator.language || '').toLowerCase();
  const m = IDIOMAS.find(i => i.codigo.toLowerCase() === n) || IDIOMAS.find(i => i.codigo.slice(0, 2) === n.slice(0, 2));
  return m ? m.codigo : 'pt-BR';
}
let IDIOMA = idiomaInicial();
let ESCOLHEU_IDIOMA = false;          // tocou numa bandeira nesta tela de login
function textosGuardados(id) { try { return JSON.parse(LS.get('gn_app_textos_' + id) || '{}') || {}; } catch (e) { return {}; } }
let TXT = textosGuardados(IDIOMA);
document.documentElement.lang = IDIOMA;
function tt(chave, pt, vars) {
  let s = TXT[chave]; if (s == null || s === '') s = pt == null ? chave : pt;
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}
async function carregarTextos(id) {
  try {
    const r = await fetch('/textos.php?idioma=' + encodeURIComponent(id), { cache: 'no-store' });
    const j = await r.json();
    if (j && j.ok && j.textos && j.idioma === id) {
      if (id === IDIOMA) TXT = j.textos;
      IDIOMA_OK.forEach(o => { if (o !== id) LS.del('gn_app_textos_' + o); });
      LS.set('gn_app_textos_' + id, JSON.stringify(j.textos));
      return true;
    }
  } catch (e) {}
  return false;
}
function salvarIdiomaConta() {
  if (!SID) return;
  fetch('/identity.php', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'salvar_idioma', session_id: SID, idioma: IDIOMA }) }).catch(() => {});
}
async function trocarIdioma(id, redesenhar) {
  if (!IDIOMA_OK.includes(id)) return;
  IDIOMA = id; LS.set('gn_idioma', id); document.documentElement.lang = id;
  TXT = textosGuardados(id);
  if (redesenhar) redesenhar();
  if (await carregarTextos(id) && id === IDIOMA && redesenhar) redesenhar();
}
const DEC = () => (1.5).toLocaleString(IDIOMA).charAt(1);   // separador decimal do idioma
/* Bandeiras desenhadas em SVG (emoji de bandeira não aparece no Windows). */
function bandeira(codigo) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 30 20'); s.setAttribute('aria-hidden', 'true');
  const el = (tag, a) => { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); s.append(e); };
  const r = (x, y, w, hh, fill) => el('rect', { x, y, width: w, height: hh, fill });
  const estrela = (cx, cy, R, fill, giro) => { const p = []; for (let i = 0; i < 10; i++) { const a = (giro || -Math.PI / 2) + i * Math.PI / 5, rr = i % 2 ? R * 0.4 : R; p.push((cx + rr * Math.cos(a)).toFixed(2) + ',' + (cy + rr * Math.sin(a)).toFixed(2)); } el('polygon', { points: p.join(' '), fill }); };
  const tri = (a, b, c, vert) => vert ? (r(0, 0, 10, 20, a), r(10, 0, 10, 20, b), r(20, 0, 10, 20, c)) : (r(0, 0, 30, 6.67, a), r(0, 6.67, 30, 6.67, b), r(0, 13.33, 30, 6.67, c));
  switch (codigo) {
    case 'pt-BR': r(0, 0, 30, 20, '#009C3B'); el('polygon', { points: '15,2.2 27.6,10 15,17.8 2.4,10', fill: '#FFDF00' }); el('circle', { cx: 15, cy: 10, r: 4.6, fill: '#002776' }); break;
    case 'en-US': r(0, 0, 30, 20, '#FFFFFF'); for (let i = 0; i < 7; i++) r(0, i * 40 / 13, 30, 20 / 13, '#B22234'); r(0, 0, 12, 140 / 13, '#3C3B6E'); break;
    case 'es-ES': r(0, 0, 30, 20, '#AA151B'); r(0, 5, 30, 10, '#F1BF00'); break;
    case 'fr-FR': tri('#0055A4', '#FFFFFF', '#EF4135', true); break;
    case 'de-DE': tri('#000000', '#DD0000', '#FFCE00'); break;
    case 'it-IT': tri('#009246', '#FFFFFF', '#CE2B37', true); break;
    case 'nl-NL': tri('#AE1C28', '#FFFFFF', '#21468B'); break;
    case 'ru-RU': tri('#FFFFFF', '#0039A6', '#D52B1E'); break;
    case 'tr-TR': r(0, 0, 30, 20, '#E30A17'); el('circle', { cx: 11, cy: 10, r: 5, fill: '#FFFFFF' }); el('circle', { cx: 12.25, cy: 10, r: 4, fill: '#E30A17' }); estrela(17.4, 10, 2.3, '#FFFFFF', Math.PI); break;
    case 'ja-JP': r(0, 0, 30, 20, '#FFFFFF'); el('circle', { cx: 15, cy: 10, r: 6, fill: '#BC002D' }); break;
    case 'zh-CN': r(0, 0, 30, 20, '#DE2910'); estrela(5.5, 5.5, 3, '#FFDE00'); [[10, 2], [12, 4.2], [12, 7.2], [10, 9.2]].forEach(([x, y]) => estrela(x, y, 1, '#FFDE00')); break;
  }
  return s;
}

/* ---------- utilidades ---------- */
const brl = n => new Intl.NumberFormat(IDIOMA, { style: 'currency', currency: 'BRL' }).format(n);
const btc = s => (s / 1e8).toFixed(8).replace('.', DEC());
const mins = m => m == null ? '' : (m < 60 ? '~' + m + ' min' : '~' + String(Math.round(m / 6) / 10).replace('.', DEC()) + ' h');
const sat = n => (Math.round(n * 100) / 100).toString().replace('.', DEC());
/* "1.234,56" → 1234.56; "0,001" e "0.001" → 0.001 (com vírgula, o ponto é milhar) */
const numBR = s => { s = String(s == null ? '' : s).replace(/\s+/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return parseFloat(s); };

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
function fill(el, ...kids) { el.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); }
function svg(d, extra) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.append(p);
  return s;
}
const b64uToBuf = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const bufToB64u = b => { const u = new Uint8Array(b); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };

async function api(action, data) {
  const r = await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, session_id: SID, ...(data || {}) }) });
  let j; try { j = await r.json(); } catch (e) { throw new Error(tt('app_resposta_invalida', 'Resposta inválida do servidor.')); }
  if (!j.ok) {
    if (r.status === 404 && /sess/.test(j.error || '')) { sair(); }
    const e = new Error(j.erro_chave ? tt(j.erro_chave, j.error, j.erro_vars) : (j.error || tt('app_erro_inesperado', 'Erro inesperado.'))); e.codigo = j.codigo; e.dados = j; throw e;
  }
  return j;
}
function sair() { LS.del('gn_app_sid'); SID = null; location.hash = ''; render(); }
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

/* ---------- som da 1ª confirmação ----------
 * Os navegadores só tocam áudio depois de um toque do usuário: no primeiro toque o som é
 * carregado e "destravado" (play mudo + pause). Cada aviso toca uma vez só (chave no aparelho). */
const SOM = { audio: null };
function liberarSom() {
  if (SOM.audio) return;
  try {
    const a = new Audio('sounds/magic.mp3'); a.preload = 'auto'; a.muted = true; SOM.audio = a;
    a.play().then(() => { a.pause(); a.currentTime = 0; a.muted = false; }).catch(() => { a.muted = false; });
  } catch (e) {}
}
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, liberarSom, { capture: true }));
function aviso(texto) {
  const t = h('div', { role: 'status', style: 'position:fixed;left:16px;right:16px;bottom:84px;z-index:50;padding:14px 16px;border-radius:12px;background:var(--okbg);color:var(--ok);font-weight:600;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35)' }, texto);
  document.body.append(t); setTimeout(() => t.remove(), 6000);
}
function avisarConfirmacao(chave, texto) {
  const k = 'gn_app_conf1_' + chave;
  if (LS.get(k)) return;
  LS.set(k, '1');
  try { if (SOM.audio) { SOM.audio.currentTime = 0; SOM.audio.play().catch(() => {}); } } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate([120, 60, 120]); } catch (e) {}
  aviso(texto);
}

/* ---------- estrutura comum ---------- */
const ICONS = {
  inicio: 'M3 11l9-7 9 7v9a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  robos: 'M8 8h8a3 3 0 013 3v5a3 3 0 01-3 3H8a3 3 0 01-3-3v-5a3 3 0 013-3zM12 8V4M9 13h.01M15 13h.01M3 13v2M21 13v2',
  sacar: 'M12 19V5M5 12l7-7 7 7',
  trocar: 'M7 7h13l-4-4M17 17H4l4 4',
  pagar: 'M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M8 9h3v3H8zM13 13h3v3h-3zM13 9h3M8 15h3',
};
/* Versao do app: aparece pequena no topo. Se o servidor tiver uma mais nova (versao.json, sem cache), o selo avisa e atualiza ao tocar. */
const APP_VERSAO = '3.8';
let VERSAO_SERV = null;
function seloVersao() {
  const nova = VERSAO_SERV && VERSAO_SERV !== APP_VERSAO;
  return h('button', { type: 'button', class: 'versao' + (nova ? ' nova' : ''), 'aria-label': tt('app_versao_aria', 'Versão do app {v}', { v: APP_VERSAO }),
    onclick: () => { if (nova) atualizarApp(); } }, 'v' + APP_VERSAO + (nova ? ' · ' + tt('app_atualizar_para', 'atualizar para {v}', { v: VERSAO_SERV }) : ''));
}
async function atualizarApp() {
  try { if (window.caches) for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r) await r.update(); } catch (e) {}
  location.reload();
}
fetch('versao.json?t=' + Date.now(), { cache: 'no-store' }).then(r => r.json()).then(j => {
  VERSAO_SERV = String(j.versao || ''); document.querySelectorAll('.versao').forEach(e => e.replaceWith(seloVersao()));
}).catch(() => {});
function shell(ativo, ...conteudo) {
  stopTimer();
  APP.replaceChildren(
    h('main', { class: 'main' }, ...conteudo),
    h('nav', { class: 'nav', 'aria-label': tt('app_nav_aria', 'Navegação principal') },
      ...[['inicio', tt('app_nav_inicio', 'Início')], ['robos', tt('app_nav_robos', 'Robôs')], ['trocar', tt('app_nav_trocar', 'Trocar')], ['sacar', tt('app_nav_sacar', 'Sacar')], ['pagar', tt('app_nav_pagar', 'Pagar')]].map(([id, nome]) =>
        h('a', { href: '#' + id, class: ativo === id ? 'on' : '' }, svg(ICONS[id]), nome))));
}
function carregando(msg) { return h('div', { class: 'mut spin', style: 'padding:24px 0;text-align:center' }, msg || tt('app_carregando', 'Carregando…')); }

/* ---------- login ---------- */
function telaLogin(senhaDigitada) {
  stopTimer();
  const inp = h('input', { type: 'password', id: 'senha', autocomplete: 'current-password', 'aria-label': tt('app_senha', 'Senha') });
  if (senhaDigitada) inp.value = senhaDigitada;
  const erro = h('div', { class: 'err', role: 'alert' });
  const btn = h('button', { class: 'btn', type: 'button' }, tt('app_entrar', 'Entrar'));
  async function entrar() {
    const senha = inp.value;
    if (!senha) { erro.textContent = tt('app_login_digite', 'Digite a senha da sua conta.'); return; }
    btn.disabled = true; erro.textContent = '';
    try {
      const r = await fetch('/identity.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login_senha', senha }) });
      const j = await r.json();
      if (!j.matched) { erro.textContent = j.bloqueado && j.error ? (j.erro_chave ? tt(j.erro_chave, j.error) : j.error) : tt('app_senha_invalida', 'Senha inválida.'); btn.disabled = false; return; }
      SID = j.session_id; LS.set('gn_app_sid', SID); inp.value = '';
      // Idioma: a bandeira tocada agora vale e vai para o perfil; sem toque, vale o idioma salvo no perfil.
      const doPerfil = IDIOMA_OK.includes(j.idioma_preferido) ? j.idioma_preferido : null;
      if (ESCOLHEU_IDIOMA || !doPerfil) salvarIdiomaConta();
      else if (doPerfil !== IDIOMA) await trocarIdioma(doPerfil);
      ESCOLHEU_IDIOMA = false;
      location.hash = '#inicio'; render();
    } catch (e) { erro.textContent = tt('app_sem_conexao', 'Não foi possível conectar. Verifique a internet.'); btn.disabled = false; }
  }
  btn.addEventListener('click', entrar);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') entrar(); });
  const redesenhar = () => { if (!SID) { const s = document.getElementById('senha'); telaLogin(s ? s.value : ''); } };
  const bandeiras = h('div', { class: 'flags', role: 'group', 'aria-label': tt('lbl_idioma', 'Idioma') },
    ...IDIOMAS.map(i => h('button', { type: 'button', class: 'flag' + (i.codigo === IDIOMA ? ' on' : ''), lang: i.codigo, title: i.nome,
      'aria-label': i.nome, 'aria-pressed': i.codigo === IDIOMA ? 'true' : 'false',
      onclick: () => { ESCOLHEU_IDIOMA = true; if (i.codigo !== IDIOMA) trocarIdioma(i.codigo, redesenhar); } },
      bandeira(i.codigo), h('span', {}, i.nome))));
  APP.replaceChildren(h('div', { class: 'login' },
    bandeiras,
    h('div', { class: 'col', style: 'gap:16px' },
      h('div', { class: 'logo' }, svg('M4 17l5-6 4 4 7-9M15 6h5v5')),
      h('div', {}, h('h1', { style: 'font-size:28px' }, MARCA),
        h('p', { class: 'mut', style: 'margin:6px 0 0;line-height:22px;font-size:15px' }, tt('app_login_sub', 'Entre com a senha da sua conta para ver saldo, robôs e enviar bitcoins.')))),
    h('div', { class: 'col', style: 'gap:16px' },
      h('label', { for: 'senha', style: 'font-size:14px;font-weight:500;color:var(--tx2)' }, tt('app_senha', 'Senha')), inp, erro, btn),
    h('div', { class: 'mut sm', style: 'text-align:center' }, tt('app_login_rodape', 'A senha não fica guardada no aparelho. Primeiro acesso? Crie a conta pelo site.'))));
}

/* ---------- início ---------- */
/* 04/12/2026 (app 3.8 / s4f3 2.1): a tela inicial mostra qualquer moeda do perfil. O usuario toca no
 * mnemonico (BTC, BCH, ETH, USDC, USDT), como no Sacar; saldo, grafico e lotes seguem a moeda escolhida.
 * Embaixo do saldo fica o total de todas as moedas em reais. */
const INICIO_MOEDAS = ['BTC', 'BCH', 'ETH', 'USDC', 'USDT'];
const NOMES_MOEDA = { BTC: 'Bitcoin', BCH: 'Bitcoin Cash', ETH: 'Ethereum', USDC: 'USD Coin', USDT: 'Tether' };
function moedaInicioLembrada() { const m = LS.get('gn_inicio_moeda'); return INICIO_MOEDAS.includes(m) ? m : 'BTC'; }
const brlPreco = (n, m) => (m === 'USDC' || m === 'USDT')
  ? new Intl.NumberFormat(IDIOMA, { style: 'currency', currency: 'BRL', minimumFractionDigits: 4, maximumFractionDigits: 4 }).format(n) : brl(n);
function saldosInicio(r) {
  const q = {
    BTC: { qtd: (r.saldo_sats || 0) / 1e8, sats: r.saldo_sats || 0, pend: r.pendente_sats || 0, preco: r.preco_brl || 0 },
    BCH: { qtd: (r.bch_sats || 0) / 1e8, sats: r.bch_sats || 0, pend: r.bch_pendente_sats || 0, preco: r.preco_bch_brl || 0 },
    ETH: { qtd: r.eth || 0, preco: r.preco_eth_brl || 0 },
    USDC: { qtd: r.usdc || 0, preco: r.preco_usdc_brl || 0 },
    USDT: { qtd: r.usdt || 0, preco: r.preco_usdt_brl || 0 },
  };
  for (const m in q) q[m].brl = q[m].qtd * q[m].preco;
  return q;
}
async function telaInicio() {
  const conteudo = h('div', { class: 'col', style: 'gap:14px' }, carregando());
  shell('inicio', h('div', { class: 'row' }, h('div', {}, h('div', { class: 'mut sm' }, tt('app_sua_conta', 'Sua conta')), h('div', { style: 'font-size:20px;font-weight:600' }, tt('app_ola', 'Olá'))),
    seloVersao(),
    h('button', { class: 'btn ghost sm', type: 'button', onclick: sair }, tt('app_sair', 'Sair'))), conteudo);
  let range = '24h';
  let moeda = moedaInicioLembrada();
  try {
    const r = await api('resumo');
    const S = saldosInicio(r);
    const total = INICIO_MOEDAS.reduce((a, m) => a + (S[m].brl || 0), 0);
    const seletor = h('div', { class: 'seg', role: 'tablist', 'aria-label': tt('app_i_moeda_aria', 'Moeda exibida'), style: 'width:100%' });
    const cardSaldo = h('div', { class: 'card', style: 'padding:20px;gap:6px' });
    const graf = h('div', {}); const chips = h('div', { class: 'chips' });
    const tituloCot = h('div', { class: 'mut sm' });
    const precoEl = h('div', { class: 'mono', style: 'font-size:22px;font-weight:500' }, '—');
    const varEl = h('div', { style: 'font-size:14px;font-weight:600' });
    const lotesTit = h('div', { class: 'mut xs' }), lotesEl = h('div', { style: 'font-size:22px;font-weight:600' });
    function mostrar() {
      seletor.replaceChildren(...INICIO_MOEDAS.map(m => h('button', { type: 'button', role: 'tab', 'aria-selected': m === moeda ? 'true' : 'false', class: m === moeda ? 'on' : '', style: 'flex:1', title: NOMES_MOEDA[m],
        onclick: () => { if (m !== moeda) { moeda = m; LS.set('gn_inicio_moeda', m); mostrar(); desenhar(); } } }, m)));
      const x = S[moeda], sats = moeda === 'BTC' || moeda === 'BCH';
      const qtd = sats ? btc(x.sats) : moeda === 'ETH' ? Number(x.qtd).toLocaleString(IDIOMA, { maximumFractionDigits: 6 }) : usd(x.qtd);
      fill(cardSaldo,
        h('div', { class: 'mut sm' }, tt('app_saldo_em', 'Saldo em {nome}', { nome: NOMES_MOEDA[moeda] })),
        h('div', { class: 'big' }, qtd + ' ', h('span', { style: 'font-size:16px;color:var(--acc)' }, moeda)),
        h('div', { style: 'font-size:15px;color:var(--tx2)' }, '≈ ' + brl(x.brl)),
        x.pend > 0 ? h('div', { class: 'mut sm' }, tt('app_pendente', 'Pendente: {v} {moeda} (aguardando confirmação)', { v: btc(x.pend), moeda })) : null,
        h('div', { class: 'row', style: 'margin-top:8px;padding-top:10px;border-top:1px solid var(--line)' },
          h('span', { class: 'mut sm' }, tt('app_saldo_total', 'Total de todas as moedas')), h('span', { class: 'mono' }, '≈ ' + brl(total))),
        h('div', { class: 'row', style: 'margin-top:10px' },
          moeda === 'USDC' || moeda === 'USDT'
            ? h('a', { class: 'btn', style: 'flex:1', href: '#trocar' }, tt('app_nav_trocar', 'Trocar'))
            : h('a', { class: 'btn', style: 'flex:1', href: '#sacar/' + moeda.toLowerCase() }, tt('app_nav_sacar', 'Sacar')),
          h('button', { class: 'btn ghost', style: 'flex:1', type: 'button', onclick: telaInicio }, tt('app_atualizar_saldo', 'Atualizar saldo'))));
      tituloCot.textContent = tt('app_cotacao_media_m', '{m} · cotação média', { m: moeda });
      precoEl.textContent = x.preco > 0 ? brlPreco(x.preco, moeda) : '—';
      lotesTit.textContent = sats ? tt('app_lotes_abertos', 'Lotes abertos') : tt('app_lotes_btc_bch', 'Lotes abertos · BTC + BCH');
      lotesEl.textContent = String(moeda === 'BTC' ? (r.lotes_abertos || 0) : moeda === 'BCH' ? (r.lotes_bch || 0) : (r.lotes_abertos || 0) + (r.lotes_bch || 0));
    }
    async function desenhar() {
      const mo = moeda;
      chips.replaceChildren(...['1h', '24h', '7d', '30d'].map(k => h('button', { class: 'chip' + (k === range ? ' on' : ''), type: 'button', onclick: () => { range = k; desenhar(); } }, k.replace('h', ' h').replace('d', ' d'))));
      graf.replaceChildren(carregando(tt('app_carregando_grafico', 'Carregando gráfico…'))); varEl.textContent = '';
      try {
        const c = await api('cotacoes', { range, moeda: mo });
        if (mo !== moeda) return;                    // trocou de moeda enquanto carregava
        if (!(S[mo].preco > 0) && c.ultimo > 0) precoEl.textContent = brlPreco(c.ultimo, mo);
        const pts = c.pontos;
        if (pts.length < 2) { graf.replaceChildren(h('div', { class: 'mut sm' }, tt('app_sem_dados', 'Sem dados suficientes neste período.'))); return; }
        const W = 342, H = 150, ys = pts.map(p => p[1]), mn = Math.min(...ys), mx = Math.max(...ys), sp = (mx - mn) || 1;
        const t0 = pts[0][0], t1 = pts[pts.length - 1][0] || t0 + 1;
        const xy = pts.map(p => [((p[0] - t0) / (t1 - t0 || 1)) * W, H - 8 - ((p[1] - mn) / sp) * (H - 24)]);
        const d = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
        const NS = 'http://www.w3.org/2000/svg';
        const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('width', '100%'); s.setAttribute('role', 'img');
        s.setAttribute('aria-label', tt('app_grafico_aria_m', 'Gráfico da cotação de {m} no período', { m: NOMES_MOEDA[mo] }));
        const area = document.createElementNS(NS, 'path'); area.setAttribute('d', d + ` L${W},${H} L0,${H} Z`); area.setAttribute('fill', '#F5A524'); area.setAttribute('fill-opacity', '0.15');
        const ln = document.createElementNS(NS, 'path'); ln.setAttribute('d', d); ln.setAttribute('fill', 'none'); ln.setAttribute('stroke', '#F5A524'); ln.setAttribute('stroke-width', '2.2'); ln.setAttribute('stroke-linejoin', 'round');
        s.append(area, ln); graf.replaceChildren(s);
        if (c.variacao_pct != null) { varEl.textContent = (c.variacao_pct >= 0 ? '▲ ' : '▼ ') + tt('app_variacao_em', '{pct}% em {periodo}', { pct: Math.abs(c.variacao_pct).toFixed(2).replace('.', DEC()), periodo: range.replace('h', ' h').replace('d', ' d') }); varEl.style.color = c.variacao_pct >= 0 ? 'var(--ok)' : 'var(--bad)'; }
      } catch (e) { if (mo === moeda) graf.replaceChildren(h('div', { class: 'err' }, e.message)); }
    }
    mostrar();
    conteudo.replaceChildren(
      seletor,
      cardSaldo,
      h('div', { class: 'card' },
        h('div', { class: 'row', style: 'align-items:flex-end' }, h('div', {}, tituloCot, precoEl), varEl), graf, chips),
      h('div', { class: 'row' },
        h('div', { class: 'card', style: 'flex:1;padding:14px;gap:2px' }, h('div', { class: 'mut xs' }, tt('app_robos_ativos', 'Robôs ativos')), h('div', { style: 'font-size:22px;font-weight:600' }, r.robos_ativos, h('span', { class: 'mut', style: 'font-size:14px;font-weight:400' }, ' ' + tt('app_de_total', 'de {n}', { n: r.robos_total })))),
        h('div', { class: 'card', style: 'flex:1;padding:14px;gap:2px' }, lotesTit, lotesEl)));
    desenhar();
    // Depósito aguardando confirmação (BTC ou BCH): consulta a cada 15 s (também em segundo plano) e avisa quando confirmar.
    if (r.pendente_sats > 0 || r.bch_pendente_sats > 0) {
      timer = setInterval(async () => {
        try {
          const n = await api('resumo');
          if (n.pendente_sats < r.pendente_sats && n.saldo_sats > r.saldo_sats) { avisarConfirmacao('dep_' + n.saldo_sats, tt('app_deposito_confirmado', 'Depósito confirmado na rede')); telaInicio(); }
          else if (n.bch_pendente_sats < r.bch_pendente_sats && n.bch_sats > r.bch_sats) { avisarConfirmacao('depbch_' + n.bch_sats, tt('app_deposito_confirmado', 'Depósito confirmado na rede')); telaInicio(); }
          else if (n.pendente_sats !== r.pendente_sats || n.saldo_sats !== r.saldo_sats || n.bch_pendente_sats !== r.bch_pendente_sats || n.bch_sats !== r.bch_sats) telaInicio();
        } catch (e) {}
      }, 15000);
    }
  } catch (e) { conteudo.replaceChildren(h('div', { class: 'err' }, e.message)); }
}

/* ---------- robôs ---------- */
async function telaRobos() {
  const lista = h('div', { class: 'col', style: 'gap:14px' }, carregando());
  async function pausarTodos() {
    if (!confirm(tt('app_pausar_todos_q', 'Pausar todos os robôs?'))) return;
    try {
      const r = await fetch('/robos_pause_all.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ session_id: SID }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) alert(tt('app_pausar_falha', 'Não foi possível pausar os robôs. Tente de novo.'));
    } catch (e) { alert(tt('app_pausar_sem_conexao', 'Sem conexão. Os robôs não foram pausados.')); }
    telaRobos();
  }
  shell('robos', h('div', { class: 'row' }, h('h1', {}, tt('app_nav_robos', 'Robôs')), h('button', { class: 'btn ghost sm', type: 'button', onclick: pausarTodos }, tt('app_pausar_todos', 'Pausar todos'))), lista);
  try {
    const r = await api('robos');
    if (!r.robos.length) { lista.replaceChildren(h('div', { class: 'mut' }, tt('app_nenhum_robo', 'Nenhum robô configurado. Crie robôs pelo site.'))); return; }
    lista.replaceChildren(...r.robos.map(b => {
      const t = pct => pct.toFixed(2).replace('.', DEC()) + '%';
      return h('div', { class: 'card' },
        h('div', { class: 'row' }, h('div', { style: 'font-size:17px;font-weight:600' }, b.apelido), h('span', { class: 'pill ' + (b.ativo ? 'ok' : 'off') }, b.ativo ? tt('app_ativo', 'ATIVO') : tt('app_pausado', 'PAUSADO'))),
        h('div', { class: 'row', style: 'align-items:flex-start' },
          ...[[tt('op_compra', 'Compra'), t(b.compra_pct)], [tt('op_venda', 'Venda'), t(b.venda_pct)], [tt('app_lotes', 'Lotes'), String(b.lotes)]].map(([k, v]) =>
            h('div', { style: 'flex:1' }, h('div', { class: 'mut xs' }, k), h('div', { style: 'font-size:15px;font-weight:500;margin-top:2px' }, v)))),
        b.decisao ? h('div', { class: 'sm', style: 'padding:10px 12px;border-radius:10px;background:var(--bg2);color:#A9B4CF;line-height:19px' }, tt('app_ultima_decisao', 'Última decisão: {d}', { d: b.decisao })) : null,
        h('button', { class: 'btn ghost', type: 'button', onclick: async ev => {
          ev.target.disabled = true;
          try { await api('robo_alternar', { robo_id: b.id, ativo: !b.ativo }); } catch (e) { alert(e.message); }
          telaRobos();
        } }, b.ativo ? tt('app_pausar', 'Pausar') : tt('app_ativar', 'Ativar')));
    }));
  } catch (e) { lista.replaceChildren(h('div', { class: 'err' }, e.message)); }
}

/* ---------- sacar ---------- */
/* 16/11/2026: saque em BTC, BCH ou ETH. Lembra a ultima moeda escolhida (so conveniencia deste aparelho). */
const SAQUE_MOEDAS = ['BTC', 'BCH', 'ETH'];
// Taxa muito pequena (comum no BCH) nao aparece como "R$ 0,00": mostra em satoshis
const taxaBrl = (vBrl, sats, m) => vBrl >= 0.01 ? brl(vBrl) : tt('app_s_menos_centavo', '{v} sats (menos de R$ 0,01)', { v: sat(sats) });
function moedaSaqueLembrada() { try { const m = localStorage.getItem('gn_sacar_moeda'); return SAQUE_MOEDAS.includes(m) ? m : 'BTC'; } catch (e) { return 'BTC'; } }
function seletorSaque(atual) {
  try { localStorage.setItem('gn_sacar_moeda', atual); } catch (e) {}
  const nomes = { BTC: 'Bitcoin', BCH: 'Bitcoin Cash', ETH: 'Ethereum' };
  return h('div', { class: 'seg', role: 'tablist', 'aria-label': tt('app_s_moeda_aria', 'Moeda do saque'), style: 'width:100%' },
    ...SAQUE_MOEDAS.map(m => h('button', { type: 'button', role: 'tab', 'aria-selected': m === atual ? 'true' : 'false', class: m === atual ? 'on' : '', style: 'flex:1', title: nomes[m],
      onclick: () => { if (m !== atual) location.hash = '#sacar/' + m.toLowerCase(); } }, m)));
}
function telaSacar(moeda) {
  const M = moeda === 'BCH' ? 'BCH' : 'BTC', BCH = M === 'BCH';
  const S = { tipo: 'brl', valor: '', nivel: 'min', taxa: 1, cot: null, passkeys: 0, ocupado: false, seq: 0 };
  const inp = h('input', { id: 'valor', type: 'text', inputmode: 'decimal', placeholder: '0' + DEC() + '00', autocomplete: 'off', 'aria-label': tt('app_s_valor', 'Valor do saque') });
  const cur = h('span', { class: 'cur' }, 'R$');
  const eq = h('div', { class: 'mut sm' }, ' ');
  const disp = h('span', { class: 'mut sm' }, '');
  const segBrl = h('button', { type: 'button', class: 'on' }, 'R$'), segBtc = h('button', { type: 'button' }, M);
  const feesBox = h('div', { class: 'col' }), tipBox = h('div'), totalEl = h('span', { class: 'mono', style: 'font-size:17px;font-weight:600;color:var(--acc)' }, '—');
  const destEl = h('div', { class: 'mono', style: 'font-size:14px' }, '—');
  const erro = h('div', { class: 'err', role: 'alert' });
  const btn = h('button', { class: 'btn', type: 'button', disabled: true }, tt('app_confirmar_digital', 'Confirmar com a digital'));
  const recentes = h('div', { class: 'col' });
  const slider = h('input', { type: 'range', min: 0.1, max: 50, step: 0.1, value: 1, 'aria-label': tt('app_s_taxa_custom_aria', 'Taxa personalizada em sat/vB') });
  const sliderVal = h('span', { class: 'mono' }, '');
  const sliderMin = h('span', {}, ''), sliderMax = h('span', {}, '');
  const sliderTempo = h('div', { class: 'mut xs', style: 'padding-top:2px' }, '');

  function tipoSet(t) { S.tipo = t; segBrl.className = t === 'brl' ? 'on' : ''; segBtc.className = t === 'btc' ? 'on' : ''; cur.textContent = t === 'brl' ? 'R$' : M; cotar(); }
  segBrl.addEventListener('click', () => tipoSet('brl')); segBtc.addEventListener('click', () => tipoSet('btc'));
  const maxBtn = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { S.tipo = 'max'; inp.value = ''; inp.placeholder = tt('app_s_tudo_ph', 'Tudo (saldo menos a taxa)'); cotar(); } }, tt('app_tudo', 'Tudo'));
  let deb = null;
  inp.addEventListener('input', () => { if (S.tipo === 'max') S.tipo = segBtc.className === 'on' ? 'btc' : 'brl'; S.valor = inp.value; clearTimeout(deb); deb = setTimeout(cotar, 450); });

  function pedido() { const p = { moeda: M, tipo: S.tipo, valor: S.valor, nivel: S.nivel }; if (S.nivel === 'custom') p.taxa = S.taxa; return p; }
  // Tempo medido nas últimas 24 h (média · 90%); sem dados suficientes, usa a previsão pelos blocos do mempool.
  function tempoTxt(n) { return n.medido ? mins(n.medido.media_min) : mins(n.eta_min); }
  function lento(n) { return n.medido ? n.medido.p90_min > 60 : n.blocos > 2; }
  function nivelNome(id) { return { min: tt('app_s_economica', 'Econômica'), normal: tt('sac_vel_normal', 'Normal'), rapida: tt('sac_vel_rapida', 'Rápida'), custom: tt('sac_vel_personalizada', 'Personalizada') }[id]; }

  function desenharTaxas() {
    const c = S.cot; if (!c) return;
    if (BCH) {   // BCH: um nivel so de taxa (a rede quase nunca congestiona)
      const n = c.niveis[0];
      feesBox.replaceChildren(h('div', { class: 'card', style: 'padding:10px 14px;gap:2px;border-radius:12px' },
        h('div', { class: 'row' }, h('span', { style: 'font-size:14px;font-weight:500;color:var(--tx2)' }, tt('app_s_taxa_rede', 'Taxa de rede')), h('span', { class: 'mono' }, taxaBrl(n.fee_brl, n.fee_sats, M))),
        h('div', { class: 'mut xs' }, tt('app_s_bch_taxa', '{v} sat/byte · confirma em cerca de 10 min. A rede Bitcoin Cash quase nunca congestiona, então não há escolha de velocidade.', { v: sat(n.taxa_satvb) }))));
      fill(tipBox, null); return;
    }
    feesBox.replaceChildren(
      h('div', { class: 'row' }, h('span', { style: 'font-size:14px;font-weight:500;color:var(--tx2)' }, tt('app_s_velocidade', 'Velocidade do envio')),
        h('span', { class: 'mut xs' }, tt('app_s_faixa', 'taxa mín. {min} · máx. {max} sat/vB', { min: sat(c.faixa.min), max: c.faixa.max }))),
      h('div', { class: 'fees' }, ...c.niveis.filter(n => n.id !== 'custom').map(n => h('button', { type: 'button', class: 'fee' + (S.nivel === n.id ? ' on' : ''),
        onclick: () => { S.nivel = n.id; S.taxa = n.taxa_satvb; slider.value = n.taxa_satvb; desenharTaxas(); resumoTotal(); } },
        h('span', { class: 't' }, nivelNome(n.id)), h('span', { class: 'v' }, brl(n.fee_brl)), h('span', { class: 's' }, sat(n.taxa_satvb) + ' sat/vB'),
        h('span', { class: 'e' + (lento(n) ? ' slow' : '') }, tempoTxt(n)),
        n.medido ? h('span', { class: 'p' }, tt('app_s_p90', '90% até {t}', { t: mins(n.medido.p90_min) })) : null))),
      h('div', { class: 'card', style: 'padding:8px 12px 6px;gap:2px;border-radius:12px' },
        h('div', { class: 'row mut xs' }, h('span', {}, tt('sac_vel_personalizada', 'Personalizada')), sliderVal),
        slider, h('div', { class: 'row mut', style: 'font-size:11px' }, sliderMin, sliderMax), sliderTempo));
    const cu = S.nivel === 'custom' ? c.niveis.find(n => n.id === 'custom') : null;
    sliderTempo.className = 'mut xs' + (cu && lento(cu) ? ' slow' : '');
    sliderTempo.textContent = !cu ? tt('app_s_mova', 'Mova para escolher a taxa e ver o tempo de espera.')
      : cu.medido ? tt('app_s_tempo_medido', 'Tempo medido nas últimas 24 h: {media} em média · 90% em até {p90}', { media: mins(cu.medido.media_min), p90: mins(cu.medido.p90_min) })
      : tt('app_s_previsao', 'Previsão: {t} (poucos dados medidos para esta taxa)', { t: mins(cu.eta_min) });
    sliderMin.textContent = sat(c.faixa.min) + ' sat/vB'; sliderMax.textContent = c.faixa.max + ' sat/vB';
    slider.min = Math.ceil(c.faixa.min * 10) / 10; slider.max = c.faixa.max;
    sliderVal.textContent = (S.nivel === 'custom' ? sat(S.taxa) : '—') + ' sat/vB';
    fill(tipBox, c.dica && c.dica.economia_pct ? h('div', { class: 'tip' }, tt('app_s_dica_segwit', 'Dica: a carteira de saque usa endereço de formato antigo. Um endereço SegWit nativo (bc1q) reduziria a taxa em cerca de {pct}%.', { pct: c.dica.economia_pct })) : null);
  }
  slider.addEventListener('input', () => { S.nivel = 'custom'; S.taxa = Number(slider.value); sliderVal.textContent = sat(S.taxa) + ' sat/vB'; clearTimeout(deb); deb = setTimeout(cotar, 350); });

  function atual() { const c = S.cot; return c ? (c.niveis.find(n => n.id === S.nivel) || c.niveis[0]) : null; }
  function resumoTotal() {
    const n = atual(), c = S.cot;
    if (!n) { totalEl.textContent = '—'; btn.disabled = true; return; }
    totalEl.textContent = brl(n.debitado_brl);
    eq.textContent = '≈ ' + (S.tipo === 'btc' ? brl(n.recebido_sats / 1e8 * c.preco_brl) : btc(n.recebido_sats) + ' ' + M) + ' ' + tt('app_s_chegam', 'chegam ao destino · taxa {v}', { v: brl(n.fee_brl) });
    btn.disabled = S.ocupado;
  }
  async function cotar() {
    erro.textContent = '';
    if (S.tipo !== 'max' && !(numBR(S.valor) > 0)) { eq.textContent = ' '; btn.disabled = true; if (!S.cot) await cotarBase(); return; }
    await cotarBase();
  }
  async function cotarBase() {
    const mySeq = ++S.seq;
    try {
      const p = pedido(); if (S.tipo !== 'max' && !(numBR(S.valor) > 0)) { p.tipo = 'brl'; p.valor = '10'; }
      const c = await api('saque_cotar', p);
      if (mySeq !== S.seq) return;
      S.cot = c; destEl.textContent = c.destino; disp.textContent = tt('app_disponivel', 'Disponível: {v}', { v: brl(c.saldo_sats / 1e8 * c.preco_brl) });
      desenharTaxas();
      if (S.tipo === 'max' || numBR(S.valor) > 0) resumoTotal();
    } catch (e) {
      if (mySeq !== S.seq) return;
      btn.disabled = true;
      erro.textContent = e.codigo === 'sem_destino' ? (BCH ? tt('app_s_sem_destino_bch', 'Configure no site o endereço Bitcoin Cash de saída (⚙ Configuração) para poder sacar BCH.') : tt('app_s_sem_destino_btc', 'Configure no site o endereço Bitcoin de destino (conta → saída) para poder sacar.')) : e.message;
    }
  }

  async function confirmar() {
    erro.textContent = ''; S.ocupado = true; btn.disabled = true;
    try {
      const r = await api('resumo'); S.passkeys = r.passkeys;
      if (!S.passkeys) { const ok = await cadastrarDigital(); if (!ok) { S.ocupado = false; btn.disabled = false; return; } }
      const d = await api('saque_desafio', pedido());
      abrirConfirmacao(d);
    } catch (e) { erro.textContent = e.message; }
    S.ocupado = false; resumoTotal();
  }
  btn.addEventListener('click', confirmar);

  function abrirConfirmacao(d) {
    const rs = d.resumo;
    const msg = h('div', { class: 'err' });
    const usar = h('button', { class: 'btn', type: 'button' }, tt('app_usar_digital', 'Usar a digital'));
    const fechar = () => modal.remove();
    usar.addEventListener('click', async () => {
      usar.disabled = true; msg.textContent = '';
      try {
        const cred = await navigator.credentials.get({ publicKey: { challenge: b64uToBuf(d.challenge), rpId: d.rpId, timeout: 60000, userVerification: 'required',
          allowCredentials: d.allowCredentials.map(c => ({ type: 'public-key', id: b64uToBuf(c.id) })) } });
        const a = cred.response;
        const r = await api('saque_confirmar', { challenge: d.challenge, assertion: { id: cred.id, clientDataJSON: bufToB64u(a.clientDataJSON), authenticatorData: bufToB64u(a.authenticatorData), signature: bufToB64u(a.signature) } });
        fechar(); location.hash = '#saque/' + r.txid;
      } catch (e) { msg.textContent = e.name === 'NotAllowedError' ? tt('app_conf_cancelada', 'Confirmação cancelada ou expirada.') : e.message; usar.disabled = false; }
    });
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('app_s_confirmar_saque', 'Confirmar saque') },
      h('div', { class: 'sheet' },
        h('h1', {}, tt('app_s_confirmar_saque', 'Confirmar saque')),
        h('div', { class: 'sum' }, h('span', { class: 'mut' }, tt('app_destino', 'Destino')), h('b', {}, rs.destino)),
        h('div', { class: 'sum' }, h('span', { class: 'mut' }, tt('app_s_chega', 'Chega ao destino')), h('b', {}, btc(rs.recebido_sats) + ' ' + M)),
        h('div', { class: 'sum' }, h('span', { class: 'mut' }, tt('app_s_taxa_rede_x', 'Taxa de rede ({v})', { v: sat(rs.taxa_satvb) + (BCH ? ' sat/B' : ' sat/vB') })), h('b', {}, taxaBrl(rs.fee_brl, rs.fee_sats, M))),
        h('div', { class: 'sum', style: 'font-size:16px;font-weight:600' }, h('span', {}, tt('app_s_total_debitado', 'Total debitado')), h('b', { style: 'color:var(--acc)' }, brl(rs.debitado_brl))),
        h('div', { class: 'mut xs' }, tt('app_s_irreversivel', 'O envio na rede {rede} não pode ser desfeito.', { rede: BCH ? 'Bitcoin Cash' : 'Bitcoin' })), msg, usar,
        h('button', { class: 'btn ghost', type: 'button', onclick: fechar }, tt('cancelar_btn', 'Cancelar'))));
    document.body.append(modal);
  }

  shell('sacar',
    h('h1', {}, tt('app_nav_sacar', 'Sacar')), seletorSaque(M),
    h('div', { class: 'col', style: 'gap:6px' },
      h('div', { class: 'row' }, h('label', { for: 'valor', style: 'font-size:14px;font-weight:500;color:var(--tx2);white-space:nowrap' }, tt('app_s_valor', 'Valor do saque')), disp),
      h('div', { class: 'amount' }, cur, inp, h('div', { class: 'seg' }, segBrl, segBtc)),
      h('div', { class: 'row' }, eq, maxBtn)),
    h('div', { class: 'card', style: 'padding:10px 14px;gap:2px;border-radius:12px' }, h('div', { class: 'mut xs' }, tt('app_s_destino_conta', 'Destino (configurado na sua conta)')), destEl),
    feesBox, tipBox,
    h('div', { class: 'row', style: 'padding:0 2px' }, h('span', { class: 'mut', style: 'font-size:14px' }, tt('app_s_total_valor_taxa', 'Total debitado (valor + taxa)')), totalEl),
    erro, btn,
    h('div', { class: 'mut xs', style: 'text-align:center' }, tt('app_s_irreversivel', 'O envio na rede {rede} não pode ser desfeito.', { rede: BCH ? 'Bitcoin Cash' : 'Bitcoin' })),
    h('h2', { style: 'font-size:16px;margin:10px 0 0' }, tt('app_s_recentes', 'Saques recentes')), recentes);
  cotarBase();
  api('saques_lista', { moeda: M }).then(r => {
    recentes.replaceChildren(...(r.saques.length ? r.saques.map(s => h('a', { href: '#saque/' + s.txid, class: 'card', style: 'text-decoration:none;color:inherit;padding:12px;gap:2px' },
      h('div', { class: 'row' }, h('span', { class: 'mono' }, btc(s.valor_sats) + ' ' + M), h('span', { class: 'pill ' + (s.confirmacoes > 0 ? 'ok' : 'off') }, s.confirmacoes > 0 ? tt('app_s_conf_n', '{n} conf.', { n: s.confirmacoes }) : tt('app_pendente_min', 'pendente'))),
      h('div', { class: 'mut xs' }, s.destino + ' · ' + new Date(s.criado_em.replace(' ', 'T') + 'Z').toLocaleString(IDIOMA)))) : [h('div', { class: 'mut sm' }, tt('app_s_nenhum', 'Nenhum saque ainda.'))]));
  }).catch(() => {});
}

/* ---------- cadastro da digital (passkey) ---------- */
function nomeAparelho() {
  const ua = navigator.userAgent || '';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  return (navigator.userAgentData && navigator.userAgentData.platform) || tt('app_d_meu_celular', 'Meu celular');
}
function cadastrarDigital() {
  return new Promise(resolve => {
    if (!window.PublicKeyCredential) { alert(tt('app_d_sem_suporte', 'Este navegador não suporta digital/biometria para confirmar saques.')); resolve(false); return; }
    const senha = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': tt('app_d_senha_conta', 'Senha da conta') });
    /* com a verificação em 2 etapas ativa, o servidor pede também o código do app autenticador */
    const codigo = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '11', placeholder: tt('app_d_codigo_2fa', 'Código do app autenticador'), 'aria-label': tt('app_d_codigo_2fa', 'Código do app autenticador'), style: 'display:none' });
    const msg = h('div', { class: 'err', role: 'alert' });
    const ok = h('button', { class: 'btn', type: 'button' }, tt('senha_gerada_continuar', 'Continuar'));
    const fechar = v => { modal.remove(); resolve(v); };
    let pk = null, chStr = '';
    const recomecar = () => { pk = null; senha.disabled = false; codigo.disabled = false; ok.textContent = tt('senha_gerada_continuar', 'Continuar'); };
    ok.addEventListener('click', async () => {
      ok.disabled = true; msg.textContent = '';
      try {
        if (!pk) {
          /* 1º toque confere a senha; a digital abre só no 2º toque, porque o Safari do iPhone
           * exige que navigator.credentials.create() venha direto de um toque do usuário. */
          let o;
          try { o = await api('passkey_reg_opcoes', { senha: senha.value, codigo_2fa: codigo.value.trim() }); }
          catch (e) {
            if (e.codigo === 'precisa_codigo_2fa') {
              codigo.style.display = ''; codigo.focus();
              msg.textContent = codigo.value ? e.message : tt('app_d_digite_2fa', 'Digite também o código de 6 dígitos do seu app autenticador.');
              codigo.value = ''; ok.disabled = false; return;
            }
            throw e;
          }
          pk = o.publicKey; chStr = pk.challenge;
          pk.challenge = b64uToBuf(pk.challenge); pk.user.id = b64uToBuf(pk.user.id);
          pk.excludeCredentials = (pk.excludeCredentials || []).map(c => ({ ...c, id: b64uToBuf(c.id) }));
          senha.value = ''; senha.disabled = true; codigo.value = ''; codigo.disabled = true; ok.textContent = tt('app_usar_digital', 'Usar a digital'); ok.disabled = false;
          msg.textContent = '';
          return;
        }
        const cred = await navigator.credentials.create({ publicKey: pk });
        await api('passkey_reg_verificar', { challenge: chStr, clientDataJSON: bufToB64u(cred.response.clientDataJSON), attestationObject: bufToB64u(cred.response.attestationObject), apelido: nomeAparelho() });
        fechar(true);
      } catch (e) {
        if (e.name === 'NotAllowedError') msg.textContent = tt('app_d_cancelado', 'Cadastro cancelado. Toque em "Usar a digital" para tentar de novo.');
        else { msg.textContent = e.message; if (pk) recomecar(); }
        ok.disabled = false;
      }
    });
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('app_d_aria', 'Cadastrar digital') },
      h('div', { class: 'sheet' }, h('h1', {}, tt('app_d_titulo', 'Cadastrar a digital deste aparelho')),
        h('div', { class: 'mut sm', style: 'line-height:20px' }, tt('app_d_texto', 'Para proteger seus saques, vamos vincular a digital (ou o desbloqueio) deste celular à sua conta. Confirme com a senha da conta. Por segurança, os saques pelo app ficam liberados 24 h depois de cadastrar uma digital nova.')),
        senha, codigo, msg, ok, h('button', { class: 'btn ghost', type: 'button', onclick: () => fechar(false) }, tt('app_d_agora_nao', 'Agora não'))));
    document.body.append(modal);
  });
}

/* ---------- acompanhamento do saque ---------- */
function telaSaque(txid) {
  const corpo = h('div', { class: 'col', style: 'gap:14px' }, carregando(tt('app_carregando', 'Carregando…')));
  shell('sacar', corpo);
  let confAnterior = null, ritmo = 0;
  // Esperando a 1ª confirmação: a cada 15 s, também em segundo plano. Depois: a cada 60 s, só com a tela visível.
  function ajustarRitmo(esperando) {
    const ms = esperando ? 15000 : 60000;
    if (ms === ritmo && timer) return;
    ritmo = ms; stopTimer();
    timer = setInterval(() => { if (esperando || !document.hidden) atualizar(); }, ms);
  }
  async function atualizar() {
    try {
      const s = await api('saque_status', { txid });
      if (confAnterior === 0 && s.confirmacoes >= 1) avisarConfirmacao(txid, tt('app_q_1conf', '1ª confirmação recebida'));
      confAnterior = s.confirmacoes;
      const feito = s.estado === 'concluido';
      const U = s.moeda || 'BTC';
      const passos = [];
      const passo = (ok, agora, texto, extra) => h('div', { class: 'step' + (ok || agora ? '' : ' todo') },
        h('span', { class: 'dot' + (ok ? ' ok' : agora ? ' now' : '') }, ok ? '✓' : ''), texto, extra ? h('span', { class: 'mut xs mono' }, extra) : null);
      passos.push(passo(true, false, tt('app_q_transmitido', 'Transmitido para a rede')));
      passos.push(passo(s.visto_no_destino, !s.visto_no_destino, tt('app_q_visto', 'Valor visto no destino'), s.visto_no_destino ? s.destino : ''));
      for (let i = 1; i <= s.alvo; i++) {
        const ok = s.confirmacoes >= i, agora = s.confirmacoes === i - 1 && s.estado !== 'substituida' && (i > 1 || s.visto_no_destino);
        const prev = ok ? (i === 1 && s.bloco ? tt('app_q_bloco', 'bloco {n}', { n: s.bloco }) : '') : (agora ? tt('app_q_previsao', 'previsão {t}', { t: mins(i === s.confirmacoes + 1 ? s.eta_proxima_min : (s.eta_alvo_min != null ? s.eta_alvo_min - (s.alvo - i) * 10 : null)) }) : '');
        passos.push(passo(ok, agora, tt('app_q_conf_ordinal', '{n}ª confirmação', { n: i }), prev));
      }
      const barra = h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': s.alvo, 'aria-valuenow': Math.min(s.confirmacoes, s.alvo), 'aria-label': tt('app_q_conf_rede', 'Confirmações na rede {rede}', { rede: U === 'BCH' ? 'Bitcoin Cash' : 'Bitcoin' }) },
        ...Array.from({ length: s.alvo }, (_, i) => h('i', { class: s.confirmacoes > i ? 'on' : '' })));
      const brlVal = s.preco_brl ? ' · ' + brl(s.recebido_sats / 1e8 * s.preco_brl) : '';
      fill(corpo, 
        h('div', { class: 'col', style: 'align-items:center;text-align:center;gap:10px;padding-top:4px' },
          h('div', { style: 'width:64px;height:64px;border-radius:50%;background:var(--okbg);color:var(--ok);display:flex;align-items:center;justify-content:center;font-size:32px' }, feito ? '✓' : '↗'),
          h('h1', {}, feito ? tt('app_q_concluido', 'Saque concluído') : tt('app_q_enviado', 'Saque enviado')),
          h('div', { class: 'mut sm' }, btc(s.recebido_sats) + ' ' + U + brlVal + (s.fee_sats != null ? ' · ' + tt('app_q_taxa', 'taxa {v}', { v: btc(s.fee_sats) + ' ' + U + ' (' + sat(s.taxa_satvb) + (U === 'BCH' ? ' sat/B)' : ' sat/vB)') }) : ''))),
        s.estado === 'substituida' ? h('div', { class: 'warn' }, tt('app_q_substituida', 'Esta transação foi substituída ou descartada pela rede. Confira o saldo e o histórico antes de tentar de novo.')) : null,
        !s.sync_ok && !feito ? h('div', { class: 'warn' }, tt('app_q_atrasado', 'O acompanhamento está atrasado no servidor. O saque continua válido na rede; o número abaixo pode estar desatualizado.')) : null,
        s.estado === 'desconhecida' ? h('div', { class: 'warn' }, tt('app_q_desconhecida', 'Não foi possível consultar a transação agora. Tente novamente em instantes.')) : null,
        h('div', { class: 'card', style: 'gap:14px' },
          h('div', { class: 'row' }, h('span', { style: 'font-size:15px;font-weight:600' }, tt('app_q_confirmacoes', 'Confirmações')), h('span', { class: 'mono', style: 'font-size:15px;color:var(--ok)' }, (s.confirmacoes < s.alvo ? tt('app_q_n_de', '{n} de {t}', { n: s.confirmacoes, t: s.alvo }) : s.confirmacoes.toLocaleString(IDIOMA)))),
          barra, h('div', { class: 'steps' }, ...passos),
          !feito && s.eta_alvo_min != null ? h('div', { class: 'mut xs' }, tt('app_q_previsao_alvo', 'Previsão para a {n}ª confirmação: {t}. O tempo de cada bloco varia; é uma estimativa.', { n: s.alvo, t: mins(s.eta_alvo_min) })) : null),
        h('div', { class: 'card' }, h('div', { class: 'mut sm' }, tt('app_q_txid', 'TXID da transação')),
          h('div', { class: 'mono', style: 'font-size:13px;line-height:20px;word-break:break-all' }, s.txid),
          h('div', { class: 'row' },
            h('button', { class: 'btn ghost', style: 'flex:1', type: 'button', onclick: async ev => { try { await navigator.clipboard.writeText(s.txid); ev.target.textContent = tt('app_copiado', 'Copiado!'); } catch (e) { ev.target.textContent = tt('app_copie_manual', 'Copie manualmente'); } } }, tt('app_copiar_txid', 'Copiar TXID')),
            h('a', { class: 'btn ghost', style: 'flex:1', href: s.explorer, target: '_blank', rel: 'noopener noreferrer' }, tt('app_q_explorador', 'Ver no explorador')))),
        !feito && s.atualizado_ha_seg != null ? h('div', { class: 'mut xs', style: 'text-align:center' }, (s.atualizado_ha_seg < 90 ? tt('app_q_atual_agora', 'Atualizado agora há pouco') : tt('app_q_atual_min', 'Atualizado há {n} min', { n: Math.round(s.atualizado_ha_seg / 60) })) + ' · ' + (s.confirmacoes < 1 ? tt('app_q_cada15', 'verificando a cada 15 s') : tt('app_q_cada5', 'a rede é checada a cada 5 min'))) : null,
        h('a', { class: 'btn', href: '#inicio' }, tt('app_voltar_inicio', 'Voltar ao início')));
      if (feito || s.estado === 'substituida') stopTimer(); else ajustarRitmo(s.confirmacoes < 1);
    } catch (e) { fill(corpo, h('div', { class: 'err' }, e.message), h('a', { class: 'btn ghost', href: '#sacar' }, tt('app_voltar', 'Voltar'))); stopTimer(); }
  }
  atualizar(); ajustarRitmo(true);
}


/* ================= TROCAS: vender BTC → USDC/USDT e comprar BTC/BCH com USDC/USDT (THORChain) ================= */
const usd = n => new Intl.NumberFormat(IDIOMA, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
const pct = n => (Math.round(n * 10) / 10).toString().replace('.', DEC()) + '%';
// Ampulheta animada (desenho proprio em SVG; vira a cada 1,6 s) para trocas em andamento
function ampulheta() {
  const e = document.createElement('span'); e.className = 'ampulheta'; e.setAttribute('aria-hidden', 'true');
  e.innerHTML = '<svg viewBox="0 0 12 16" width="11" height="14"><path d="M1.5 1h9M1.5 15h9M2.5 1c0 4 3.5 5 3.5 7s-3.5 3-3.5 7M9.5 1c0 4-3.5 5-3.5 7s3.5 3 3.5 7" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M4.2 4.2h3.6L6 7z" fill="currentColor"/><path class="areia" d="M3.8 14.2h4.4L6 11.6z" fill="currentColor"/></svg>';
  return e;
}
let SUG = null;   // sugestao dos robos em aprovacao: { id, valor } (valor em R$)
const SWAP_FINAIS = ['concluido', 'reembolsado', 'erro', 'cancelado', 'expirado'];
function situacaoPill(s) { const ok = s.status === 'concluido'; const ruim = ['erro', 'cancelado', 'expirado', 'reembolsado'].includes(s.status);
  if (!SWAP_FINAIS.includes(s.status)) return h('span', { class: 'pill wait' }, ampulheta(), tt('app_st_' + s.status, s.situacao));
  return h('span', { class: 'pill ' + (ok ? 'ok' : 'off'), style: ruim ? 'color:var(--bad)' : '' }, tt('app_st_' + s.status, s.situacao)); }
// Quantidade de um ativo com as casas certas (BTC/BCH 8, ETH ate 6, dolar digital 2)
function qtdAtivo(v, a) { return (a === 'BTC' || a === 'BCH' ? btc(Math.round(v * 1e8)) : a === 'ETH' ? Number(v).toLocaleString(IDIOMA, { maximumFractionDigits: 6 }) : usd(v)) + ' ' + a; }
function mmss(seg) { seg = Math.max(0, Math.round(seg)); const h2 = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), x = seg % 60;
  return (h2 ? String(h2).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); }
function listaTrocas(box) {
  api('swaps_lista').then(r => {
    box.replaceChildren(...(r.swaps.length ? r.swaps.map(s => h('a', { href: '#troca/' + s.id, class: 'card', style: 'text-decoration:none;color:inherit;padding:12px;gap:2px' },
      h('div', { class: 'row' }, h('span', { class: 'mono' }, qtdAtivo(s.valor, s.de) + ' → ' + (s.para === 'SAIDA' ? tt('app_t_saida', 'saída') : s.para)), situacaoPill(s)),
      h('div', { class: 'mut xs' }, new Date(String(s.criado_em).replace(' ', 'T') + 'Z').toLocaleString(IDIOMA)))) : [h('div', { class: 'mut sm' }, tt('app_t_nenhuma', 'Nenhuma troca ainda.'))]));
  }).catch(() => {});
}

const SUG_ROTULO = { get pendente() { return tt('app_t_aguardando', 'aguardando você'); }, get aprovada() { return tt('app_t_aprovada', 'aprovada'); }, get ignorada() { return tt('app_t_ignorada', 'ignorada'); }, get expirada() { return tt('app_t_expirada', 'expirada'); } };
function restoSug(expira) { const m = Math.round((new Date(String(expira).replace(' ', 'T') + 'Z') - Date.now()) / 60000);
  return m <= 0 ? tt('app_t_expirando', 'expirando') : tt('app_t_expira_em', 'expira em {t}', { t: m < 60 ? m + ' min' : String(Math.round(m / 6) / 10).replace('.', DEC()) + ' h' }); }
function listaSugestoes(box) {
  api('sugestoes_lista').then(r => {
    const pend = r.sugestoes.filter(x => x.status === 'pendente'), hist = r.sugestoes.filter(x => x.status !== 'pendente');
    fill(box,
      ...pend.map(x => h('div', { class: 'card', style: 'gap:8px;border-color:var(--acc)' },
        h('div', { class: 'row' }, h('b', {}, tt('app_t_sug_titulo', '🤖 Sugestão dos robôs')), h('span', { class: 'pill wait' }, ampulheta(), tt('app_t_aguardando', 'aguardando você'))),
        h('div', { class: 'sm' }, ...tt('app_t_sug_texto', 'Os robôs ({robos}) realizaram {lucro} de lucro em {n} venda(s). Quer travar esse lucro em dólar digital (USDC)?', { robos: x.robos || '—', n: x.n_vendas }).split('{lucro}').flatMap((p, i) => i ? [h('b', {}, brl(x.lucro_brl)), p] : [p])),
        h('div', { class: 'mut xs' }, tt('app_t_sug_converter', 'Converter {v} · {prazo} · a cotação e o custo aparecem na próxima tela', { v: brl(x.valor_brl), prazo: restoSug(x.expira_em) })),
        h('div', { class: 'row' },
          h('button', { class: 'btn', style: 'flex:1;height:44px;font-size:15px', type: 'button', onclick: () => { SUG = { id: x.id, valor: x.valor_brl }; location.hash = '#vender'; } }, tt('app_t_ver_aprovar', 'Ver cotação e aprovar')),
          h('button', { class: 'btn ghost', style: 'flex:1;height:44px;font-size:15px', type: 'button', onclick: async e => { e.target.disabled = true; try { await api('sugestao_ignorar', { id: x.id }); } catch (er) {} listaSugestoes(box); } }, tt('app_t_ignorar', 'Ignorar'))))),
      hist.length ? h('details', { class: 'mut sm' }, h('summary', {}, tt('app_t_hist_sug', 'Histórico de sugestões ({n})', { n: hist.length })),
        ...hist.map(x => h('div', { class: 'row xs', style: 'padding:4px 0' },
          h('span', {}, new Date(String(x.criado_em).replace(' ', 'T') + 'Z').toLocaleDateString(IDIOMA) + ' · ' + brl(x.valor_brl)),
          x.swap_id ? h('a', { href: '#troca/' + x.swap_id, style: 'color:var(--acc)' }, SUG_ROTULO[x.status]) : h('span', {}, SUG_ROTULO[x.status])))) : null);
  }).catch(() => {});
}

async function telaTrocar() {
  const saldos = h('div', { class: 'card', style: 'gap:6px' }, carregando());
  const lista = h('div', { class: 'col' });
  const sugestoes = h('div', { class: 'col' });
  shell('trocar',
    h('h1', {}, tt('app_nav_trocar', 'Trocar')),
    sugestoes,
    h('div', { class: 'mut sm' }, tt('app_t_intro', 'Proteja seus ganhos em dólar digital (USDC) ou volte para o bitcoin quando quiser. As trocas são feitas pela THORChain, sem cadastro.')),
    saldos,
    h('a', { class: 'btn', href: '#vender' }, tt('app_t_btn_vender', 'Vender BTC/BCH  →  USDC')),
    h('a', { class: 'btn ghost', href: '#comprar', style: 'height:50px;font-size:16px' }, tt('app_t_btn_comprar', 'Comprar BTC/BCH com USDC')),
    h('a', { class: 'btn ghost', href: '#sacar/eth', style: 'height:50px;font-size:16px' }, tt('app_t_btn_sacar_eth', 'Sacar ETH  →  carteira de saída')),
    h('h2', { style: 'font-size:16px;margin:10px 0 0' }, tt('app_t_minhas', 'Minhas trocas')), lista);
  try {
    const s = await api('swap_saldos');
    fill(saldos,
      h('div', { class: 'row' }, h('span', { class: 'mut sm' }, 'Bitcoin'), h('span', { class: 'mono' }, btc(s.btc_sats) + ' BTC')),
      h('div', { class: 'row' }, h('span', { class: 'mut sm' }, tt('app_usdc_digital', 'USDC (dólar digital)')), h('span', { class: 'mono' }, usd(s.usdc) + ' USDC')),
      s.usdt > 0 ? h('div', { class: 'row' }, h('span', { class: 'mut sm' }, 'USDT'), h('span', { class: 'mono' }, usd(s.usdt) + ' USDT')) : null,
      s.bch_sats > 0 ? h('div', { class: 'row' }, h('span', { class: 'mut sm' }, 'Bitcoin Cash'), h('span', { class: 'mono' }, btc(s.bch_sats) + ' BCH')) : null,
      s.eth > 0 ? h('div', { class: 'row' }, h('span', { class: 'mut sm' }, 'Ethereum (ETH)'), h('span', { class: 'mono' }, qtdAtivo(s.eth, 'ETH'))) : null,
      h('div', { class: 'mut xs' }, '≈ ' + brl(s.btc_sats / 1e8 * s.preco_btc_brl + (s.bch_sats || 0) / 1e8 * (s.preco_bch_brl || 0) + (s.usdc + s.usdt + s.eth * (s.eth_usd || 0)) * s.usd_brl) + ' ' + tt('app_t_total_eth', 'no total · endereço Ethereum {a}', { a: s.eth_address || '—' })));
  } catch (e) { fill(saldos, h('div', { class: 'err' }, e.message)); }
  listaTrocas(lista);
  listaSugestoes(sugestoes);
}

/* Tela comum de cotação + confirmação com a digital. cfg: { lado, titulo, montar(form) → {campos, pedido()}, resumo(cot) → linhas } */
function telaTroca(cfg) {
  const S = { cot: null, seq: 0, ocupado: false };
  const erro = h('div', { class: 'err', role: 'alert' });
  const res = h('div', { class: 'card', style: 'gap:6px' }, h('div', { class: 'mut sm' }, tt('app_t_informe_valor', 'Informe o valor para ver a cotação.')));
  const ss = h('div', { class: 'card', style: 'gap:6px;display:none' });   // comparacao com a SideShift
  const btn = h('button', { class: 'btn', type: 'button', disabled: true }, tt('app_confirmar_digital', 'Confirmar com a digital'));
  const form = cfg.montar(() => { clearTimeout(S.deb); S.deb = setTimeout(cotar, 500); });
  async function cotar() {
    const mySeq = ++S.seq; erro.textContent = ''; btn.disabled = true; S.cot = null;
    const p = form.pedido(); if (!p) { fill(res, h('div', { class: 'mut sm' }, tt('app_t_informe_valor', 'Informe o valor para ver a cotação.'))); ss.style.display = 'none'; return; }
    fill(res, esperando(tt('app_t_consultando', 'Consultando a THORChain…'), tt('app_t_buscando', 'Buscando o melhor preço agora. Leva alguns segundos.')));
    ss.style.display = ''; fill(ss, esperando(tt('app_t_cotando_ss', 'Fazendo cotação na SideShift…'), tt('app_t_comparando', 'Comparando o preço com outro serviço.')));
    try {
      const r = await api('swap_cotar', { lado: cfg.lado, ...p });
      if (mySeq !== S.seq) return;
      S.cot = r.cot; fill(res, ...cfg.resumo(r.cot, form.moeda()));
      if (r.cot.custo_pct != null && r.cot.custo_pct > 3) res.append(h('div', { class: 'warn' }, tt('app_t_custo_alto', 'O custo desta troca é {p} do valor. Em valores maiores ele cai bastante (parte das taxas é fixa).', { p: pct(r.cot.custo_pct) })));
      btn.disabled = false;
      if (r.cot.lado === 'sacar_eth') ss.style.display = 'none'; else compararSideShift(r.cot, mySeq);
    } catch (e) {
      if (mySeq !== S.seq) return;
      ss.style.display = 'none';
      if (e.codigo === 'abaixo_minimo' && e.dados && e.dados.min_brl && form.usarValor) {
        // Minimo da THORChain: explica e oferece o valor minimo (com 5% de folga, porque o minimo varia com a rede)
        const sug = Math.ceil(e.dados.min_brl * 1.05);
        fill(res, h('div', { class: 'warn', style: 'margin:0' }, tt('app_t_minimo', 'O valor mínimo agora é {v}. Abaixo disso, as taxas da rede ficariam maiores que a troca.', { v: brl(e.dados.min_brl) })),
          h('button', { class: 'btn ghost', type: 'button', style: 'height:44px;font-size:15px', onclick: () => form.usarValor(sug) }, tt('app_t_usar_valor', 'Usar {v}', { v: brl(sug) })));
      } else fill(res, h('div', { class: 'err', style: 'margin:0' }, e.message));
    }
  }
  // Compara com a SideShift so para informar; a troca e feita pela THORChain (sem cadastro e sem identificar o usuario)
  async function compararSideShift(c, mySeq) {
    const m = form.moeda();
    const de = c.lado === 'vender' ? (c.de || 'BTC') : c.de, origem = c.lado === 'vender' ? c.envia_sats / 1e8 : c.envia;
    try {
      const { ss: x } = await api('swap_sideshift', { de, para: c.para, origem });
      if (mySeq !== S.seq) return;
      const qtd = qtdAtivo(x.recebe, c.para);
      const dif = c.recebe_brl - x.recebe_brl;
      const nota = x.abaixo_min ? tt('app_t_ss_abaixo', 'Valor abaixo do mínimo da SideShift.') : x.acima_max ? tt('app_t_ss_acima', 'Valor acima do máximo da SideShift.')
        : Math.abs(dif) < 0.01 ? tt('app_t_ss_igual', 'Mesmo valor nos dois serviços.')
        : dif > 0 ? tt('app_t_thor_melhor_txt', 'A THORChain paga {v} a mais. Você está no melhor preço.', { v: fiat(dif, m, c.usd_brl) })
        : tt('app_t_ss_maior_txt', 'A SideShift pagaria {v} a mais, mas exige identificar o seu IP. Seguimos com a THORChain pelo anonimato.', { v: fiat(-dif, m, c.usd_brl) });
      fill(ss, h('div', { class: 'row' }, h('b', { style: 'font-size:14px' }, tt('app_t_ss_comp', 'SideShift (comparação)')), h('span', { class: 'pill ' + (dif >= 0 ? 'ok' : 'off') }, dif >= 0 ? tt('app_t_thor_melhor', 'THORChain melhor') : tt('app_t_ss_maior', 'SideShift maior'))),
        linhaF(tt('app_t_receberia', 'Você receberia (aprox.)'), fiat(x.recebe_brl, m, c.usd_brl), qtd), h('div', { class: 'mut xs' }, nota));
    } catch (e) { if (mySeq !== S.seq) return; fill(ss, h('div', { class: 'mut sm' }, tt('app_t_ss_sem', 'SideShift: sem cotação agora ({e}).', { e: e.message }))); }
  }
  btn.addEventListener('click', async () => {
    erro.textContent = ''; S.ocupado = true; btn.disabled = true; comAmpulheta(btn, tt('app_preparando', 'Preparando…'));
    const volta = () => { btn.textContent = tt('app_confirmar_digital', 'Confirmar com a digital'); };
    try {
      const r = await api('resumo');
      if (!r.passkeys) { const ok = await cadastrarDigital(); if (!ok) { volta(); btn.disabled = false; return; } }
      comAmpulheta(btn, tt('app_t_conferindo', 'Conferindo a cotação…'));
      const d = await api('swap_desafio', { lado: cfg.lado, ...form.pedido() });
      volta(); abrir(d);
    } catch (e) { volta(); erro.textContent = e.message; btn.disabled = false; }
  });
  function abrir(d) {
    const msg = h('div', { class: 'err' }), usar = h('button', { class: 'btn', type: 'button' }, tt('app_usar_digital', 'Usar a digital'));
    const fechar = () => modal.remove();
    usar.addEventListener('click', async () => {
      usar.disabled = true; msg.textContent = ''; comAmpulheta(usar, tt('app_aguardando_digital', 'Aguardando a digital…'));
      try {
        const cred = await navigator.credentials.get({ publicKey: { challenge: b64uToBuf(d.challenge), rpId: d.rpId, timeout: 60000, userVerification: 'required',
          allowCredentials: d.allowCredentials.map(c => ({ type: 'public-key', id: b64uToBuf(c.id) })) } });
        const a = cred.response; comAmpulheta(usar, tt('app_t_enviando', 'Enviando a troca…'));
        const r = await api('swap_confirmar', { sugestao_id: (SUG && cfg.lado === 'vender') ? SUG.id : undefined, challenge: d.challenge, assertion: { id: cred.id, clientDataJSON: bufToB64u(a.clientDataJSON), authenticatorData: bufToB64u(a.authenticatorData), signature: bufToB64u(a.signature) } });
        fechar(); location.hash = '#troca/' + r.id;
      } catch (e) { msg.textContent = e.name === 'NotAllowedError' ? tt('app_conf_cancelada', 'Confirmação cancelada ou expirada.') : e.message; usar.textContent = tt('app_usar_digital', 'Usar a digital'); usar.disabled = false; }
    });
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('app_t_confirmar', 'Confirmar troca') },
      h('div', { class: 'sheet' }, h('h1', {}, cfg.modalTitulo || tt('app_t_confirmar', 'Confirmar troca')), ...cfg.resumo(d.cot, form.moeda()),
        h('div', { class: 'mut xs' }, cfg.modalNota || tt('app_t_nota', 'Se o preço piorar além do mínimo garantido, a THORChain não troca e devolve o valor para a sua conta (menos as taxas de rede). O envio não pode ser desfeito.')),
        msg, usar, h('button', { class: 'btn ghost', type: 'button', onclick: fechar }, tt('cancelar_btn', 'Cancelar'))));
    document.body.append(modal);
  }
  shell(cfg.aba || 'trocar', ...(cfg.topo || [h('a', { href: '#trocar', class: 'mut sm', style: 'text-decoration:none' }, '‹ ' + tt('app_nav_trocar', 'Trocar')), h('h1', {}, cfg.titulo)]), ...form.campos, res, ss, erro, btn,
    h('div', { class: 'mut xs', style: 'text-align:center' }, cfg.rodape || tt('app_t_rodape', 'Troca feita pela THORChain, sem cadastro e sem intermediário.')), ...(cfg.depois || []));
}
// Resumo em moeda corrente (R$ ou US$, a mesma que o usuario digitou); a cripto aparece pequena, como detalhe
function fiat(vBrl, moeda, usdBrl) { return moeda === 'USD' ? 'US$ ' + usd(vBrl / usdBrl) : brl(vBrl); }
const linhaF = (k, v, det, forte) => h('div', { class: 'sum', style: forte ? 'font-size:16px;font-weight:600' : '' }, h('span', { class: forte ? '' : 'mut' }, k),
  h('b', { style: forte ? 'color:var(--acc)' : '' }, v, det ? h('span', { class: 'mut xs', style: 'display:block;font-weight:400' }, det) : null));
// Bloco de espera com a ampulheta grande, para o usuario saber que algo esta acontecendo
function esperando(titulo, sub) {
  const a = ampulheta(); a.classList.add('grande');
  return h('div', { class: 'esperando', role: 'status' }, a, h('div', { class: 'col', style: 'gap:2px' }, h('b', {}, titulo), sub ? h('span', { class: 'mut xs' }, sub) : null));
}
const comAmpulheta = (btn, txt) => { btn.replaceChildren(ampulheta(), ' ' + txt); };
const linha = (k, v, forte) => h('div', { class: 'sum', style: forte ? 'font-size:16px;font-weight:600' : '' }, h('span', { class: forte ? '' : 'mut' }, k), h('b', { style: forte ? 'color:var(--acc)' : '' }, v));

function telaVender() {
  telaTroca({ lado: 'vender', titulo: tt('app_v_titulo', 'Vender BTC/BCH'),
    montar(mudou) {
      const S = { tipo: 'brl', para: 'USDC', de: 'BTC' };
      if (SUG) setTimeout(() => { inp.value = String(SUG.valor).replace('.', DEC()); mudou(); }, 0);   // abre ja com o valor sugerido (voce pode mudar)
      const inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0' + DEC() + '00', autocomplete: 'off', 'aria-label': tt('app_v_valor', 'Valor a vender') });
      const cur = h('span', { class: 'cur' }, 'R$');
      const segBrl = h('button', { type: 'button', class: 'on' }, 'R$'), segBtc = h('button', { type: 'button' }, 'BTC');
      const t = x => { S.tipo = x; segBrl.className = x === 'brl' ? 'on' : ''; segBtc.className = x === 'btc' ? 'on' : ''; cur.textContent = x === 'brl' ? 'R$' : S.de; inp.placeholder = '0' + DEC() + '00'; mudou(); };
      segBrl.onclick = () => t('brl'); segBtc.onclick = () => t('btc');
      inp.oninput = () => { if (S.tipo === 'max') { inp.placeholder = '0' + DEC() + '00'; t('brl'); } else mudou(); };
      const tudo = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { S.tipo = 'max'; inp.value = ''; inp.placeholder = tt('app_tudo', 'Tudo'); mudou(); } }, tt('app_tudo', 'Tudo'));
      const chU = h('button', { type: 'button', class: 'chip on' }, 'USDC'), chT = h('button', { type: 'button', class: 'chip' }, 'USDT');
      const chS = h('button', { type: 'button', class: 'chip', style: 'display:none' }, tt('app_v_btc_saida', 'BTC na saída'));   // so ao vender BCH
      const chE = h('button', { type: 'button', class: 'chip' }, tt('app_v_eth_saida', 'ETH na saída'));                          // vira ETH e vai para a carteira de saida ETH
      const p = x => { S.para = x; chU.className = 'chip' + (x === 'USDC' ? ' on' : ''); chT.className = 'chip' + (x === 'USDT' ? ' on' : '');
        chS.className = 'chip' + (x === 'BTC' ? ' on' : ''); chE.className = 'chip' + (x === 'ETH' ? ' on' : ''); mudou(); };
      chU.onclick = () => p('USDC'); chT.onclick = () => p('USDT'); chS.onclick = () => p('BTC'); chE.onclick = () => p('ETH');
      const chBtc = h('button', { type: 'button', class: 'chip on' }, 'BTC'), chBch = h('button', { type: 'button', class: 'chip' }, 'BCH');
      const d = x => { S.de = x; chBtc.className = 'chip' + (x === 'BTC' ? ' on' : ''); chBch.className = 'chip' + (x === 'BCH' ? ' on' : ''); segBtc.textContent = x;
        chS.style.display = x === 'BCH' ? '' : 'none'; if (x !== 'BCH' && S.para === 'BTC') { S.para = 'USDC'; chU.className = 'chip on'; chS.className = 'chip'; }
        if (S.tipo === 'btc') cur.textContent = x; mudou(); };
      chBtc.onclick = () => d('BTC'); chBch.onclick = () => d('BCH');
      return { campos: [h('div', { class: 'mut sm' }, tt('app_v_vender', 'Vender')), h('div', { class: 'chips' }, chBtc, chBch),
          h('div', { class: 'row' }, h('span', { class: 'mut sm' }, tt('app_v_quanto', 'Quanto vender')), tudo), h('div', { class: 'amount' }, cur, inp, h('div', { class: 'seg' }, segBrl, segBtc)),
          h('div', { class: 'mut sm' }, tt('app_v_receber_em', 'Receber em')), h('div', { class: 'chips', style: 'flex-wrap:wrap' }, chU, chT, chS, chE)],
        moeda: () => 'BRL',
        usarValor: v => { t('brl'); inp.value = String(v).replace('.', DEC()); mudou(); },
        pedido: () => (S.tipo === 'max' || numBR(inp.value) > 0) ? { tipo: S.tipo, valor: inp.value, para: S.para, de: S.de } : null };
    },
    // Voce paga = BTC enviado a THORChain + taxa de mineracao da sua transacao; assim paga - recebe = taxas
    resumo: (c, m) => { const fee = (c.fee_est_sats || 0) / 1e8 * c.preco_brl, paga = c.entrada_brl + fee, tx = Math.max(0, paga - c.recebe_brl); return [
      linhaF(tt('app_voce_paga', 'Você paga'), fiat(paga, m, c.usd_brl), btc(c.envia_sats + (c.fee_est_sats || 0)) + ' ' + (c.de || 'BTC') + ' (' + tt('app_v_com_taxa', 'com a taxa de rede') + ')'),
      linhaF(tt('app_voce_recebe', 'Você vai receber'), fiat(c.recebe_brl, m, c.usd_brl), qtdAtivo(c.recebe, c.para), true),
      linhaF(tt('app_taxas', 'Taxas'), fiat(tx, m, c.usd_brl) + ' · ' + pct(paga > 0 ? tx / paga * 100 : 0)),
      linhaF(tt('app_minimo_garantido', 'Mínimo garantido'), fiat(c.minimo_brl != null ? c.minimo_brl : c.minimo * c.usd_brl, m, c.usd_brl), qtdAtivo(c.minimo, c.para)),
      linha(tt('app_tempo_estimado', 'Tempo estimado'), mins(Math.round(c.tempo_s / 60) + 5)),
      linha(tt('app_destino', 'Destino'), c.repasse ? tt('app_v_cart_eth', 'carteira de saída ETH') + ' (' + String(c.saida_eth).slice(0, 8) + '…' + String(c.saida_eth).slice(-6) + ')'
        : c.saida ? tt('app_v_sua_cart', 'sua carteira de saída') + ' (' + String(c.destino).slice(0, 8) + '…' + String(c.destino).slice(-6) + ')' : tt('app_v_sua_conta_eth', 'sua conta (Ethereum)')),
      c.repasse ? h('div', { class: 'mut xs' }, tt('app_v_repasse', 'O ETH chega no seu perfil e o app o envia em seguida, numa transferência comum, para a carteira de saída (os saques ficam liberados 24 h depois de cadastrá-la).')) : null]; } });
}

function telaComprar() {
  telaTroca({ lado: 'comprar', titulo: tt('app_c_titulo', 'Comprar BTC/BCH'),
    montar(mudou) {
      const S = { de: 'USDC', para: 'BTC', tipo: 'usd' };
      const inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0' + DEC() + '00', autocomplete: 'off', 'aria-label': tt('app_c_valor_aria', 'Valor em dólar digital') });
      const cur = h('span', { class: 'cur' }, 'US$');
      const segU = h('button', { type: 'button', class: 'on' }, 'US$'), segR = h('button', { type: 'button' }, 'R$');
      const t = x => { S.tipo = x; segU.className = x === 'usd' ? 'on' : ''; segR.className = x === 'brl' ? 'on' : ''; cur.textContent = x === 'usd' ? 'US$' : 'R$'; mudou(); };
      segU.onclick = () => t('usd'); segR.onclick = () => t('brl'); inp.oninput = () => { if (S.tipo === 'max') t('usd'); else mudou(); };
      const tudo = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { S.tipo = 'max'; inp.value = ''; inp.placeholder = tt('app_tudo', 'Tudo'); mudou(); } }, tt('app_tudo', 'Tudo'));
      const mk = (lista, chave) => { const bs = lista.map(v => h('button', { type: 'button', class: 'chip' + (S[chave] === v ? ' on' : '') }, v));
        bs.forEach((b, i) => b.onclick = () => { S[chave] = lista[i]; bs.forEach((x, j) => x.className = 'chip' + (j === i ? ' on' : '')); mudou(); }); return bs; };
      return { campos: [h('div', { class: 'mut sm' }, tt('app_c_usar', 'Usar')), h('div', { class: 'chips' }, ...mk(['USDC', 'USDT', 'ETH'], 'de')),
          h('div', { class: 'row' }, h('span', { class: 'mut sm' }, tt('app_c_quanto', 'Quanto investir')), tudo), h('div', { class: 'amount' }, cur, inp, h('div', { class: 'seg' }, segU, segR)),
          h('div', { class: 'mut sm' }, tt('app_c_comprar', 'Comprar')), h('div', { class: 'chips' }, ...((bs) => { bs[2].textContent = tt('app_v_eth_saida', 'ETH na saída'); return bs; })(mk(['BTC', 'BCH', 'ETH'], 'para')))],
        moeda: () => S.tipo === 'brl' ? 'BRL' : 'USD',
        pedido: () => (S.tipo === 'max' || numBR(inp.value) > 0) ? { tipo: S.tipo, valor: inp.value, de: S.de, para: S.para } : null };
    },
    resumo: (c, m) => [linhaF(tt('app_voce_paga', 'Você paga'), fiat(c.entrada_brl, m, c.usd_brl), qtdAtivo(c.envia, c.de) + (c.de === 'ETH' ? ' (' + tt('app_c_reserva_gas', 'fica 0,0002 ETH para o gás') + ')' : '')),
      linhaF(tt('app_voce_recebe', 'Você vai receber'), fiat(c.recebe_brl, m, c.usd_brl), qtdAtivo(c.recebe_sats / 1e8, c.para), true),
      linhaF(tt('app_taxas', 'Taxas'), fiat(Math.max(0, c.entrada_brl - c.recebe_brl), m, c.usd_brl) + ' · ' + pct(c.entrada_brl > 0 ? Math.max(0, c.entrada_brl - c.recebe_brl) / c.entrada_brl * 100 : 0)),
      linhaF(tt('app_minimo_garantido', 'Mínimo garantido'), fiat(c.recebe_sats > 0 ? c.recebe_brl * c.minimo_sats / c.recebe_sats : 0, m, c.usd_brl), qtdAtivo(c.minimo_sats / 1e8, c.para)),
      linha(tt('app_tempo_estimado', 'Tempo estimado'), tt('app_c_2a5min', '~2 a 5 min')),
      linha(tt('app_destino', 'Destino'), c.repasse ? tt('app_v_cart_eth', 'carteira de saída ETH') + ' (' + String(c.saida_eth).slice(0, 8) + '…' + String(c.saida_eth).slice(-6) + ')' : tt('app_v_sua_conta', 'sua conta') + ' (' + c.para + ')')] });
}

/* Sacar ETH: ETH do perfil -> carteira de saida ETH cadastrada no site (transferencia comum). */
function telaSacarEth() {
  const recentes = h('div', { class: 'col' });
  telaTroca({ lado: 'sacar_eth', titulo: tt('app_e_titulo', 'Sacar ETH'), aba: 'sacar', topo: [h('h1', {}, tt('app_nav_sacar', 'Sacar')), seletorSaque('ETH')],
    rodape: tt('app_e_rodape', 'Envio direto na rede Ethereum. Não pode ser desfeito.'), modalTitulo: tt('app_s_confirmar_saque', 'Confirmar saque'),
    modalNota: tt('app_e_nota', 'O ETH sai do seu perfil direto para a carteira de saída ETH. O envio na rede Ethereum não pode ser desfeito.'),
    depois: [h('h2', { style: 'font-size:16px;margin:10px 0 0' }, tt('app_s_recentes', 'Saques recentes')), recentes],
    montar(mudou) {
      const S = { tipo: 'brl' };
      const inp = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0' + DEC() + '00', autocomplete: 'off', 'aria-label': tt('app_e_valor_aria', 'Valor a sacar') });
      const cur = h('span', { class: 'cur' }, 'R$');
      const segR = h('button', { type: 'button', class: 'on' }, 'R$'), segU = h('button', { type: 'button' }, 'US$');
      const t = x => { S.tipo = x; segR.className = x === 'brl' ? 'on' : ''; segU.className = x === 'usd' ? 'on' : ''; cur.textContent = x === 'usd' ? 'US$' : 'R$'; inp.placeholder = '0' + DEC() + '00'; mudou(); };
      segR.onclick = () => t('brl'); segU.onclick = () => t('usd'); inp.oninput = () => { if (S.tipo === 'max') t('brl'); else mudou(); };
      const tudo = h('button', { class: 'btn ghost sm', type: 'button', onclick: () => { S.tipo = 'max'; inp.value = ''; inp.placeholder = tt('app_tudo', 'Tudo'); mudou(); } }, tt('app_tudo', 'Tudo'));
      return { campos: [h('div', { class: 'mut sm' }, tt('app_e_intro', 'Envia o ETH do seu perfil para a carteira de saída ETH cadastrada no site (⚙ Configuração). Só ETH puro, numa transferência comum que bancos e corretoras reconhecem.')),
          h('div', { class: 'row' }, h('span', { class: 'mut sm' }, tt('app_e_quanto', 'Quanto sacar')), tudo), h('div', { class: 'amount' }, cur, inp, h('div', { class: 'seg' }, segR, segU))],
        moeda: () => S.tipo === 'usd' ? 'USD' : 'BRL',
        pedido: () => (S.tipo === 'max' || numBR(inp.value) > 0) ? { tipo: S.tipo, valor: inp.value } : null };
    },
    resumo: (c, m) => [linhaF(tt('app_e_voce_envia', 'Você envia'), fiat(c.entrada_brl, m, c.usd_brl), qtdAtivo(c.envia, 'ETH')),
      linhaF(tt('app_e_chega', 'Chega na carteira de saída'), fiat(c.recebe_brl, m, c.usd_brl), qtdAtivo(c.recebe, 'ETH'), true),
      linhaF(tt('app_e_taxa_aprox', 'Taxa de rede (≈)'), fiat(c.custo_brl, m, c.usd_brl), tt('app_e_paga_eth', 'paga com o ETH do perfil')),
      linha(tt('app_destino', 'Destino'), tt('app_v_cart_eth', 'carteira de saída ETH') + ' (' + String(c.destino).slice(0, 8) + '…' + String(c.destino).slice(-6) + ')'),
      h('div', { class: 'mut xs' }, tt('app_e_aviso_banco', 'Confira que o banco aceita ETH na rede Ethereum. Saques liberados 24 h depois de cadastrar ou trocar a carteira.'))] });
  api('saques_lista', { moeda: 'ETH' }).then(r => {
    recentes.replaceChildren(...(r.saques.length ? r.saques.map(s => h('a', { href: '#troca/' + s.id, class: 'card', style: 'text-decoration:none;color:inherit;padding:12px;gap:2px' },
      h('div', { class: 'row' }, h('span', { class: 'mono' }, qtdAtivo(s.valor, 'ETH')), situacaoPill(s)),
      h('div', { class: 'mut xs' }, s.destino + ' · ' + new Date(String(s.criado_em).replace(' ', 'T') + 'Z').toLocaleString(IDIOMA)))) : [h('div', { class: 'mut sm' }, tt('app_s_nenhum', 'Nenhum saque ainda.'))]));
  }).catch(() => {});
}

function telaTrocaStatus(id) {
  const corpo = h('div', { class: 'col' }, carregando());
  shell('trocar', h('a', { href: '#trocar', class: 'mut sm', style: 'text-decoration:none' }, '‹ ' + tt('app_nav_trocar', 'Trocar')), h('h1', {}, tt('app_ts_titulo', 'Troca #{id}', { id })), corpo);
  async function atualizar() {
    try {
      const { swap: s } = await api('swap_status', { id: Number(id) });
      const e = s.etapas || {};
      const saque = s.para === 'SAIDA';
      const passos = saque ? [[tt('app_ts_registrado', 'Pedido registrado'), true], [tt('app_ts_enviado_eth', 'Enviado à carteira de saída ETH'), s.status === 'concluido']]
        : [[tt('app_ts_registrado', 'Pedido registrado'), true], [tt('app_enviado_thor', 'Enviado à THORChain'), ['trocando', 'concluída', 'devolvida'].includes(s.situacao)], [tt('app_deposito_confirmado2', 'Depósito confirmado'), !!e.confirmado], [tt('app_ts_troca_feita', 'Troca feita'), !!e.trocado],
           [s.repasse ? tt('app_ts_eth_perfil', 'ETH entregue no seu perfil') : tt('app_ts_entregue', 'Valor entregue no destino'), s.status === 'concluido']];
      if (s.repasse && s.status !== 'reembolsado') passos.push([tt('app_ts_repassado', 'Repassado à carteira de saída ETH'), !!s.tx_repasse]);
      const final = SWAP_FINAIS.includes(s.status) && !(s.repasse && s.status === 'concluido' && !s.tx_repasse), atual = final ? -1 : passos.findIndex(([, ok]) => !ok);
      fim = s.faltam_seg != null ? Date.now() + s.faltam_seg * 1000 : null;
      inicio = Date.parse(String(s.criado_em).replace(' ', 'T') + 'Z');
      relogio = final ? null : h('span', { class: 'contador' }, '');
      fill(corpo,
        h('div', { class: 'card', style: 'gap:6px' }, h('div', { class: 'row' }, h('span', { class: 'mono' }, qtdAtivo(s.valor, s.de) + ' → ' + (s.para === 'SAIDA' ? tt('app_t_saida', 'saída') : s.para)), situacaoPill(s)),
          s.para !== 'SAIDA' && s.esperado != null ? h('div', { class: 'mut sm' }, tt('app_ts_estimado', 'Estimado: {e} · mínimo {m}', { e: qtdAtivo(s.esperado, s.para), m: qtdAtivo(s.minimo, s.para) })) : null),
        relogio ? h('div', { class: 'card relogio-card' }, h('span', { class: 'giro' }), h('div', { class: 'col', style: 'gap:0' }, relogio, h('span', { class: 'mut xs' }, tt('app_atualiza_15s', 'atualiza sozinho a cada 15 s')))) : null,
        h('div', { class: 'steps' }, ...passos.map(([t, ok], i) => i === atual
          ? h('div', { class: 'step agora' }, h('span', { class: 'dot wait' }, ampulheta()), t, h('span', { class: 'pill wait', style: 'margin-left:auto' }, tt('app_pendente_pill', 'Pendente')))
          : h('div', { class: 'step' + (ok ? '' : ' todo') }, h('span', { class: 'dot' + (ok ? ' ok' : '') }, ok ? '✓' : ''), t))),
        s.erro ? h('div', { class: 'warn' }, s.erro) : null,
        s.status === 'reembolsado' ? h('div', { class: 'warn' }, tt('app_ts_devolveu', 'O preço mudou além do mínimo garantido e a THORChain devolveu o valor para a sua conta (menos as taxas de rede).')) : null,
        s.tx_envio || s.tx_recebido ? h('div', { class: 'card', style: 'gap:8px' },
          s.tx_envio ? h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, tt('app_saida_conta', 'Saída da sua conta ({m})', { m: s.de })),
            h('a', { href: s.tx_envio_link, target: '_blank', rel: 'noopener', class: 'mono sm', style: 'word-break:break-all' }, s.tx_envio)) : null,
          s.tx_recebido ? h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, (s.status === 'reembolsado' ? tt('app_devolucao', 'Devolução ({m})', { m: s.de }) : tt('app_entrada_destino', 'Entrada no destino ({m})', { m: s.para }))),
            h('a', { href: s.tx_recebido_link, target: '_blank', rel: 'noopener', class: 'mono sm', style: 'word-break:break-all' }, s.tx_recebido)) : null,
          s.tx_repasse ? h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, tt('app_ts_envio_eth', 'Envio à carteira de saída ETH')),
            h('a', { href: s.tx_repasse_link, target: '_blank', rel: 'noopener', class: 'mono sm', style: 'word-break:break-all' }, s.tx_repasse)) : null) : null,
        s.link ? h('a', { href: s.link, target: '_blank', rel: 'noopener', class: 'btn ghost' }, tt('app_ver_thor', 'Ver na THORChain')) : null);
      mostrar();
      if (final) stopTimer();
    } catch (e) { fill(corpo, h('div', { class: 'err' }, e.message)); stopTimer(); }
  }
  let fim = null, inicio = null, relogio = null, tick = 0;
  function mostrar() {
    if (!relogio) return;
    if (fim) relogio.textContent = tt('app_faltam', 'Faltam ≈ {t}', { t: mmss((fim - Date.now()) / 1000) });
    else if (inicio) relogio.textContent = tt('app_em_andamento', 'Em andamento há {t}', { t: mmss((Date.now() - inicio) / 1000) });
  }
  atualizar(); timer = setInterval(() => { tick++; mostrar(); if (tick % 15 === 0) atualizar(); }, 1000);
}

/* ================= PAGAR: transferência para qualquer endereço (BTC, BCH, ETH, USDC na Ethereum) =================
 * 1) destino por QR (câmera), colar ou digitar; 2) o servidor lê a moeda, o endereço e o valor;
 * 3) o app mostra as opções com os saldos da conta (direto na mesma moeda ou convertendo pela THORChain);
 * 4) a pessoa escolhe a origem e confirma com a digital; 5) acompanhamento com os TXIDs. */
const PAG_FINAIS = ['confirmado', 'erro', 'reembolsado'];
const NOME_REDE = { BTC: 'Bitcoin', BCH: 'Bitcoin Cash', ETH: 'Ethereum (ETH)', get USDC() { return tt('app_p_usdc_rede', 'USDC (rede Ethereum)'); } };
const tempoTxt = s => s == null ? '' : (s < 3600 ? '~' + Math.max(1, Math.round(s / 60)) + ' min' : '~' + (Math.round(s / 360) / 10).toString().replace('.', DEC()) + ' h');
// Endereço completo com o começo e o fim em destaque (é o que a pessoa deve conferir)
function enderecoForte(a) {
  a = String(a || ''); const pre = a.startsWith('bitcoincash:') ? 'bitcoincash:' : ''; const b = a.slice(pre.length);
  return h('span', { class: 'mono sm', style: 'word-break:break-all' }, pre, h('b', { style: 'color:var(--acc)' }, b.slice(0, 6)), b.slice(6, -6), h('b', { style: 'color:var(--acc)' }, b.slice(-6)));
}
function pagPill(p) {
  if (!PAG_FINAIS.includes(p.status)) return h('span', { class: 'pill wait' }, ampulheta(), tt('app_pst_' + p.status, p.situacao));
  return h('span', { class: 'pill ' + (p.status === 'confirmado' ? 'ok' : 'off'), style: p.status !== 'confirmado' ? 'color:var(--bad)' : '' }, tt('app_pst_' + p.status, p.situacao));
}
function listaPagamentos(box) {
  api('pagamentos_lista').then(r => {
    box.replaceChildren(...(r.pagamentos.length ? r.pagamentos.map(p => h('a', { href: '#pagamento/' + p.id, class: 'card', style: 'text-decoration:none;color:inherit;gap:4px' },
      h('div', { class: 'row' }, h('b', { class: 'mono' }, p.valor + ' ' + p.destino_ativo), pagPill(p)),
      h('div', { class: 'mut xs' }, brl(p.valor_brl) + ' · ' + tt('app_p_para_de', 'para {d} · de {o}', { d: p.destino, o: p.origem_ativo }) + (p.referencia ? ' · ' + p.referencia : '')))) : [h('div', { class: 'mut sm' }, tt('app_p_nenhum', 'Nenhum pagamento ainda.'))]));
  }).catch(e => { box.replaceChildren(h('div', { class: 'mut sm' }, e.message)); });
}
// ---- Leitura de QR: leitor nativo do navegador quando existe (Android/Chrome) ou o leitor próprio (qr_leitor.js),
//      que roda em segundo plano (Web Worker) para não travar a tela. Nenhuma biblioteca de fora.
let QRW = null, QRID = 0; const QRPEND = new Map();
function qrWorker() {
  if (!QRW) {
    QRW = new Worker('qr_leitor.js?v=20261115-1');
    QRW.onmessage = e => { const f = QRPEND.get(e.data.id); if (f) { QRPEND.delete(e.data.id); f(e.data.txt); } };
    QRW.onerror = () => { for (const f of QRPEND.values()) f(null); QRPEND.clear(); QRW = null; };
  }
  return QRW;
}
function qrDecodificar(img, rapido) {
  return new Promise(res => { const id = ++QRID; QRPEND.set(id, res); qrWorker().postMessage({ id, w: img.width, h: img.height, buf: img.data.buffer, rapido }, [img.data.buffer]); });
}
async function qrNativo() {
  try { if (!('BarcodeDetector' in window)) return null; const f = await BarcodeDetector.getSupportedFormats(); return f.includes('qr_code') ? new BarcodeDetector({ formats: ['qr_code'] }) : null; } catch (e) { return null; }
}
function qrQuadro(fonte, lw, lh, max) {
  const esc = Math.min(1, max / Math.max(lw, lh)), w = Math.max(1, Math.round(lw * esc)), hh = Math.max(1, Math.round(lh * esc));
  const c = document.createElement('canvas'); c.width = w; c.height = hh;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(fonte, 0, 0, w, hh);
  return g.getImageData(0, 0, w, hh);
}
// Foto (câmera do sistema ou galeria): lê com o leitor completo
async function lerQRFoto(arquivo) {
  const bmp = await createImageBitmap(arquivo);
  try {
    const nat = await qrNativo();
    if (nat) { try { const c = await nat.detect(bmp); if (c && c.length && c[0].rawValue) return c[0].rawValue; } catch (e) {} }
    for (const max of [1200, 800, 1800]) { const txt = await qrDecodificar(qrQuadro(bmp, bmp.width, bmp.height, max), false); if (txt) return txt; }
    return null;
  } finally { try { bmp.close(); } catch (e) {} }
}
// Câmera ao vivo
function lerQR(onLido, aoFalhar) {
  if (!navigator.mediaDevices?.getUserMedia) { aoFalhar(tt('app_p_cam_sem', 'Este navegador não libera a câmera para o app. Use "Foto do QR".')); return; }
  const video = h('video', { playsinline: true, muted: true, autoplay: true, style: 'width:100%;border-radius:12px;background:#000;aspect-ratio:1/1;object-fit:cover' });
  const mira = h('div', { 'aria-hidden': 'true', style: 'position:absolute;inset:18%;border:3px solid var(--acc);border-radius:14px;box-shadow:0 0 0 999px rgba(0,0,0,.25);pointer-events:none' });
  const msg = h('div', { class: 'mut sm', style: 'text-align:center' }, tt('app_p_aponte', 'Aponte para o QR code do pagamento.'));
  let stream = null, vivo = true;
  const fechar = () => { vivo = false; try { stream && stream.getTracks().forEach(t => t.stop()); } catch (e) {} modal.remove(); };
  const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('app_p_ler_qr', 'Ler QR code') },
    h('div', { class: 'sheet' }, h('h1', {}, tt('app_p_ler_qr', 'Ler QR code')), h('div', { style: 'position:relative;overflow:hidden;border-radius:12px' }, video, mira), msg,
      h('button', { class: 'btn ghost', type: 'button', onclick: fechar }, tt('cancelar_btn', 'Cancelar'))));
  document.body.append(modal);
  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      if (!vivo) { stream.getTracks().forEach(t => t.stop()); return; }
      video.srcObject = stream; await video.play();
      const nat = await qrNativo(); let n = 0;
      while (vivo) {
        let txt = null;
        if (video.readyState >= 2 && video.videoWidth) {
          n++;
          if (nat) { try { const c = await nat.detect(video); if (c && c.length) txt = c[0].rawValue; } catch (e) {} }
          else { const completo = n % 4 === 0; txt = await qrDecodificar(qrQuadro(video, video.videoWidth, video.videoHeight, completo ? 960 : 640), !completo); }
        }
        if (txt && vivo) { fechar(); try { navigator.vibrate && navigator.vibrate(60); } catch (e) {} onLido(txt); return; }
        await new Promise(r => setTimeout(r, nat ? 250 : 60));
      }
    } catch (e) {
      msg.className = 'err';
      msg.textContent = e.name === 'NotAllowedError' ? tt('app_p_cam_bloq', 'A câmera foi bloqueada. Permita o uso da câmera para o app ou use "Foto do QR".') : tt('app_p_cam_erro', 'Não foi possível abrir a câmera ({e}). Use "Foto do QR".', { e: e.message });
    }
  })();
}
function telaPagar() {
  const S = { lido: null, ops: null, escolhida: null, seq: 0, tipo: 'brl', ativo: null };
  const campo = h('textarea', { rows: 3, placeholder: tt('app_p_cole', 'Cole aqui o endereço ou o link de pagamento (bitcoin:…, bitcoincash:…, ethereum:… ou 0x…)'), autocomplete: 'off', spellcheck: 'false',
    style: 'width:100%;box-sizing:border-box;padding:12px;border-radius:12px;background:var(--bg2);color:var(--tx);border:1px solid var(--line2);font-family:inherit;font-size:14px;resize:vertical' });
  const btQR = h('button', { class: 'btn', type: 'button', style: 'flex:1;height:46px;font-size:15px' }, tt('app_p_btn_qr', '📷 Ler QR code'));
  const arqFoto = h('input', { type: 'file', accept: 'image/*', style: 'display:none' });
  const btFoto = h('button', { class: 'btn ghost', type: 'button', style: 'flex:1' }, tt('app_p_btn_foto', '🖼️ Foto do QR'));
  const btColar = h('button', { class: 'btn ghost', type: 'button', style: 'flex:1' }, tt('app_p_colar', 'Colar'));
  const lido = h('div', { class: 'col', style: 'gap:10px' });
  const opcoes = h('div', { class: 'col', style: 'gap:10px' });
  const erro = h('div', { class: 'err', role: 'alert' });
  const btn = h('button', { class: 'btn', type: 'button', style: 'display:none' }, tt('app_confirmar_digital', 'Confirmar com a digital'));
  const recentes = h('div', { class: 'col' }, carregando());
  const valorIn = h('input', { inputmode: 'decimal', placeholder: '0' + DEC() + '00', autocomplete: 'off',
    style: 'flex:1;min-width:0;height:46px;padding:0 12px;border-radius:12px;background:var(--bg2);color:var(--tx);border:1px solid var(--line2);font-size:18px' });
  const tipoBt = h('button', { class: 'btn ghost', type: 'button', style: 'width:96px' }, 'R$');
  const pedido = () => {
    const p = { destino: campo.value.trim() };
    if (S.ativo) p.ativo = S.ativo;
    if (S.lido && !S.lido.travado) { p.valor = valorIn.value.trim(); p.tipo = S.tipo; }
    return p;
  };
  let deb = null;
  const agendar = (ms) => { clearTimeout(deb); deb = setTimeout(ler, ms ?? 500); };
  campo.addEventListener('input', () => { S.ativo = null; agendar(); });
  valorIn.addEventListener('input', () => { clearTimeout(deb); deb = setTimeout(cotar, 700); });
  tipoBt.addEventListener('click', () => { S.tipo = S.tipo === 'brl' ? 'cripto' : 'brl'; tipoBt.textContent = S.tipo === 'brl' ? 'R$' : (S.lido?.ativo || tt('app_p_moeda', 'moeda')); valorIn.value = ''; limparOpcoes(); });
  btQR.addEventListener('click', () => { erro.textContent = ''; lerQR(v => { campo.value = v; S.ativo = null; ler(); }, m => { erro.textContent = m; }); });
  btFoto.addEventListener('click', () => { erro.textContent = ''; arqFoto.value = ''; arqFoto.click(); });
  arqFoto.addEventListener('change', async () => {
    const f = arqFoto.files && arqFoto.files[0]; if (!f) return;
    comAmpulheta(btFoto, tt('app_p_lendo_foto', 'Lendo a foto…')); btFoto.disabled = true;
    try { const v = await lerQRFoto(f); if (v) { campo.value = v; S.ativo = null; ler(); } else erro.textContent = tt('app_p_foto_sem_qr', 'Não encontrei um QR code legível nesta foto. Tente mais perto, com o QR inteiro e boa luz.'); }
    catch (e) { erro.textContent = tt('app_p_foto_erro', 'Não consegui abrir a foto ({e}).', { e: e.message }); }
    finally { btFoto.textContent = tt('app_p_btn_foto', '🖼️ Foto do QR'); btFoto.disabled = false; }
  });
  btColar.addEventListener('click', async () => { try { campo.value = (await navigator.clipboard.readText()).trim(); S.ativo = null; ler(); } catch (e) { erro.textContent = tt('app_p_colar_erro', 'Não consegui ler a área de transferência. Toque e segure no campo para colar.'); } });
  function limparOpcoes() { S.ops = null; S.escolhida = null; opcoes.replaceChildren(); btn.style.display = 'none'; }
  async function ler() {
    const mySeq = ++S.seq; erro.textContent = ''; limparOpcoes();
    if (!campo.value.trim()) { lido.replaceChildren(); S.lido = null; return; }
    lido.replaceChildren(esperando(tt('app_p_lendo', 'Lendo o código…'), tt('app_p_conferindo', 'Conferindo a moeda, o endereço e o valor.')));
    try {
      const r = await api('pagar_ler', pedido());
      if (mySeq !== S.seq) return;
      S.lido = r.lido; desenharLido(r);
      if (r.lido.ativo && r.lido.valor != null) cotar();
    } catch (e) { if (mySeq !== S.seq) return; S.lido = null; lido.replaceChildren(h('div', { class: 'err', style: 'margin:0' }, e.message)); }
  }
  function desenharLido(r) {
    const l = r.lido;
    const partes = [];
    if (l.precisa_ativo) {
      partes.push(h('div', { class: 'card', style: 'gap:8px' }, h('b', {}, tt('app_p_eth_oque', 'Esse endereço da rede Ethereum vai receber o quê?')),
        h('div', { class: 'row', style: 'gap:8px' }, ...l.escolher.map(a => h('button', { class: 'btn ghost', type: 'button', style: 'flex:1', onclick: () => { S.ativo = a; ler(); } }, a === 'USDC' ? tt('app_usdc_digital', 'USDC (dólar digital)') : 'ETH'))),
        h('div', { class: 'mut xs' }, tt('app_p_confira_moeda', 'Confira com quem vai receber. Mandar a moeda errada pode fazer o valor se perder.'))));
      lido.replaceChildren(...partes); return;
    }
    partes.push(h('div', { class: 'card', style: 'gap:6px' },
      h('div', { class: 'row' }, h('b', {}, tt('app_destino', 'Destino') + ' · ' + (NOME_REDE[l.ativo] || l.ativo)), l.novo_destino ? h('span', { class: 'pill off', style: 'color:var(--warn,#fcd34d)' }, tt('app_p_primeira', 'primeira vez')) : h('span', { class: 'pill ok' }, tt('app_p_ja_usado', 'já usado'))),
      enderecoForte(l.endereco),
      l.referencia ? h('div', { class: 'mut xs' }, tt('app_p_referencia', 'Referência:') + ' ' + l.referencia) : null,
      l.novo_destino ? h('div', { class: 'mut xs' }, tt('app_p_primeiro_pag', 'Primeiro pagamento para este endereço: confira os caracteres em destaque com quem vai receber.')) : null));
    if (l.travado) {
      partes.push(h('div', { class: 'card', style: 'gap:4px' }, h('span', { class: 'mut sm' }, tt('app_p_valor_qr', 'Valor do pagamento (definido no QR code)')),
        h('b', { style: 'font-size:22px' }, l.valor_txt.replace('.', DEC()) + ' ' + l.ativo), h('span', { class: 'mut sm' }, '≈ ' + brl(l.valor_brl))));
    } else {
      tipoBt.textContent = S.tipo === 'brl' ? 'R$' : l.ativo;
      partes.push(h('div', { class: 'card', style: 'gap:8px' }, h('span', { class: 'mut sm' }, tt('app_p_quanto', 'Quanto o destino deve receber?')),
        h('div', { class: 'row', style: 'gap:8px' }, valorIn, tipoBt),
        l.valor != null ? h('span', { class: 'mut sm' }, '= ' + l.valor_txt.replace('.', DEC()) + ' ' + l.ativo + ' ≈ ' + brl(l.valor_brl)) : h('span', { class: 'mut xs' }, tt('app_p_toque_em', 'Toque em "{b}" para digitar em {m}.', { b: tipoBt.textContent, m: S.tipo === 'brl' ? l.ativo : tt('app_p_reais', 'reais') }))));
    }
    lido.replaceChildren(...partes);
  }
  async function cotar() {
    const mySeq = ++S.seq; erro.textContent = ''; limparOpcoes();
    if (!S.lido || (!S.lido.travado && !valorIn.value.trim())) return;
    opcoes.replaceChildren(esperando(tt('app_p_montando', 'Montando as opções…'), tt('app_p_montando_sub', 'Conferindo os seus saldos e, quando precisa converter, cotando na THORChain. Pode levar alguns segundos.')));
    try {
      const r = await api('pagar_opcoes', pedido());
      if (mySeq !== S.seq) return;
      if (!S.lido.travado) { S.lido = r.lido; desenharLido({ lido: r.lido }); }
      S.ops = r.opcoes; desenharOpcoes(r);
    } catch (e) { if (mySeq !== S.seq) return; opcoes.replaceChildren(h('div', { class: 'err', style: 'margin:0' }, e.message)); }
  }
  function desenharOpcoes(r) {
    const l = r.lido, lim = r.limites; const itens = [];
    if (r.acima_unit || r.acima_dia) itens.push(h('div', { class: 'warn' }, r.acima_unit
      ? tt('app_p_acima_unit', 'Este valor passa do seu limite por pagamento ({v}). Para aumentar, use o site, em ⚙ Configuração (o aumento vale 24 h depois).', { v: brl(lim.por_pagamento) })
      : tt('app_p_acima_dia', 'Este valor passa do que resta do seu limite de 24 h ({v} de {t}). Você pode alterar no site, em ⚙ Configuração.', { v: brl(lim.disponivel_24h), t: brl(lim.por_dia) })));
    itens.push(h('div', { class: 'row' }, h('b', {}, tt('app_p_de_qual', 'De qual saldo vai sair?')), h('span', { class: 'mut xs' }, tt('app_p_limite', 'limite: {v} nas próximas 24 h', { v: brl(lim.disponivel_24h) }))));
    for (const o of r.opcoes) {
      const cartao = h('button', { type: 'button', class: 'card', disabled: !o.disponivel || r.acima_unit || r.acima_dia,
        style: 'text-align:left;gap:4px;font:inherit;color:inherit;cursor:pointer;' + (o.disponivel ? '' : 'opacity:.55;cursor:default') },
        h('div', { class: 'row' }, h('b', {}, tt('app_p_pagar_com', 'Pagar com {m}', { m: o.origem })), o.selo ? h('span', { class: 'pill ok' }, o.selo) : null),
        h('span', { class: 'mut xs' }, tt('app_p_saldo', 'Saldo: {v}', { v: o.saldo.replace('.', DEC()) + ' ' + o.origem + ' (' + brl(o.saldo_brl) + ')' })),
        o.disponivel ? [
          h('div', { class: 'sum' }, h('span', { class: 'mut' }, tt('app_voce_paga', 'Você paga')), h('b', {}, brl(o.total_brl), h('span', { class: 'mut xs', style: 'display:block;font-weight:400' }, o.paga.replace('.', DEC()) + ' ' + o.origem + ' + ' + tt('app_p_taxa_rede', 'taxa de rede') + ' ' + o.taxa_rede.replace('.', DEC())))),
          h('div', { class: 'sum' }, h('span', { class: 'mut' }, tt('app_custo', 'Custo')), h('b', {}, brl(o.custo_brl))),
          h('div', { class: 'mut xs' }, o.modo === 'direto' ? tt('app_p_direto', 'Envio direto do valor exato · {t} até confirmar', { t: tempoTxt(o.tempo_s) })
            : tt('app_p_converte', 'Converte pela THORChain e entrega no destino · {t} · destino recebe ≈ {r}, nunca menos que {m}', { t: tempoTxt(o.tempo_s), r: o.recebe.replace('.', DEC()) + ' ' + l.ativo + (o.folga_pct > 0 ? ' (+' + pct(o.folga_pct) + ')' : ''), m: o.minimo.replace('.', DEC()) }))
        ] : h('div', { class: 'mut xs' }, o.motivo || tt('app_p_indisponivel', 'Indisponível.')));
      if (o.disponivel) cartao.addEventListener('click', () => {
        S.escolhida = o.origem; opcoes.querySelectorAll('.card').forEach(c => { c.style.borderColor = ''; c.style.boxShadow = ''; });
        cartao.style.borderColor = 'var(--acc)'; cartao.style.boxShadow = '0 0 0 1px var(--acc)';
        btn.style.display = ''; btn.disabled = false; btn.textContent = tt('app_p_pagar_com_digital', 'Pagar com {m} · confirmar com a digital', { m: o.origem });
      });
      itens.push(cartao);
    }
    if (!r.opcoes.some(o => o.disponivel)) itens.push(h('div', { class: 'warn' }, tt('app_p_sem_saldo', 'Nenhum saldo da sua conta pode pagar este valor agora.')));
    else if (r.opcoes.some(o => o.disponivel && o.modo !== 'direto')) itens.push(h('div', { class: 'mut xs' }, tt('app_p_folga', 'Na conversão o destino pode receber um pouco a mais (até 2%): é a margem que garante que nunca chegue menos que o pedido. Se o preço piorar além disso, a THORChain devolve o valor para a sua conta.')));
    opcoes.replaceChildren(...itens);
  }
  btn.addEventListener('click', async () => {
    if (!S.escolhida) return;
    erro.textContent = ''; btn.disabled = true; comAmpulheta(btn, tt('app_preparando', 'Preparando…'));
    const volta = () => { btn.textContent = tt('app_p_pagar_com_digital', 'Pagar com {m} · confirmar com a digital', { m: S.escolhida }); };
    try {
      const r = await api('resumo');
      if (!r.passkeys) { const ok = await cadastrarDigital(); if (!ok) { volta(); btn.disabled = false; return; } }
      comAmpulheta(btn, tt('app_p_conferindo_taxas', 'Conferindo de novo valores e taxas…'));
      const d = await api('pagar_desafio', { ...pedido(), origem: S.escolhida });
      volta(); abrir(d);
    } catch (e) { volta(); erro.textContent = e.message; btn.disabled = false; }
  });
  function abrir(d) {
    const o = d.opcao, l = d.lido;
    const msg = h('div', { class: 'err' }), usar = h('button', { class: 'btn', type: 'button' }, tt('app_usar_digital', 'Usar a digital'));
    const fechar = () => { modal.remove(); btn.disabled = false; };
    usar.addEventListener('click', async () => {
      usar.disabled = true; msg.textContent = ''; comAmpulheta(usar, tt('app_aguardando_digital', 'Aguardando a digital…'));
      try {
        const cred = await navigator.credentials.get({ publicKey: { challenge: b64uToBuf(d.challenge), rpId: d.rpId, timeout: 60000, userVerification: 'required',
          allowCredentials: d.allowCredentials.map(c => ({ type: 'public-key', id: b64uToBuf(c.id) })) } });
        const a = cred.response; comAmpulheta(usar, tt('app_p_enviando', 'Enviando o pagamento…'));
        const r = await api('pagar_confirmar', { challenge: d.challenge, assertion: { id: cred.id, clientDataJSON: bufToB64u(a.clientDataJSON), authenticatorData: bufToB64u(a.authenticatorData), signature: bufToB64u(a.signature) } });
        modal.remove(); location.hash = '#pagamento/' + r.id;
      } catch (e) { msg.textContent = e.name === 'NotAllowedError' ? tt('app_conf_cancelada', 'Confirmação cancelada ou expirada.') : e.message; usar.textContent = tt('app_usar_digital', 'Usar a digital'); usar.disabled = false; }
    });
    const modal = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': tt('app_p_confirmar', 'Confirmar pagamento') },
      h('div', { class: 'sheet' }, h('h1', {}, tt('app_p_confirmar', 'Confirmar pagamento')),
        h('div', { class: 'sum', style: 'font-size:16px;font-weight:600' }, h('span', {}, tt('app_p_destino_recebe', 'Destino recebe')), h('b', { style: 'color:var(--acc)' }, l.valor_txt.replace('.', DEC()) + ' ' + l.ativo, h('span', { class: 'mut xs', style: 'display:block;font-weight:400' }, '≈ ' + brl(l.valor_brl) + (o.modo !== 'direto' ? ' (' + tt('app_p_no_minimo', 'no mínimo') + ')' : '')))),
        h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, tt('app_p_para', 'Para')), enderecoForte(l.endereco)),
        linhaF(tt('app_voce_paga', 'Você paga'), brl(o.total_brl), o.paga.replace('.', DEC()) + ' ' + o.origem + ' + ' + tt('app_taxa_min', 'taxa') + ' ' + o.taxa_rede.replace('.', DEC()) + ' ' + o.origem),
        linha(tt('app_custo', 'Custo'), brl(o.custo_brl)),
        linha(tt('app_tempo_estimado', 'Tempo estimado'), tempoTxt(o.tempo_s)),
        h('div', { class: 'mut xs' }, (o.modo === 'direto' ? tt('app_p_nota_direto', 'O valor exato vai direto para o endereço acima.') + ' ' : tt('app_p_nota_thor', 'A THORChain converte e entrega no endereço acima; se o preço piorar além do mínimo, devolve o valor para a sua conta (menos as taxas de rede).') + ' ') + tt('app_p_irreversivel', 'Pagamento em cripto não pode ser desfeito: confira o destino.')),
        msg, usar, h('button', { class: 'btn ghost', type: 'button', onclick: fechar }, tt('cancelar_btn', 'Cancelar'))));
    document.body.append(modal);
  }
  shell('pagar', h('h1', {}, tt('app_nav_pagar', 'Pagar')),
    h('p', { class: 'mut sm' }, tt('app_p_intro', 'Pague qualquer pessoa ou fornecedor que aceite Bitcoin, Bitcoin Cash, ETH ou USDC (rede Ethereum). O app mostra de qual saldo sai mais barato.')),
    campo, h('div', { class: 'row', style: 'gap:8px' }, btQR, btFoto, btColar), arqFoto, lido, opcoes, erro, btn,
    h('h2', { style: 'font-size:15px;margin:12px 0 0' }, tt('app_p_ultimos', 'Últimos pagamentos')), recentes);
  listaPagamentos(recentes);
}
function telaPagamento(id) {
  const corpo = h('div', { class: 'col' }, carregando());
  shell('pagar', h('a', { href: '#pagar', class: 'mut sm', style: 'text-decoration:none' }, '‹ ' + tt('app_nav_pagar', 'Pagar')), h('h1', {}, tt('app_pg_titulo', 'Pagamento #{id}', { id })), corpo);
  let inicio = null, fim = null, relogio = null, tick = 0;
  async function atualizar() {
    try {
      const { pagamento: p } = await api('pagar_status', { id: Number(id) });
      const e = p.etapas || {}; const direto = p.modo === 'direto';
      const passos = direto
        ? [[tt('app_pg_registrado', 'Pagamento registrado'), true], [tt('app_pg_enviado_rede', 'Enviado à rede {r}', { r: NOME_REDE[p.origem_ativo] || p.origem_ativo }), !!p.tx_envio], [tt('app_pg_confirmado_rede', 'Confirmado na rede'), p.status === 'confirmado']]
        : [[tt('app_pg_registrado', 'Pagamento registrado'), true], [tt('app_enviado_thor', 'Enviado à THORChain'), !!p.tx_envio], [tt('app_deposito_confirmado2', 'Depósito confirmado'), !!e.confirmado], [tt('app_pg_conversao', 'Conversão feita'), !!e.trocado], [tt('app_pg_entregue', 'Entregue no destino'), p.status === 'confirmado']];
      const final = PAG_FINAIS.includes(p.status), atual = final ? -1 : passos.findIndex(([, ok]) => !ok);
      inicio = Date.parse(String(p.criado_em).replace(' ', 'T') + 'Z'); fim = p.faltam_seg != null ? Date.now() + p.faltam_seg * 1000 : null;
      relogio = final ? null : h('span', { class: 'contador' }, '');
      if (p.status === 'confirmado') avisarConfirmacao('pag' + p.id, tt('app_pg_confirmado', 'Pagamento confirmado: {v}', { v: p.valor + ' ' + p.destino_ativo }));
      fill(corpo,
        h('div', { class: 'card', style: 'gap:6px' }, h('div', { class: 'row' }, h('b', { class: 'mono' }, p.valor + ' ' + p.destino_ativo), pagPill(p)),
          h('div', { class: 'mut sm' }, '≈ ' + brl(p.valor_brl) + ' · ' + tt('app_pg_pago_com', 'pago com {m}', { m: p.origem_ativo }) + (p.pago ? ' (' + p.pago + ' + ' + tt('app_taxa_min', 'taxa') + ' ' + p.taxa_rede + ')' : '')),
          h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut xs' }, tt('app_destino', 'Destino')), enderecoForte(p.destino_completo)),
          p.referencia ? h('div', { class: 'mut xs' }, tt('app_p_referencia', 'Referência:') + ' ' + p.referencia) : null),
        relogio ? h('div', { class: 'card relogio-card' }, h('span', { class: 'giro' }), h('div', { class: 'col', style: 'gap:0' }, relogio, h('span', { class: 'mut xs' }, tt('app_atualiza_15s', 'atualiza sozinho a cada 15 s')))) : null,
        h('div', { class: 'steps' }, ...passos.map(([t, ok], i) => i === atual
          ? h('div', { class: 'step agora' }, h('span', { class: 'dot wait' }, ampulheta()), t, h('span', { class: 'pill wait', style: 'margin-left:auto' }, tt('app_pendente_pill', 'Pendente')))
          : h('div', { class: 'step' + (ok ? '' : ' todo') }, h('span', { class: 'dot' + (ok ? ' ok' : '') }, ok ? '✓' : ''), t))),
        p.erro ? h('div', { class: 'warn' }, p.erro) : null,
        p.status === 'reembolsado' ? h('div', { class: 'warn' }, tt('app_pg_devolveu', 'O preço mudou além do mínimo garantido: a THORChain não pagou e devolveu o valor para a sua conta (menos as taxas de rede). O destino não recebeu.')) : null,
        p.tx_envio || p.tx_entrega ? h('div', { class: 'card', style: 'gap:8px' },
          p.tx_envio ? h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, tt('app_saida_conta', 'Saída da sua conta ({m})', { m: p.origem_ativo }) + (direto && p.confirmacoes != null ? ' · ' + tt('app_pg_n_conf', '{n} confirmação(ões)', { n: p.confirmacoes }) : '')),
            h('a', { href: p.tx_envio_link, target: '_blank', rel: 'noopener', class: 'mono sm', style: 'word-break:break-all' }, p.tx_envio)) : null,
          p.tx_entrega ? h('div', { class: 'col', style: 'gap:2px' }, h('span', { class: 'mut sm' }, p.status === 'reembolsado' ? tt('app_devolucao', 'Devolução ({m})', { m: p.origem_ativo }) : tt('app_entrada_destino', 'Entrada no destino ({m})', { m: p.destino_ativo })),
            h('a', { href: p.tx_entrega_link, target: '_blank', rel: 'noopener', class: 'mono sm', style: 'word-break:break-all' }, p.tx_entrega)) : null,
          h('button', { class: 'btn ghost', type: 'button', onclick: async ev => { try { await navigator.clipboard.writeText(p.tx_entrega || p.tx_envio); ev.target.textContent = tt('app_copiado', 'Copiado!'); } catch (x) {} } }, tt('app_pg_copiar', 'Copiar TXID (comprovante)'))) : null,
        p.link_thor ? h('a', { href: p.link_thor, target: '_blank', rel: 'noopener', class: 'btn ghost' }, tt('app_ver_thor', 'Ver na THORChain')) : null,
        h('a', { class: 'btn', href: '#pagar' }, tt('app_pg_novo', 'Novo pagamento')));
      mostrar();
      if (final) stopTimer();
    } catch (x) { fill(corpo, h('div', { class: 'err' }, x.message)); stopTimer(); }
  }
  function mostrar() {
    if (!relogio) return;
    if (fim) relogio.textContent = tt('app_faltam', 'Faltam ≈ {t}', { t: mmss((fim - Date.now()) / 1000) });
    else if (inicio) relogio.textContent = tt('app_em_andamento', 'Em andamento há {t}', { t: mmss((Date.now() - inicio) / 1000) });
  }
  atualizar(); timer = setInterval(() => { tick++; mostrar(); if (tick % 15 === 0) atualizar(); }, 1000);
}

/* ---------- roteador ---------- */
function render() {
  if (!SID) { telaLogin(); return; }
  const hsh = (location.hash || '#inicio').slice(1);
  if (hsh !== 'vender') SUG = null;           // a sugestao so vale enquanto voce esta na tela de venda que ela abriu
  if (hsh === 'sacar' || hsh.startsWith('sacar/')) { const m = (hsh.slice(6) || moedaSaqueLembrada()).toUpperCase(); if (m === 'ETH') telaSacarEth(); else telaSacar(m); return; }
  if (hsh.startsWith('saque/')) { telaSaque(hsh.slice(6)); return; }
  if (hsh.startsWith('troca/')) { telaTrocaStatus(hsh.slice(6)); return; }
  if (hsh.startsWith('pagamento/')) { telaPagamento(hsh.slice(10)); return; }
  ({ inicio: telaInicio, robos: telaRobos, sacar: telaSacar, trocar: telaTrocar, vender: telaVender, comprar: telaComprar, sacareth: telaSacarEth, pagar: telaPagar }[hsh] || telaInicio)();
}
window.addEventListener('hashchange', render);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js?v=20261029-1').catch(() => {});
{ const tinha = Object.keys(TXT).length > 0;   // com textos guardados abre na hora; sem eles, redesenha quando chegarem
  carregarTextos(IDIOMA).then(ok => { if (ok && !tinha && IDIOMA !== 'pt-BR') render(); }); }
render();
