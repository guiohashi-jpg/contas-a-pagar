/* Contas a Pagar — app para iPhone (web app instalável). Dados ficam só neste aparelho (IndexedDB). */
{
'use strict';

/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const NUM = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = c => BRL.format((c || 0) / 100);
const sum = arr => arr.reduce((a, b) => a + (b.valor || 0), 0);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n, dia) => {
  const d = parse(s), dd = dia || d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const ult = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(dd, ult));
  return iso(t);
};
const diff = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
const WD = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const WDL = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const ddmm = s => { const d = parse(s); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`; };
const ddmmyy = s => `${ddmm(s)}/${s.slice(0, 4)}`;
const curto = s => `${WD[parse(s).getDay()]}, ${ddmm(s)}`;
const mesNome = k => MES[Number(k.slice(5, 7)) - 1];
const mesAno = k => { const n = mesNome(k); return `${n[0].toUpperCase() + n.slice(1)} de ${k.slice(0, 4)}`; };
const fimSemana = s => addDays(s, 6 - parse(s).getDay()); // sábado

function relDia(s) {
  const d = diff(s, today());
  return d < -1 ? `há ${d * -1} dias` : d === -1 ? 'ontem' : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`;
}
function quando(b) {
  const t = today();
  if (b.pago) return { txt: `Paga em ${ddmm(b.pago.data)}`, cls: 'green' };
  const d = diff(b.venc, t);
  if (d < 0) return { txt: d === -1 ? 'Venceu ontem' : `Atrasada há ${-d} dias`, cls: 'red' };
  if (d === 0) return { txt: 'Vence hoje', cls: 'orange' };
  if (d === 1) return { txt: 'Vence amanhã', cls: 'orange' };
  if (d <= 2) return { txt: `Vence em ${d} dias`, cls: 'orange' };
  if (d <= 6) return { txt: `Vence ${WDL[parse(b.venc).getDay()]}`, cls: 'blue' };
  return { txt: `Vence em ${ddmm(b.venc)}`, cls: '' };
}

/* ================= ícones ================= */
const P = {
  tooth: 'M7 3C4.5 3 3 5 3 7.5c0 2 .8 3.4 1.5 5 .7 1.7.8 4 1.5 6.5.5 1.6 2 1.8 2.5.2l1-3.7c.4-1.3 2.6-1.3 3 0l1 3.7c.5 1.6 2 1.4 2.5-.2.7-2.5.8-4.8 1.5-6.5.7-1.6 1.5-3 1.5-5C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3M7.5 14h9',
  home: 'M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10',
  building: 'M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 7h3M8 11h3M8 15h3',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a6 6 0 0 0-4-5.6',
  receipt: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6M9 16h3',
  card: 'M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20M6 15h4',
  bank: 'M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18',
  wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z',
  cart: 'M3 4h2l2.5 11h11L21 7H6.5M9 20h.01M18 20h.01',
  dots: 'M6 12h.01M12 12h.01M18 12h.01',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
  list: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5',
  calendar: 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M8 2v4M16 2v4',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5',
  chart: 'M4 20V11M10 20V4M16 20v-7M22 20H2',
  sliders: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7',
  chevR: 'M9 6l6 6-6 6',
  chevL: 'M15 6l-6 6 6 6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  camera: 'M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  down: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  up: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
  warn: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 11v6M12 7h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  share: 'M12 3v13M7 8l5-5 5 5M5 12v8h14v-8',
  x: 'M6 6l12 12M18 6L6 18',
  sheet: 'M4 4h16v16H4zM4 9h16M4 14h16M10 4v16',
  sparkle: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6',
  pin: 'M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  face: 'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3M9 9v1M15 9v1M12 9v4h-1M9 16a4 4 0 0 0 6 0',
  barcode: 'M3 5v14M6 5v14M9 5v14M13 5v14M16 5v14M18 5v14M21 5v14',
  paste: 'M9 4h6v3H9zM8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2',
  textsize: 'M4 7V5h10v2M9 5v14M7 19h4M14 12v-1h7v1M17.5 11v8M16 19h3',
  pdf: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h6M9 17h6',
  arrowIn: 'M12 4v12M7 11l5 5 5-5M5 20h14',
};
const ic = (n, s = 22, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || P.tag}"/></svg>`;

/* ================= categorias ================= */
const CATS = [
  { id: 'material', nome: 'Material odontológico', cor: '#0a84ff', ic: 'tooth' },
  { id: 'lab', nome: 'Laboratório / prótese', cor: '#5e5ce6', ic: 'flask' },
  { id: 'aluguel', nome: 'Aluguel', cor: '#ff9f0a', ic: 'home' },
  { id: 'condominio', nome: 'Condomínio', cor: '#ac8e68', ic: 'building' },
  { id: 'energia', nome: 'Energia', cor: '#e6b800', ic: 'bolt' },
  { id: 'agua', nome: 'Água', cor: '#32ade6', ic: 'drop' },
  { id: 'internet', nome: 'Internet e telefone', cor: '#00a5c8', ic: 'wifi' },
  { id: 'funcionarios', nome: 'Funcionários', cor: '#30b050', ic: 'people' },
  { id: 'impostos', nome: 'Impostos e taxas', cor: '#ff453a', ic: 'receipt' },
  { id: 'cartao', nome: 'Cartão de crédito', cor: '#bf5af2', ic: 'card' },
  { id: 'emprestimo', nome: 'Empréstimo', cor: '#ff375f', ic: 'bank' },
  { id: 'manutencao', nome: 'Manutenção e equipamentos', cor: '#8e8e93', ic: 'wrench' },
  { id: 'mercado', nome: 'Mercado', cor: '#34a853', ic: 'cart' },
  { id: 'outros', nome: 'Outros', cor: '#636366', ic: 'dots' },
];
const EXTRA_CORES = ['#ff6482', '#40c8e0', '#a2845e', '#7d7aff', '#66d4cf', '#ff8c42'];
const cats = () => [...CATS.slice(0, -1), ...S.cfg.cats, CATS[CATS.length - 1]];
const cat = id => cats().find(c => c.id === id) || CATS[CATS.length - 1];
const catIco = (id, cls = '') => { const c = cat(id); return `<span class="ico ${cls}" style="background:${c.cor}">${ic(c.ic, cls === 'sm' ? 17 : 20)}</span>`; };
const ENT = {
  particular: { nome: 'Paciente particular', cor: '#30b050', ic: 'people' },
  convenio: { nome: 'Convênio', cor: '#0a84ff', ic: 'card' },
  outros: { nome: 'Outra entrada', cor: '#8e8e93', ic: 'arrowIn' },
};
const FORMAS = ['Pix', 'Boleto', 'Dinheiro', 'Cartão de débito', 'Cartão de crédito', 'Transferência', 'Débito automático'];
const titulo = b => b.desc || cat(b.cat).nome;

/* ================= banco de dados (IndexedDB) ================= */
const DB = {
  p: null,
  open() {
    return this.p ??= new Promise((res, rej) => {
      const r = indexedDB.open('contas-a-pagar', 2);
      r.onupgradeneeded = () => ['bills', 'recs', 'photos', 'kv', 'entradas'].forEach(n => r.result.objectStoreNames.contains(n) || r.result.createObjectStore(n, { keyPath: 'id' }));
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  },
  async run(store, mode, fn) {
    const d = await this.open();
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), out = fn(t.objectStore(store));
      t.oncomplete = () => res(out && 'result' in out ? out.result : out);
      t.onerror = t.onabort = () => rej(t.error);
    });
  },
  all: s => DB.run(s, 'readonly', o => o.getAll()),
  get: (s, id) => DB.run(s, 'readonly', o => o.get(id)),
  put: (s, ...vs) => DB.run(s, 'readwrite', o => { vs.flat().forEach(v => o.put(v)); }),
  del: (s, ...ids) => DB.run(s, 'readwrite', o => { ids.flat().forEach(id => o.delete(id)); }),
  clear: s => DB.run(s, 'readwrite', o => { o.clear(); }),
};

const S = {
  bills: [], recs: [], entradas: [], bioOk: false, tab: 'inicio', filtro: '', sel: null,
  cal: today().slice(0, 7), calDia: today(), rel: today().slice(0, 7),
  q: '', qModo: 'pend', locked: false,
  cfg: { id: 'cfg', pin: null, bio: null, fonte: 1, cats: [], locais: ['Consultório', 'Casa'], visto: false, backup: null, forma: 'Pix' },
};
const saveCfg = () => DB.put('kv', S.cfg);
async function saveBills(...bs) {
  bs = bs.flat();
  await DB.put('bills', bs);
  for (const b of bs) { const i = S.bills.findIndex(x => x.id === b.id); i < 0 ? S.bills.push(b) : (S.bills[i] = b); }
}
const fotosDe = b => [...(b.fotos || []), ...(b.pago?.comp || [])];
async function saveEnt(e) { await DB.put('entradas', e); const i = S.entradas.findIndex(x => x.id === e.id); i < 0 ? S.entradas.push(e) : (S.entradas[i] = e); }
async function delEnt(id) { await DB.del('entradas', id); S.entradas = S.entradas.filter(x => x.id !== id); }
async function delBills(ids) {
  ids = ids.flat();
  const gone = S.bills.filter(b => ids.includes(b.id));
  S.bills = S.bills.filter(b => !ids.includes(b.id));
  await DB.del('bills', ids);
  // apaga fotos que nenhuma outra conta usa
  const usadas = new Set(S.bills.flatMap(fotosDe));
  const orfas = [...new Set(gone.flatMap(fotosDe))].filter(f => !usadas.has(f));
  return { gone, orfas };
}
async function saveRec(r) { await DB.put('recs', r); const i = S.recs.findIndex(x => x.id === r.id); i < 0 ? S.recs.push(r) : (S.recs[i] = r); }

/* contas fixas: cria as contas do mês atual e do próximo */
async function gerarFixas() {
  const limite = addMonths(today().slice(0, 7) + '-01', 1).slice(0, 7);
  const novas = [];
  for (const r of S.recs) {
    if (r.parado) continue;
    let m = r.inicio;
    while (m <= limite) {
      if (!r.gerados.includes(m) && !(r.pulados || []).includes(m) && (!r.ate || m <= r.ate)) {
        const venc = addMonths(m + '-01', 0, r.dia);
        novas.push({ ...base(r), id: uid(), venc, rec: r.id, mes: m, pago: null, criado: Date.now() });
        r.gerados.push(m);
      }
      m = addMonths(m + '-01', 1).slice(0, 7);
    }
  }
  if (novas.length) { await saveBills(novas); await DB.put('recs', S.recs); }
}
const base = o => ({ valor: o.valor, cat: o.cat, local: o.local, desc: o.desc || '', nota: o.nota || '', codigo: o.codigo || '', obs: o.obs || '', fotos: [...(o.fotos || [])], exemplo: !!o.exemplo });

/* ================= componentes ================= */
const loc = () => S.cfg.locais;
const filtrar = bs => S.filtro ? bs.filter(b => b.local === S.filtro) : bs;
const sortVenc = (a, b) => a.venc.localeCompare(b.venc) || titulo(a).localeCompare(titulo(b));

function rowHTML(b, { sel = false, showDate = false } = {}) {
  const q = quando(b);
  const parc = b.parcelas > 1 ? ` · ${b.parcela}/${b.parcelas}` : b.rec ? ' · fixa' : '';
  const sub = [cat(b.cat).nome, loc().length > 1 ? b.local : ''].filter(Boolean).join(' · ') + parc;
  const circ = sel
    ? `<button class="pay ${S.sel?.has(b.id) ? 'on' : ''}" data-act="toggle" data-id="${b.id}" aria-label="Selecionar ${esc(titulo(b))}">${ic('check', 16, 3)}</button>`
    : b.pago
      ? `<span class="pay ok" aria-label="Paga">${ic('check', 16, 3)}</span>`
      : `<button class="pay" data-act="quickpay" data-id="${b.id}" aria-label="Pagar ${esc(titulo(b))}">${ic('check', 16, 3)}</button>`;
  return `<div class="row" data-act="open" data-id="${b.id}" role="button" tabindex="0">
    ${circ}${catIco(b.cat, 'sm')}
    <span class="mid"><span class="t">${esc(titulo(b))}</span><span class="s">${esc(sub)}</span></span>
    <span class="r"><span class="v">${money(b.pago ? b.pago.valor : b.valor)}</span>${showDate || b.pago ? `<span class="tag ${q.cls}">${esc(q.txt)}</span>` : (b.fotos?.length ? `<span class="s">${ic('camera', 14)}</span>` : '')}</span>
  </div>`;
}

function grupoPorDia(bs, sel, extra = '') {
  const dias = {};
  bs.forEach(b => (dias[b.venc] ??= []).push(b));
  return Object.keys(dias).sort().map(d => {
    const l = dias[d], q = quando(l[0]);
    const pagar = !sel && l.length > 1 && l.some(b => !b.pago) ? `<button class="link" data-act="paygroup" data-ids="${l.map(b => b.id).join(',')}">Pagar todas</button>` : '';
    return `<div class="grp"><span><b>${esc(curto(d))}</b> · <span class="${q.cls ? 'tag ' + q.cls : ''}">${esc(relDia(d))}</span></span><span>${pagar} <span class="gv">${money(sum(l))}</span></span></div>
    <div class="list">${l.sort(sortVenc).map(b => rowHTML(b, { sel })).join('')}</div>${extra}`;
  }).join('');
}

function filtroHTML() {
  if (loc().length < 2) return '';
  return `<div class="seg filter" role="tablist" aria-label="Filtrar por local">
    ${['', ...loc()].map(l => `<button role="tab" aria-selected="${S.filtro === l}" class="${S.filtro === l ? 'on' : ''}" data-act="filtro" data-v="${esc(l)}">${esc(l || 'Tudo')}</button>`).join('')}
  </div>`;
}

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;

/* ================= telas ================= */
function entRow(e) {
  const t = ENT[e.tipo] || ENT.outros;
  return `<button class="row" data-act="entrada" data-id="${e.id}"><span class="ico sm" style="background:${t.cor}">${ic(t.ic, 17)}</span>
    <span class="mid"><span class="t">${esc(e.desc || t.nome)}</span><span class="s">${esc([t.nome, ddmm(e.data), loc().length > 1 ? e.local : ''].filter(Boolean).join(' · '))}</span></span>
    <span class="r"><span class="v" style="color:var(--green)">+${money(e.valor)}</span><span class="tag ${e.recebido ? 'green' : 'blue'}">${e.recebido ? 'Recebido' : 'A receber'}</span></span></button>`;
}
function telaInicio() {
  const t = today(), sab = fimSemana(t), sab2 = addDays(sab, 7), mk = t.slice(0, 7);
  const bs = filtrar(S.bills), abertas = bs.filter(b => !b.pago).sort(sortVenc);
  const atras = abertas.filter(b => b.venc < t);
  const hoje = abertas.filter(b => b.venc === t);
  const sem = abertas.filter(b => b.venc > t && b.venc <= sab);
  const prox = abertas.filter(b => b.venc > sab && b.venc <= sab2);
  const depois = abertas.filter(b => b.venc > sab2);
  const mesAbertas = abertas.filter(b => b.venc.startsWith(mk));
  const pagasMes = bs.filter(b => b.pago && b.pago.data.startsWith(mk));
  const pagoMes = pagasMes.reduce((a, b) => a + b.pago.valor, 0);
  const totalMes = pagoMes + sum(mesAbertas);
  const logo = abertas.filter(b => b.venc >= t && diff(b.venc, t) <= 2);
  const sel = !!S.sel;
  const d = new Date();

  let hero;
  if (!S.bills.length) {
    hero = `<div class="hero blue">${ic('receipt', 150, 1.4).replace('<svg', '<svg class="deco"')}
      <div class="k">${ic('sparkle', 18)} Bem-vinda</div><div class="big" style="font-size:30px">Vamos começar?</div>
      <p>Toque no botão azul <b>+</b> para lançar a primeira conta. Pode tirar foto do boleto também.</p>
      <button class="hb" data-act="exemplos">${ic('sparkle', 18)} Ver com contas de exemplo</button></div>`;
  } else if (atras.length) {
    const velha = -diff(atras[0].venc, t);
    hero = `<div class="hero red">${ic('warn', 150, 1.4).replace('<svg', '<svg class="deco"')}
      <div class="k">${ic('warn', 18)} Em atraso</div><div class="big">${money(sum(atras))}</div>
      <p>${plural(atras.length, 'conta passou', 'contas passaram')} do vencimento${atras.length > 1 ? ` — a mais antiga há ${plural(velha, 'dia', 'dias')}` : ''}. Comece por ${atras.length > 1 ? 'elas' : 'ela'}.</p>
      <button class="hb" data-act="goto" data-v="sec-atras">Ver atrasadas ${ic('chevR', 16, 2.5)}</button></div>`;
  } else {
    const prox1 = abertas[0];
    hero = `<div class="hero green">${ic('check', 150, 1.4).replace('<svg', '<svg class="deco"')}
      <div class="k">${ic('check', 18, 2.5)} Tudo em dia</div><div class="big" style="font-size:32px">Nenhuma conta atrasada</div>
      <p>${prox1 ? `Próxima: <b>${esc(titulo(prox1))}</b>, ${money(prox1.valor)}, ${esc(quando(prox1).txt.toLowerCase())}.` : 'Não há contas pendentes. Toque em + para lançar uma nova.'}</p></div>`;
  }

  const stat = (k, cor, l, extra = '', go = '') => `<button class="stat" ${go ? `data-act="goto" data-v="${go}"` : 'data-act="none"'}><span class="k"><i style="background:${cor}"></i>${k}</span><span class="n">${money(sum(l) + (extra || 0))}</span><span class="c">${l.length ? plural(l.length, 'conta', 'contas') : 'nada'}</span></button>`;
  const pct = totalMes ? Math.round(pagoMes / totalMes * 100) : 0;
  const atrMes = sum(mesAbertas.filter(b => b.venc < t)), aPagar = sum(mesAbertas.filter(b => b.venc >= t));

  let instalar = '';
  if (isIOS && !standalone()) instalar = `<div class="install">${catIco('outros').replace(/background:[^"]+/, 'background:var(--blue)').replace(P.dots, P.down)}<span><b>Instale no iPhone</b>Toque em <span class="sh">${ic('share', 18)}</span> Compartilhar e depois em <b style="display:inline">Adicionar à Tela de Início</b>.</span></div>`;

  let avisos = '';
  if (logo.length) avisos += `<div class="note"><span class="ico" style="background:var(--orange)">${ic('bell', 18)}</span><span><b>${plural(logo.length, 'conta vence', 'contas vencem')} em até 2 dias</b><p>${esc(logo.slice(0, 3).map(b => titulo(b)).join(', '))}${logo.length > 3 ? '…' : ''} — ${money(sum(logo))}.</p></span></div>`;
  const semBackup = S.bills.some(b => !b.exemplo) && (!S.cfg.backup || Date.now() - S.cfg.backup > 7 * 864e5);
  if (semBackup) avisos += `<div class="note"><span class="ico" style="background:var(--blue)">${ic('down', 18)}</span><span><b>Faça um backup</b><p>${S.cfg.backup ? `O último backup foi há ${Math.floor((Date.now() - S.cfg.backup) / 864e5)} dias.` : 'Você ainda não fez backup.'} Se o iPhone for trocado ou apagado, as contas se perdem.</p><button class="link" data-act="backup">Fazer backup agora</button></span></div>`;
  if (S.bills.some(b => b.exemplo) || S.entradas.some(e => e.exemplo)) avisos += `<div class="note"><span class="ico" style="background:#8e8e93">${ic('sparkle', 18)}</span><span><b>Você está vendo contas de exemplo</b><p>Explore à vontade. Quando quiser começar de verdade:</p><button class="link" data-act="limparexemplos">Apagar exemplos</button></span></div>`;

  const sec = (id, nome, l, extra = '') => l.length ? `<h3 id="${id}">${nome} <small>${money(sum(l))}</small></h3>${grupoPorDia(l, sel)}${extra}` : '';
  const pagasRec = bs.filter(b => b.pago).sort((a, b) => b.pago.data.localeCompare(a.pago.data) || b.criado - a.criado).slice(0, 5);

  return `<div class="screen">
    <div class="top"><span></span>${abertas.length ? `<button class="link" data-act="selmode">${sel ? 'Cancelar' : 'Selecionar'}</button>` : '<span></span>'}</div>
    <h1>Contas a Pagar</h1>
    <p class="date">${WDL[d.getDay()][0].toUpperCase() + WDL[d.getDay()].slice(1)}, ${d.getDate()} de ${MES[d.getMonth()]}</p>
    ${instalar}${hero}
    <div class="stats">
      ${stat('Vence hoje', 'var(--orange)', hoje, 0, hoje.length ? 'sec-hoje' : '')}
      ${stat(`Esta semana · até ${ddmm(sab)}`, 'var(--blue)', sem, 0, sem.length ? 'sec-sem' : '')}
      ${stat(`Próxima semana · ${ddmm(addDays(sab, 1))} a ${ddmm(sab2)}`, '#5e5ce6', prox, 0, prox.length ? 'sec-prox' : '')}
      <button class="stat" data-act="tab" data-v="relatorios"><span class="k"><i style="background:var(--green)"></i>Pago em ${MES[d.getMonth()]}</span><span class="n">${money(pagoMes)}</span><span class="c">${pagasMes.length ? plural(pagasMes.length, 'conta', 'contas') : 'nada ainda'}</span></button>
    </div>
    ${totalMes ? `<div class="month"><div class="l"><span>Contas de <b>${MES[d.getMonth()]}</b></span><b>${pct}% pago</b></div>
      <div class="track" role="img" aria-label="${pct}% das contas do mês pagas">${pagoMes ? `<i style="width:${pagoMes / totalMes * 100}%;background:var(--green)"></i>` : ''}${atrMes ? `<i style="width:${atrMes / totalMes * 100}%;background:var(--red)"></i>` : ''}${aPagar ? `<i style="width:${aPagar / totalMes * 100}%;background:var(--blue);opacity:.35"></i>` : ''}</div>
      <div class="legend"><span><i style="background:var(--green)"></i>Pago ${money(pagoMes)}</span>${atrMes ? `<span><i style="background:var(--red)"></i>Atrasado ${money(atrMes)}</span>` : ''}<span><i style="background:var(--blue);opacity:.35"></i>Falta pagar ${money(aPagar)}</span></div></div>` : ''}
    ${avisos}
    ${filtroHTML()}
    ${sec('sec-atras', 'Em atraso', atras)}
    ${sec('sec-hoje', 'Vence hoje', hoje)}
    ${sec('sec-sem', 'Esta semana', sem)}
    ${sec('sec-prox', 'Próxima semana', prox)}
    ${sec('sec-dep', 'Mais adiante', depois.slice(0, 12), depois.length > 12 ? `<p class="foot">Mais ${depois.length - 12} contas. Veja em <button class="link" data-act="tab" data-v="buscar">Buscar</button></p>` : '')}
    ${!abertas.length && S.bills.length ? `<div class="empty">${catIco('outros').replace(/background:[^"]+/, 'background:var(--green)').replace(P.dots, P.check)}<b>Nada para pagar</b><p>${S.filtro ? `Nenhuma conta pendente em ${esc(S.filtro)}.` : 'Todas as contas estão pagas.'}</p></div>` : ''}
    ${pagasRec.length && !sel ? `<h3>Pagas recentemente <button class="link" data-act="vepagas" style="font-size:15px;min-height:32px">Ver todas</button></h3><div class="list">${pagasRec.map(b => rowHTML(b)).join('')}</div>` : ''}
    ${sel ? '<div style="height:70px"></div>' : ''}
  </div>
  ${sel ? `<button class="selbar" data-act="paysel" ${S.sel.size ? '' : 'disabled'}>${S.sel.size ? `${ic('check', 20, 2.5)} Pagar ${plural(S.sel.size, 'conta', 'contas')} · ${money(sum(S.bills.filter(b => S.sel.has(b.id))))}` : 'Toque nos círculos para escolher'}</button>` : ''}`;
}

function telaCalendario() {
  const mk = S.cal, first = parse(mk + '-01'), t = today();
  const start = addDays(mk + '-01', -first.getDay());
  const bs = filtrar(S.bills);
  const porDia = {};
  bs.forEach(b => (porDia[b.venc] ??= []).push(b));
  let cells = '';
  for (let i = 0; i < 42; i++) {
    const d = addDays(start, i), l = porDia[d] || [];
    if (i >= 35 && !d.startsWith(mk)) break;
    const cores = [...new Set(l.map(b => b.pago ? 'var(--green)' : b.venc < t ? 'var(--red)' : diff(b.venc, t) <= 2 ? 'var(--orange)' : 'var(--blue)'))];
    cells += `<button class="${d.startsWith(mk) ? '' : 'out'} ${d === t ? 'today' : ''} ${d === S.calDia ? 'sel' : ''}" data-act="dia" data-v="${d}" aria-label="${parse(d).getDate()} de ${MES[parse(d).getMonth()]}${l.length ? ', ' + plural(l.length, 'conta', 'contas') : ''}"><span>${parse(d).getDate()}</span><span class="dots">${cores.slice(0, 3).map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`;
  }
  const doMes = bs.filter(b => b.venc.startsWith(mk));
  const dia = (porDia[S.calDia] || []).sort(sortVenc);
  const pend = doMes.filter(b => !b.pago);
  return `<div class="screen">
    <div class="top"><span></span><button class="link" data-act="calhoje">Hoje</button></div>
    <h1>Calendário</h1>
    <p class="date">${doMes.length ? `${plural(doMes.length, 'conta', 'contas')} em ${mesNome(mk)} · falta pagar ${money(sum(pend))}` : `Nenhuma conta em ${mesNome(mk)}`}</p>
    <div class="cal"><div class="calh"><button class="link" data-act="calmes" data-v="-1" aria-label="Mês anterior">${ic('chevL', 24, 2.5)}</button><b>${esc(mesAno(mk))}</b><button class="link" data-act="calmes" data-v="1" aria-label="Próximo mês">${ic('chevR', 24, 2.5)}</button></div>
      <div class="wk">${WD.map(w => `<span>${w[0]}</span>`).join('')}</div><div class="days">${cells}</div></div>
    <div class="legend" style="margin:10px 6px 0"><span><i style="background:var(--red)"></i>Atrasada</span><span><i style="background:var(--orange)"></i>Vence em até 2 dias</span><span><i style="background:var(--blue)"></i>A pagar</span><span><i style="background:var(--green)"></i>Paga</span></div>
    ${filtroHTML()}
    <h3>${esc(curto(S.calDia))} ${dia.length ? `<small>${money(sum(dia))}</small>` : ''}</h3>
    ${dia.length ? `<div class="list">${dia.map(b => rowHTML(b, { showDate: true })).join('')}</div>` : `<p class="foot" style="margin-top:0">Nenhuma conta vence neste dia. <button class="link" data-act="novanodia" style="font-size:13px;min-height:28px">Lançar conta para ${ddmm(S.calDia)}</button></p>`}
  </div>`;
}

function buscaRes() {
  const q = S.q.trim().toLowerCase();
  let l = filtrar(S.bills);
  if (S.qModo === 'pend') l = l.filter(b => !b.pago);
  if (S.qModo === 'pagas') l = l.filter(b => b.pago);
  if (q) {
    const dig = q.replace(/[^\d,]/g, '');
    l = l.filter(b => [titulo(b), cat(b.cat).nome, b.local, b.nota, b.obs, b.codigo, b.pago?.forma].join(' ').toLowerCase().includes(q)
      || (dig && /^\d/.test(dig) && NUM.format(b.valor / 100).replace(/\./g, '').startsWith(dig)));
  }
  l.sort(S.qModo === 'pend' ? sortVenc : (a, b) => b.venc.localeCompare(a.venc));
  const meses = {};
  l.forEach(b => (meses[b.venc.slice(0, 7)] ??= []).push(b));
  const tot = x => x.reduce((a, b) => a + (b.pago ? b.pago.valor : b.valor), 0);
  return `<p class="foot" style="margin-top:12px">${plural(l.length, 'conta', 'contas')} · ${money(tot(l))}</p>
    ${Object.keys(meses).map(m => `<h3>${esc(mesAno(m))} <small>${money(tot(meses[m]))}</small></h3><div class="list">${meses[m].map(b => rowHTML(b, { showDate: true })).join('')}</div>`).join('')}
    ${!l.length ? `<div class="empty">${catIco('outros').replace(/background:[^"]+/, 'background:#8e8e93').replace(P.dots, P.search)}<b>Nada encontrado</b><p>${q ? 'Tente outra palavra ou troque entre “A pagar”, “Pagas” e “Todas”.' : 'Ainda não há contas aqui.'}</p></div>` : ''}`;
}
function telaBuscar() {
  return `<div class="screen">
    <div class="top"></div><h1>Buscar</h1>
    <label class="sbox">${ic('search', 18)}<input id="q" type="search" placeholder="Nome, categoria, nota, valor…" value="${esc(S.q)}" autocomplete="off" enterkeyhint="search" aria-label="Buscar contas"></label>
    <div class="seg" role="tablist">${[['pend', 'A pagar'], ['pagas', 'Pagas'], ['todas', 'Todas']].map(([v, n]) => `<button role="tab" class="${S.qModo === v ? 'on' : ''}" aria-selected="${S.qModo === v}" data-act="qmodo" data-v="${v}">${n}</button>`).join('')}</div>
    ${filtroHTML()}
    <div id="res">${buscaRes()}</div>
  </div>`;
}

function telaRelatorios() {
  const mk = S.rel, t = today();
  const bs = filtrar(S.bills);
  const doMes = bs.filter(b => b.venc.startsWith(mk));
  const pagasNoMes = bs.filter(b => b.pago && b.pago.data.startsWith(mk));
  const pago = pagasNoMes.reduce((a, b) => a + b.pago.valor, 0);
  const falta = sum(doMes.filter(b => !b.pago));
  const atras = sum(doMes.filter(b => !b.pago && b.venc < t));
  const juros = pagasNoMes.reduce((a, b) => a + Math.max(0, b.pago.valor - b.valor), 0);
  const total = doMes.reduce((a, b) => a + (b.pago ? b.pago.valor : b.valor), 0);
  const porCat = {};
  doMes.forEach(b => porCat[b.cat] = (porCat[b.cat] || 0) + (b.pago ? b.pago.valor : b.valor));
  const catL = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  const max = catL[0]?.[1] || 1;
  const porLoc = {};
  doMes.forEach(b => porLoc[b.local] = (porLoc[b.local] || 0) + (b.pago ? b.pago.valor : b.valor));
  const meses = [...Array(6)].map((_, i) => addMonths(mk + '-01', i - 5).slice(0, 7));
  const tm = meses.map(m => bs.filter(b => b.venc.startsWith(m)).reduce((a, b) => a + (b.pago ? b.pago.valor : b.valor), 0));
  const tmax = Math.max(...tm, 1);
  const ant = tm[4], var_ = ant ? Math.round((total - ant) / ant * 100) : null;
  const top = catL[0];
  const ents = (S.filtro ? S.entradas.filter(e => e.local === S.filtro) : S.entradas).filter(e => e.data.startsWith(mk)).sort((a, b) => a.data.localeCompare(b.data));
  const recebido = ents.filter(e => e.recebido).reduce((a, e) => a + e.valor, 0);
  const previsto = ents.filter(e => !e.recebido).reduce((a, e) => a + e.valor, 0);
  const saldo = recebido - pago;

  return `<div class="screen">
    <div class="top"></div><h1>Relatórios</h1>
    <div class="calh" style="padding:0"><button class="link" data-act="relmes" data-v="-1" aria-label="Mês anterior">${ic('chevL', 24, 2.5)}</button><b style="font-size:20px">${esc(mesAno(mk))}</b><button class="link" data-act="relmes" data-v="1" aria-label="Próximo mês">${ic('chevR', 24, 2.5)}</button></div>
    ${filtroHTML()}
    <div class="stats">
      <div class="stat"><span class="k"><i style="background:#8e8e93"></i>Total do mês</span><span class="n">${money(total)}</span><span class="c">${plural(doMes.length, 'conta', 'contas')}</span></div>
      <div class="stat"><span class="k"><i style="background:var(--green)"></i>Pago no mês</span><span class="n">${money(pago)}</span><span class="c">${plural(pagasNoMes.length, 'pagamento', 'pagamentos')}</span></div>
      <div class="stat"><span class="k"><i style="background:var(--blue)"></i>Falta pagar</span><span class="n">${money(falta)}</span><span class="c">${atras ? `<span style="color:var(--red)">${money(atras)} atrasado</span>` : 'nada atrasado'}</span></div>
      <div class="stat"><span class="k"><i style="background:var(--red)"></i>Juros e multas</span><span class="n">${money(juros)}</span><span class="c">${juros ? 'pagos por atraso' : 'nenhum, ótimo!'}</span></div>
    </div>
    ${total ? `<div class="insight">${top ? `A maior despesa foi <b>${esc(cat(top[0]).nome)}</b>, com ${money(top[1])} (${Math.round(top[1] / total * 100)}% do mês).` : ''}${var_ !== null ? ` Comparado a ${mesNome(meses[4])}, o total ${var_ > 0 ? `<b style="color:var(--red)">subiu ${var_}%</b>` : var_ < 0 ? `<b style="color:var(--green)">caiu ${-var_}%</b>` : 'ficou igual'}.` : ''}${juros ? ` Pagar em dia teria economizado <b style="color:var(--red)">${money(juros)}</b>.` : ''}</div>` : ''}
    <h3>Entradas e saldo <button class="link" data-act="novaentrada" style="font-size:15px;min-height:32px">${ic('plus', 16, 2.5)} Nova entrada</button></h3>
    <div class="stats" style="margin-top:0">
      <div class="stat"><span class="k"><i style="background:var(--green)"></i>Entrou no mês</span><span class="n">${money(recebido)}</span><span class="c">${previsto ? `+ ${money(previsto)} a receber` : plural(ents.filter(e => e.recebido).length, 'entrada', 'entradas')}</span></div>
      <div class="stat"><span class="k"><i style="background:${saldo >= 0 ? 'var(--green)' : 'var(--red)'}"></i>Saldo (entrou − pagou)</span><span class="n" style="color:${saldo >= 0 ? 'var(--green)' : 'var(--red)'}">${saldo < 0 ? '−' : ''}${money(Math.abs(saldo))}</span><span class="c">${saldo >= 0 ? 'sobrou no mês' : 'faltou no mês'}</span></div>
    </div>
    ${ents.length ? `<div class="list" style="margin-top:10px">${ents.map(entRow).join('')}</div>` : `<p class="foot">Registre o que entra (pacientes, convênios) para ver quanto sobra no mês.</p>`}
    <h3>Por categoria</h3>
    ${catL.length ? `<div class="list bars">${catL.map(([c, v]) => `<div class="b"><span class="bn">${catIco(c, 'sm')} ${esc(cat(c).nome)}</span><span class="bv">${money(v)}</span><span class="bt"><i style="width:${v / max * 100}%;background:${cat(c).cor}"></i></span></div>`).join('')}</div>` : '<p class="foot">Nenhuma conta neste mês.</p>'}
    ${loc().length > 1 && !S.filtro && total ? `<h3>Por local</h3><div class="list bars">${loc().map(l => `<div class="b"><span class="bn">${ic(l === 'Casa' ? 'home' : 'tooth', 18)} ${esc(l)}</span><span class="bv">${money(porLoc[l] || 0)}</span><span class="bt"><i style="width:${(porLoc[l] || 0) / total * 100}%;background:var(--blue)"></i></span></div>`).join('')}</div>` : ''}
    <h3>Últimos 6 meses</h3>
    <div class="cols" role="img" aria-label="Total por mês nos últimos 6 meses">${meses.map((m, i) => `<div class="${i === 5 ? 'cur' : ''}"><em>${tm[i] ? NUM.format(tm[i] / 100).replace(/,\d+$/, '') : ''}</em><i style="height:${tm[i] / tmax * 100}%"></i><small>${mesNome(m).slice(0, 3)}</small></div>`).join('')}</div>
    <p class="foot">Valores pelo mês de vencimento. Contas pagas contam pelo valor que foi pago.</p>
    <h3>Para o contador</h3>
    <div class="list">
      <button class="row" data-act="pdf"><span class="ico sm" style="background:var(--red)">${ic('pdf', 17)}</span><span class="mid"><span class="t">Relatório do mês em PDF</span><span class="s">Resumo, categorias, contas e entradas</span></span><span class="chev">${ic('chevR', 18)}</span></button>
      <button class="row" data-act="csvmes"><span class="ico sm" style="background:var(--green)">${ic('sheet', 17)}</span><span class="mid"><span class="t">Planilha do mês</span><span class="s">Abre no Excel ou no Numbers</span></span><span class="chev">${ic('chevR', 18)}</span></button>
    </div>
  </div>`;
}

function telaAjustes() {
  const nFixas = S.recs.filter(r => !r.parado).length;
  const lin = (act, icn, cor, t, s = '', right = '') => `<button class="row" data-act="${act}"><span class="ico sm" style="background:${cor}">${ic(icn, 17)}</span><span class="mid"><span class="t">${t}</span>${s ? `<span class="s">${s}</span>` : ''}</span>${right}<span class="chev">${ic('chevR', 18)}</span></button>`;
  return `<div class="screen">
    <div class="top"></div><h1>Ajustes</h1>
    <div class="lbl">Tamanho da letra</div>
    <div class="seg" role="radiogroup" aria-label="Tamanho da letra">${[[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Maior']].map(([v, n]) => `<button role="radio" aria-checked="${(S.cfg.fonte || 1) === v}" class="${(S.cfg.fonte || 1) === v ? 'on' : ''}" data-act="fonte" data-v="${v}" style="font-size:${15 * v}px">${n}</button>`).join('')}</div>
    <div class="lbl">Segurança</div>
    <div class="list">${lin('pin', 'lock', '#8e8e93', S.cfg.pin ? 'Senha ligada' : 'Senha para abrir', S.cfg.pin ? 'Toque para mudar ou desligar' : 'Pede 4 números ao abrir o app')}
      ${S.cfg.pin && S.bioOk ? lin('bio', 'face', 'var(--green)', 'Face ID', S.cfg.bio ? 'Ligado — abre o app olhando para o iPhone' : 'Desligado — toque para ligar') : ''}</div>
    ${!S.cfg.pin && S.bioOk ? '<p class="help">Ligue a senha para poder usar o Face ID.</p>' : ''}
    <div class="lbl">Lembretes</div>
    <div class="list">
      ${lin('autocal', 'calendar', 'var(--red)', 'Lembrete ao salvar conta', S.cfg.autoCal !== false ? 'Ligado — abre o Calendário, é só tocar em Adicionar' : 'Desligado')}
      ${lin('ics', 'repeat', '#8e8e93', 'Mandar todas as contas de novo', 'Só se trocou de iPhone ou apagou os lembretes')}
      ${lin('testecal', 'calendar', 'var(--blue)', 'Testar lembrete no Calendário', 'Descubra qual jeito funciona no seu iPhone')}
      ${'setAppBadge' in navigator ? lin('badge', 'bell', 'var(--orange)', 'Número no ícone do app', (window.Notification && Notification.permission === 'granted') ? 'Ligado' : 'Mostra quantas contas vencem logo') : ''}
    </div>
    <p class="help">O app Calendário do iPhone avisa 2 dias antes e no dia, mesmo com este app fechado. Contas fixas entram uma vez só e se repetem todo mês. Ao pagar, o lembrete continua no Calendário: é só ignorar.</p>
    <div class="lbl">Organização</div>
    <div class="list">
      ${lin('fixas', 'repeat', 'var(--blue)', 'Contas fixas', nFixas ? plural(nFixas, 'conta se repete', 'contas se repetem') + ' todo mês' : 'Nenhuma ainda')}
      ${lin('categorias', 'tag', '#5e5ce6', 'Categorias', `${cats().length} categorias`)}
      ${lin('locais', 'pin', 'var(--green)', 'Locais', esc(loc().join(', ')))}
    </div>
    <div class="lbl">Backup e planilha</div>
    <div class="list">
      ${lin('backup', 'down', 'var(--blue)', 'Fazer backup', S.cfg.backup ? `Último: ${ddmmyy(iso(new Date(S.cfg.backup)))}` : 'Nunca feito')}
      ${lin('restaurar', 'up', 'var(--blue)', 'Restaurar backup', 'Traz de volta as contas de um arquivo')}
      ${lin('csv', 'sheet', 'var(--green)', 'Exportar planilha', 'Abre no Excel ou no Numbers')}
    </div>
    <p class="help">Guarde o backup no iCloud Drive (app Arquivos) ou mande para você por WhatsApp/e-mail. Ele inclui as fotos dos boletos.</p>
    <div class="lbl">Ajuda</div>
    <div class="list">
      ${lin('comofunciona', 'info', 'var(--blue)', 'Como usar o app')}
      ${lin('instalar', 'share', '#8e8e93', 'Instalar na Tela de Início')}
      ${S.bills.some(b => b.exemplo) ? lin('limparexemplos', 'sparkle', '#8e8e93', 'Apagar contas de exemplo') : lin('exemplos', 'sparkle', '#8e8e93', 'Ver contas de exemplo')}
    </div>
    <div class="lbl">Zona de perigo</div>
    <div class="list"><button class="row plain danger" data-act="apagartudo"><span class="mid"><span class="t">Apagar todos os dados</span></span></button></div>
    <p class="foot" style="text-align:center;margin-top:24px">Contas a Pagar · versão 1.6<br>${plural(S.bills.length, 'conta guardada', 'contas guardadas')} neste iPhone</p>
  </div>`;
}

/* ================= tamanho da letra ================= */
function aplicarFonte() { document.documentElement.style.setProperty('--fs', S.cfg.fonte || 1); }

/* ================= render ================= */
const TABS = [['inicio', 'Início', 'list'], ['calendario', 'Calendário', 'calendar'], ['buscar', 'Buscar', 'search'], ['relatorios', 'Relatórios', 'chart'], ['ajustes', 'Ajustes', 'sliders']];
const TELAS = { inicio: telaInicio, calendario: telaCalendario, buscar: telaBuscar, relatorios: telaRelatorios, ajustes: telaAjustes };
function render(keepScroll = true) {
  const y = scrollY;
  $('#view').innerHTML = TELAS[S.tab]();
  $('#tabs').innerHTML = TABS.map(([id, n, i]) => `<button class="${S.tab === id ? 'on' : ''}" data-act="tab" data-v="${id}" aria-current="${S.tab === id ? 'page' : 'false'}">${ic(i, 26, S.tab === id ? 2.3 : 1.8)}${n}</button>`).join('');
  $('#fab').classList.toggle('hide', S.tab === 'ajustes' || !!S.sel);
  if (keepScroll) scrollTo(0, y);
  const q = $('#q');
  if (q) q.oninput = () => { S.q = q.value; $('#res').innerHTML = buscaRes(); };
  badge();
}
function badge() {
  if (!('setAppBadge' in navigator) || !window.Notification || Notification.permission !== 'granted') return;
  const t = today(), n = S.bills.filter(b => !b.pago && diff(b.venc, t) <= 2).length;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

/* ================= janelas (sheets), alertas, avisos ================= */
const sheets = [];
function sheet({ title, body, left = 'Cancelar', right = '', onRight, onClose, short = false }) {
  const el = document.createElement('div');
  el.className = 'sheet-wrap';
  el.innerHTML = `<div class="backdrop"></div><section class="sheet ${short ? 'short' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header class="sheet-h"><button class="link" data-x="l" style="justify-self:start">${left}</button><h2>${esc(title)}</h2>${right ? `<button class="link b" data-x="r">${right}</button>` : '<span></span>'}</header>
    <div class="sheet-b">${body}</div></section>`;
  document.body.appendChild(el);
  document.body.classList.add('locked');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  const api = {
    el, b: $('.sheet-b', el),
    close(silent) {
      if (!el.isConnected) return;
      el.classList.remove('on');
      setTimeout(() => el.remove(), 320);
      sheets.splice(sheets.indexOf(api), 1);
      if (!sheets.length) document.body.classList.remove('locked');
      if (!silent) onClose?.();
    },
  };
  $('[data-x=l]', el).onclick = () => api.close();
  $('.backdrop', el).onclick = () => api.close();
  if (right) $('[data-x=r]', el).onclick = () => onRight(api);
  sheets.push(api);
  return api;
}
function ask(title, msg = '', btns = [{ t: 'OK', v: true, c: 'b' }], input = null) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'alert-wrap';
    el.innerHTML = `<div class="alert" role="alertdialog" aria-label="${esc(title)}"><div class="ab"><h4>${esc(title)}</h4>${msg ? `<p>${msg}</p>` : ''}${input ? `<input value="${esc(input.value || '')}" placeholder="${esc(input.ph || '')}" aria-label="${esc(title)}">` : ''}</div>${btns.map((b, i) => `<button class="${b.c || ''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div>`;
    document.body.appendChild(el);
    const inp = $('input', el);
    inp?.focus();
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      el.remove();
      const v = btns[b.dataset.i].v;
      res(input ? (v ? inp.value.trim() : null) : v);
    };
  });
}
let toastT;
function toast(msg, undo) {
  $('.toast')?.remove();
  clearTimeout(toastT);
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Desfazer</button>' : ''}`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  if (undo) $('button', el).onclick = () => { el.remove(); undo(); };
  toastT = setTimeout(() => { el.classList.remove('on'); setTimeout(() => el.remove(), 300); }, undo ? 6000 : 2600);
}

/* ================= fotos ================= */
async function comprimir(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const m = 1800, k = Math.min(1, m / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82));
  } catch { return file; } finally { URL.revokeObjectURL(url); }
}
const fotoURLs = new Map();
async function fotoURL(id, temp) {
  if (temp?.[id]) return fotoURLs.get(id) || (fotoURLs.set(id, URL.createObjectURL(temp[id])), fotoURLs.get(id));
  if (fotoURLs.has(id)) return fotoURLs.get(id);
  const r = await DB.get('photos', id);
  if (!r) return '';
  const u = URL.createObjectURL(r.blob);
  fotoURLs.set(id, u);
  return u;
}
async function verFoto(id, temp) {
  const el = document.createElement('div');
  el.className = 'viewer';
  el.innerHTML = `<header><button class="link" data-x>Fechar</button></header><div class="img"><img alt="Foto do boleto ou da nota" src="${esc(await fotoURL(id, temp))}"></div>`;
  document.body.appendChild(el);
  $('[data-x]', el).onclick = () => el.remove();
}
async function fotosHTML(ids, editavel, temp) {
  const urls = await Promise.all(ids.map(id => fotoURL(id, temp)));
  return `<div class="photos">${ids.map((id, i) => `<div class="ph"><button data-foto="${id}" style="width:100%;height:100%" aria-label="Ver foto ${i + 1}"><img src="${esc(urls[i])}" alt=""></button>${editavel ? `<button class="rm" data-rmfoto="${id}" aria-label="Remover foto">${ic('x', 14, 3)}</button>` : ''}</div>`).join('')}
    ${editavel ? `<label class="add">${ic('camera', 26)}Adicionar foto<input type="file" accept="image/*" multiple data-addfoto></label>` : ''}</div>`;
}

/* ================= leitura de código de barras / QR em foto ================= */
const carregado = {};
const carregar = src => carregado[src] ??= new Promise((res, rej) => { const el = document.createElement('script'); el.src = src; el.onload = res; el.onerror = () => { delete carregado[src]; rej(new Error('sem internet')); }; document.head.appendChild(el); });
async function lerTextoDaFoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    return await LerDocumento.lerImagem(img, today());
  } finally { URL.revokeObjectURL(url); }
}
async function lerCodigoDaFoto(file) {
  await carregar('vendor/zxing.min.js');
  const Z = window.ZXing;
  const hints = new Map([[Z.DecodeHintType.TRY_HARDER, true]]);
  const leitores = [new Z.ITFReader(), new Z.QRCodeReader()]; // código de barras do boleto e QR Code do Pix
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
    // 1º: leitor próprio de boleto (aguenta imagem pequena ou borrada)
    for (const lado of [2400, 1200, 1700]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      try { const d = LeitorBarras.lerCanvas(c); if (d) return d; } catch { /* segue */ }
      if (k === 1) break;
    }
    // 2º: ZXing (QR Code do Pix e outros casos)
    for (const lado of [1400, 2200, 900]) {
      for (const giro of [0, 90]) {
        const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
        c.width = giro ? h : w; c.height = giro ? w : h;
        ctx.save();
        if (giro) { ctx.translate(h, 0); ctx.rotate(Math.PI / 2); }
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
        for (const leitor of leitores) {
          try {
            const bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c))); // nova a cada leitor
            const t = leitor.decode(bmp, hints).getText();
            if (t && (t.replace(/\D/g, '').length === 44 || /^000201/.test(t))) return t;
          } catch { /* tenta o próximo */ }
          leitor.reset?.();
        }
      }
    }
    return null;
  } finally { URL.revokeObjectURL(url); }
}

/* ================= formulário de conta ================= */
const centsFromDigits = s => Number((s || '').replace(/\D/g, '').slice(0, 11) || 0);
const fmtInput = c => c ? NUM.format(c / 100) : '';
function moneyInput(el, onChange) {
  el.addEventListener('input', () => { const c = centsFromDigits(el.value); el.value = fmtInput(c); el.dataset.c = c; onChange?.(c); });
}

function montarParcelas(f) {
  const n = f.n, l = [];
  let dataBase = f.venc;
  const cada = f.modo === 'cada' ? f.valor : Math.floor(f.valor / n);
  const resto = f.modo === 'cada' ? 0 : f.valor - cada * n;
  for (let i = 0; i < n; i++) {
    const venc = f.intervalo === 'mes' ? addMonths(f.venc, i, parse(f.venc).getDate()) : addDays(dataBase, i * Number(f.intervalo));
    l.push({ venc, valor: cada + (i === 0 ? resto : 0) });
  }
  return l;
}

async function formConta(edit = null, dataInicial = null) {
  const novo = !edit;
  const f = {
    valor: edit?.valor || 0, cat: edit?.cat || '', venc: edit?.venc || dataInicial || today(), local: edit?.local || S.filtro || loc()[0],
    desc: edit?.desc || '', nota: edit?.nota || '', codigo: edit?.codigo || '', obs: edit?.obs || '', fotos: [...(edit?.fotos || [])],
    parcelado: false, n: 2, intervalo: 'mes', modo: 'total', fixa: false, parcelas: [],
  };
  const temp = {}; // fotos novas ainda não salvas
  const outros = edit?.grupo ? S.bills.filter(b => b.grupo === edit.grupo && b.id !== edit.id) : [];

  const sh = sheet({ title: novo ? 'Nova conta' : 'Editar conta', right: 'Salvar', onRight: () => salvar(), body: '' });
  const B = sh.b;

  const optsInt = [['mes', 'Todo mês (mesmo dia)'], ['30', 'A cada 30 dias'], ['28', 'A cada 28 dias'], ['15', 'A cada 15 dias'], ['14', 'A cada 14 dias'], ['10', 'A cada 10 dias'], ['7', 'A cada 7 dias']];
  B.innerHTML = `
    <div class="money"><label for="f-valor" id="f-vlbl">Valor</label><div class="in"><span>R$</span><input id="f-valor" inputmode="numeric" placeholder="0,00" value="${fmtInput(f.valor)}" autocomplete="off"></div></div>
    <div class="scan">
      <label class="btn gray">${ic('camera', 20)} Foto do boleto<input type="file" accept="image/*" data-scan></label>
      <button class="btn gray" type="button" id="f-colar">${ic('paste', 20)} Colar código</button>
    </div>
    <p class="help" id="f-scanmsg">Tire foto do boleto ou da nota (ou escolha um print): o app lê e preenche valor, vencimento e quem cobra sozinho.</p>
    <div class="lbl">O que é?</div>
    <div class="cats" id="f-cats">${cats().map(c => `<button type="button" class="cat ${f.cat === c.id ? 'on' : ''}" data-cat="${c.id}" aria-pressed="${f.cat === c.id}">${catIco(c.id, 'sm')}${esc(c.nome)}</button>`).join('')}</div>
    <div class="lbl">Quando vence</div>
    <div class="list">
      <div class="field"><label for="f-venc" id="f-venclbl">Vencimento</label><input id="f-venc" type="date" value="${f.venc}" required></div>
      ${loc().length > 1 ? `<div class="field"><label>Onde</label><div class="seg" style="flex:1;max-width:260px;margin-left:auto">${loc().map(l => `<button type="button" class="${f.local === l ? 'on' : ''}" data-loc="${esc(l)}">${esc(l)}</button>`).join('')}</div></div>` : ''}
    </div>
    ${novo ? `
    <div class="list" style="margin-top:22px">
      <div class="field"><label for="f-parc" style="flex:1">Parcelado</label><span class="toggle"><input id="f-parc" type="checkbox" role="switch"><i></i></span></div>
      <div id="f-pbox" class="hide">
        <div class="field"><label>Parcelas</label><div class="stepper"><button type="button" data-step="-1" aria-label="Menos parcelas">−</button><b id="f-n">2</b><button type="button" data-step="1" aria-label="Mais parcelas">+</button></div></div>
        <div class="field"><label for="f-int">Intervalo</label><select id="f-int">${optsInt.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}<option value="outro">Outro…</option></select></div>
        <div class="field"><label>O valor é</label><div class="seg" style="flex:1;max-width:230px;margin-left:auto"><button type="button" class="on" data-modo="total">Total</button><button type="button" data-modo="cada">Cada parcela</button></div></div>
      </div>
      <div class="field"><label for="f-fixa" style="flex:1">Conta fixa <span style="color:var(--sec);font-size:14px">(repete todo mês)</span></label><span class="toggle"><input id="f-fixa" type="checkbox" role="switch"><i></i></span></div>
    </div>
    <div id="f-prev"></div>
    <p class="help" id="f-fixahelp"></p>` : edit.parcelas > 1 ? `<p class="help">Parcela ${edit.parcela} de ${edit.parcelas}.</p>` : edit.rec ? `<p class="help">Conta fixa. Para mudar todos os meses, use Ajustes › Contas fixas.</p>` : ''}
    <div class="lbl">Detalhes (opcional)</div>
    <div class="list">
      <div class="field"><label for="f-desc">Descrição</label><input id="f-desc" value="${esc(f.desc)}" placeholder="Ex.: Dental Speed, luz" autocapitalize="sentences"></div>
      <div class="field"><label for="f-nota">Nº nota/boleto</label><input id="f-nota" value="${esc(f.nota)}" placeholder="Ex.: 004512" inputmode="text"></div>
      <div class="field col"><label for="f-cod">Código de barras ou Pix</label><textarea id="f-cod" rows="2" placeholder="Cole a linha digitável ou o Pix copia e cola">${esc(f.codigo)}</textarea></div>
    </div>
    <div class="lbl">Fotos do boleto ou da nota</div>
    <div id="f-fotos"></div>
    <div class="lbl">Observação</div>
    <div class="list"><div class="field col"><textarea id="f-obs" rows="3" placeholder="Qualquer anotação" aria-label="Observação">${esc(f.obs)}</textarea></div></div>
    <p class="help warn hide" id="f-err"></p>
    <button class="btn" type="button" id="f-save">${ic('check', 20, 2.5)} ${novo ? 'Salvar conta' : 'Salvar alterações'}</button>
    ${!novo ? `<button class="btn red" type="button" id="f-del">${ic('trash', 20)} Excluir conta</button>` : ''}`;

  const vIn = $('#f-valor', B);
  moneyInput(vIn, c => { f.valor = c; prev(); });
  $('#f-cats', B).onclick = e => { const b = e.target.closest('[data-cat]'); if (!b) return; f.cat = b.dataset.cat; $$('.cat', B).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
  $('#f-venc', B).onchange = e => { f.venc = e.target.value || f.venc; prev(); };
  $$('[data-loc]', B).forEach(b => b.onclick = () => { f.local = b.dataset.loc; $$('[data-loc]', B).forEach(x => x.classList.toggle('on', x === b)); });

  async function desenharFotos() {
    $('#f-fotos', B).innerHTML = await fotosHTML(f.fotos, true, temp);
  }
  $('#f-fotos', B).onclick = e => {
    const v = e.target.closest('[data-foto]'), r = e.target.closest('[data-rmfoto]');
    if (r) { f.fotos = f.fotos.filter(x => x !== r.dataset.rmfoto); desenharFotos(); }
    else if (v) verFoto(v.dataset.foto, temp);
  };
  $('#f-fotos', B).onchange = async e => {
    if (!e.target.matches('[data-addfoto]')) return;
    for (const file of e.target.files) { const id = uid(); temp[id] = await comprimir(file); f.fotos.push(id); }
    desenharFotos();
  };
  desenharFotos();

  /* ---- preencher pelo código do boleto / Pix ---- */
  const msgScan = (txt, cls = '') => { const m = $('#f-scanmsg', B); m.className = 'help ' + cls; m.innerHTML = txt; };
  const escolherCat = id => { f.cat = id; $$('.cat', B).forEach(x => { const on = x.dataset.cat === id; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); };
  const SEGCAT = { 'Energia e gás': 'energia', Saneamento: 'agua', 'Telecomunicações': 'internet', Prefeitura: 'impostos', 'Órgão público': 'impostos', 'Multa de trânsito': 'impostos' };
  const titulo = t => t.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
  function aplicarCodigo(texto, silencioso) {
    const r = Boleto.ler(texto, today());
    if (!r) { if (!silencioso) msgScan('Não reconheci esse código. Ele deve ter 47 ou 48 números (boleto) ou começar com 000201 (Pix).', 'warn'); return false; }
    if (r.tipo === 'incompleto') { msgScan('Parece que falta um pedaço do código. Confira os números.', 'warn'); return false; }
    if (!r.ok && r.tipo !== 'pix') { msgScan('Os números do código não conferem — algum dígito pode estar errado. Confira antes de pagar.', 'warn'); return false; }
    const feito = [];
    if (r.valor) { f.valor = r.valor; vIn.value = fmtInput(r.valor); feito.push(`valor ${money(r.valor)}`); }
    if (r.venc) { f.venc = r.venc; $('#f-venc', B).value = r.venc; feito.push(`vencimento ${ddmm(r.venc)}`); }
    const sug = SEGCAT[r.segmento];
    if (!f.cat && sug) { escolherCat(sug); feito.push(`categoria ${cat(sug).nome}`); }
    const d = $('#f-desc', B);
    if (r.tipo === 'pix' && r.nome && !d.value) { d.value = r.nome.toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase()); feito.push('descrição'); }
    $('#f-cod', B).value = r.tipo === 'pix' ? texto.trim() : Boleto.formatarLinha(r.linha);
    msgScan(`<span style="color:var(--green);font-weight:600">${feito.length ? 'Preenchido: ' + esc(feito.join(', ')) + '.' : 'Código guardado.'}</span> ${r.valor ? (r.tipo === 'pix' ? 'Confira com a cobrança.' : 'Confira com o boleto.') : 'Este código não traz o valor: digite acima.'}`);
    prev();
    return true;
  }
  $('#f-cod', B).addEventListener('input', e => { if (e.target.value.replace(/\D/g, '').length >= 44 || /^000201/.test(e.target.value.trim())) aplicarCodigo(e.target.value, true); });
  $('#f-colar', B).onclick = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t && aplicarCodigo(t)) return;
      if (!t) throw 0;
    } catch { $('#f-cod', B).focus(); msgScan('Segure o dedo no campo “Código de barras ou Pix” lá embaixo e toque em Colar.'); }
  };
  $('[data-scan]', B).onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    msgScan('<b>Lendo o boleto…</b> leva alguns segundos.');
    const blob = await comprimir(file);
    const id = uid(); temp[id] = blob; f.fotos.push(id); desenharFotos();
    // ao mesmo tempo: código de barras / QR e o texto escrito no documento
    const [cod, doc] = await Promise.all([lerCodigoDaFoto(file).catch(() => null), lerTextoDaFoto(file).catch(() => null)]);
    const codigo = cod || doc?.linha || null;
    let r = codigo ? Boleto.ler(codigo, today()) : null;
    if (r && !(r.ok || r.tipo === 'pix')) r = null;
    const feito = [];
    const valor = r?.valor || doc?.valor, venc = r?.venc || doc?.venc;
    if (valor) { f.valor = valor; vIn.value = fmtInput(valor); feito.push(`valor ${money(valor)}`); }
    if (venc) { f.venc = venc; $('#f-venc', B).value = venc; feito.push(`vencimento ${ddmmyy(venc)}`); }
    const d = $('#f-desc', B), nota = $('#f-nota', B);
    const nome = r?.tipo === 'pix' && r.nome ? titulo(r.nome) : doc?.nome;
    if (nome && !d.value) { d.value = nome; feito.push(`quem cobra (${nome})`); }
    if (doc?.doc && !nota.value) { nota.value = doc.doc; feito.push(`nº ${doc.doc}`); }
    if (r) $('#f-cod', B).value = r.tipo === 'pix' ? codigo.trim() : Boleto.formatarLinha(r.linha);
    const sugCat = (r && SEGCAT[r.segmento]) || doc?.cat || (nome && LerDocumento.sugerirCat(nome));
    if (!f.cat && sugCat) { escolherCat(sugCat); feito.push(`categoria ${cat(sugCat).nome}`); }
    prev();
    if (feito.length) {
      msgScan(`<span style="color:var(--green);font-weight:600">Preenchido sozinho: ${esc(feito.join(', '))}.</span> Confira se está certo${f.cat ? '' : ' e escolha o que é'}.`);
      toast('Boleto lido! Confira os dados.');
    } else msgScan('Não consegui ler esta foto (ela ficou guardada na conta). Tente com o boleto inteiro na foto, reto e com boa luz — ou preencha à mão.', 'warn');
  };

  function prev() {
    if (!novo) return;
    $('#f-vlbl', B).textContent = f.parcelado ? (f.modo === 'total' ? 'Valor total' : 'Valor de cada parcela') : 'Valor';
    $('#f-venclbl', B).textContent = f.parcelado ? '1ª parcela' : f.fixa ? 'Primeiro mês' : 'Vencimento';
    $('#f-fixahelp', B).textContent = f.fixa ? `Vai aparecer todo mês no dia ${parse(f.venc).getDate()}. Você pode parar quando quiser em Ajustes › Contas fixas.` : '';
    const box = $('#f-prev', B);
    if (!f.parcelado) { box.innerHTML = ''; return; }
    f.parcelas = montarParcelas(f);
    const tot = sum(f.parcelas);
    box.innerHTML = `<div class="lbl">Parcelas — confira com a nota</div><div class="list">${f.parcelas.map((p, i) => `<div class="parc"><span>${i + 1}/${f.n}</span><input type="date" value="${p.venc}" data-pd="${i}" aria-label="Vencimento da parcela ${i + 1}"><input inputmode="numeric" value="${fmtInput(p.valor)}" data-pv="${i}" aria-label="Valor da parcela ${i + 1}"></div>`).join('')}</div>
      <p class="help" id="f-ptot">Total: ${money(tot)}. Se a nota mostrar datas ou valores diferentes, é só mudar aqui.</p>`;
    $$('[data-pd]', box).forEach(inp => inp.onchange = () => { f.parcelas[inp.dataset.pd].venc = inp.value || f.parcelas[inp.dataset.pd].venc; });
    $$('[data-pv]', box).forEach(inp => moneyInput(inp, c => { f.parcelas[inp.dataset.pv].valor = c; $('#f-ptot', box).textContent = `Total: ${money(sum(f.parcelas))}. Se a nota mostrar datas ou valores diferentes, é só mudar aqui.`; }));
  }
  if (novo) {
    $('#f-parc', B).onchange = e => { f.parcelado = e.target.checked; if (f.parcelado) { f.fixa = false; $('#f-fixa', B).checked = false; } $('#f-pbox', B).classList.toggle('hide', !f.parcelado); prev(); };
    $('#f-fixa', B).onchange = e => { f.fixa = e.target.checked; if (f.fixa) { f.parcelado = false; $('#f-parc', B).checked = false; $('#f-pbox', B).classList.add('hide'); } prev(); };
    $$('[data-step]', B).forEach(b => b.onclick = () => { f.n = Math.max(2, Math.min(60, f.n + Number(b.dataset.step))); $('#f-n', B).textContent = f.n; prev(); });
    $('#f-int', B).onchange = async e => {
      if (e.target.value === 'outro') {
        const v = await ask('Intervalo entre parcelas', 'Quantos dias entre uma parcela e outra?', [{ t: 'Cancelar', v: false }, { t: 'OK', v: true, c: 'b' }], { ph: 'Ex.: 21' });
        const n = parseInt(v, 10);
        if (n > 0 && n < 400) {
          if (![...e.target.options].some(o => o.value === String(n))) e.target.insertAdjacentHTML('afterbegin', `<option value="${n}">A cada ${n} dias</option>`);
          e.target.value = String(n);
        } else e.target.value = f.intervalo;
      }
      f.intervalo = e.target.value; prev();
    };
    $$('[data-modo]', B).forEach(b => b.onclick = () => { f.modo = b.dataset.modo; $$('[data-modo]', B).forEach(x => x.classList.toggle('on', x === b)); prev(); });
  }
  $('#f-save', B).onclick = () => salvar();
  $('#f-del', B)?.addEventListener('click', async () => { sh.close(true); excluir(edit); });

  async function salvar() {
    f.desc = $('#f-desc', B).value.trim(); f.nota = $('#f-nota', B).value.trim();
    f.codigo = $('#f-cod', B).value.trim(); f.obs = $('#f-obs', B).value.trim();
    const err = $('#f-err', B);
    const falta = !f.valor ? 'Digite o valor da conta.' : !f.cat ? 'Escolha o que é (a categoria).' : !f.venc ? 'Escolha a data de vencimento.' : f.parcelado && f.parcelas.some(p => !p.valor) ? 'Alguma parcela está sem valor.' : '';
    if (falta) { err.textContent = falta; err.classList.remove('hide'); toast(falta); return; }
    // conta repetida?
    const rep = S.bills.find(b => b.id !== edit?.id && !(edit?.grupo && b.grupo === edit.grupo) && ((f.nota && b.nota === f.nota && b.cat === f.cat) || (b.valor === (f.parcelado ? f.parcelas[0].valor : f.valor) && b.venc === (f.parcelado ? f.parcelas[0].venc : f.venc) && b.cat === f.cat)));
    if (rep && !(await ask('Essa conta parece repetida', `Já existe “${esc(titulo(rep))}” de ${money(rep.valor)} vencendo em ${ddmm(rep.venc)}${f.nota && rep.nota === f.nota ? ` com a mesma nota ${esc(f.nota)}` : ''}.`, [{ t: 'Salvar mesmo assim', v: true }, { t: 'Voltar e conferir', v: false, c: 'b' }]))) return;
    // fotos novas
    const novasFotos = f.fotos.filter(id => temp[id]);
    if (novasFotos.length) await DB.put('photos', novasFotos.map(id => ({ id, blob: temp[id] })));
    const comum = base(f);
    if (novo) {
      let lista = [], recNovo = null;
      if (f.parcelado) {
        const grupo = uid();
        lista = f.parcelas.map((p, i) => ({ ...comum, id: uid(), valor: p.valor, venc: p.venc, grupo, parcela: i + 1, parcelas: f.n, pago: null, criado: Date.now() + i }));
      } else if (f.fixa) {
        const r = recNovo = { ...comum, id: uid(), dia: parse(f.venc).getDate(), inicio: f.venc.slice(0, 7), gerados: [f.venc.slice(0, 7)], pulados: [], parado: false };
        await saveRec(r);
        lista = [{ ...comum, id: uid(), venc: f.venc, rec: r.id, mes: r.inicio, pago: null, criado: Date.now() }];
      } else lista = [{ ...comum, id: uid(), venc: f.venc, pago: null, criado: Date.now() }];
      await saveBills(lista);
      if (f.fixa) await gerarFixas();
      sh.close(true);
      toast(f.parcelado ? `${f.n} parcelas lançadas` : f.fixa ? 'Conta fixa criada' : 'Conta lançada');
      if (S.cfg.autoCal !== false) setTimeout(() => baixarICS(recNovo ? [] : lista, recNovo ? [recNovo] : [], true), 700);
    } else {
      const nova = { ...edit, ...comum, venc: f.venc, exemplo: edit.exemplo };
      const lista = [nova];
      const mudouComum = ['cat', 'local', 'desc', 'nota', 'codigo', 'obs'].some(k => comum[k] !== edit[k]) || comum.fotos.join() !== (edit.fotos || []).join();
      if (outros.length && mudouComum && await ask('Mudar as outras parcelas também?', `Aplicar categoria, local, descrição, nota, código, fotos e observação às outras ${plural(outros.length, 'parcela', 'parcelas')}? Valor e vencimento de cada uma continuam iguais.`, [{ t: 'Só nesta', v: false }, { t: 'Em todas', v: true, c: 'b' }]))
        outros.forEach(o => lista.push({ ...o, ...comum, valor: o.valor, exemplo: o.exemplo }));
      await saveBills(lista);
      await limparFotosOrfas((edit.fotos || []).filter(x => !nova.fotos.includes(x)));
      sh.close(true);
      sheets.forEach(s => s.refresh?.());
      toast('Alterações salvas');
    }
    render();
  }
}
async function limparFotosOrfas(ids) {
  const usadas = new Set(S.bills.flatMap(fotosDe));
  const orfas = ids.filter(id => !usadas.has(id));
  if (orfas.length) await DB.del('photos', orfas);
}

/* ================= detalhe ================= */
async function detalhe(id) {
  const sh = sheet({ title: 'Conta', left: 'Fechar', right: 'Editar', onRight: s => { const b = S.bills.find(x => x.id === id); if (b) formConta(b); }, body: '' });
  sh.refresh = async () => {
    const b = S.bills.find(x => x.id === id);
    if (!b) return sh.close();
    const q = quando(b), c = cat(b.cat);
    const irmas = b.grupo ? S.bills.filter(x => x.grupo === b.grupo && x.id !== b.id).sort(sortVenc) : [];
    const kv = (k, v) => v ? `<div class="kv"><span>${k}</span><b>${v}</b></div>` : '';
    const juros = b.pago ? b.pago.valor - b.valor : 0;
    sh.b.innerHTML = `
      <div class="dhead">${catIco(b.cat)}<div class="dv">${money(b.pago ? b.pago.valor : b.valor)}</div><div class="dt">${esc(titulo(b))}</div><span class="tag ${q.cls}">${esc(q.txt)}</span></div>
      ${b.pago
        ? `<button class="btn gray" data-d="desfazer">${ic('x', 20)} Desfazer pagamento</button>`
        : `<button class="btn green" data-d="pagar">${ic('check', 22, 2.5)} Pagar esta conta</button>`}
      <div class="lbl">Informações</div>
      <div class="list">
        ${kv('Vencimento', esc(`${WDL[parse(b.venc).getDay()]}, ${ddmmyy(b.venc)}`))}
        ${kv('Categoria', esc(c.nome))}
        ${loc().length > 1 ? kv('Onde', esc(b.local)) : ''}
        ${b.parcelas > 1 ? kv('Parcela', `${b.parcela} de ${b.parcelas}`) : ''}
        ${b.rec ? kv('Tipo', 'Conta fixa (todo mês)') : ''}
        ${kv('Nº nota/boleto', esc(b.nota))}
        ${b.pago && juros ? kv('Valor original', money(b.valor)) : ''}
      </div>
      ${b.pago ? `<div class="lbl">Pagamento</div><div class="list">
        ${kv('Pago em', esc(ddmmyy(b.pago.data)))}${kv('Valor pago', money(b.pago.valor))}${kv('Forma', esc(b.pago.forma))}
        ${juros > 0 ? kv('Juros/multa', `<span style="color:var(--red)">${money(juros)}</span>`) : juros < 0 ? kv('Desconto', `<span style="color:var(--green)">${money(-juros)}</span>`) : ''}</div>` : ''}
      ${b.codigo ? `<div class="lbl">Código de barras ou Pix</div><div class="code"><p>${esc(b.codigo)}</p><button class="link b" data-d="copiar">${ic('copy', 18)} Copiar código</button></div>` : ''}
      ${b.pago ? `<div class="lbl">Comprovante de pagamento</div><div id="d-comp">${await fotosHTML(b.pago.comp || [], true)}</div>` : ''}
      <div class="lbl">Fotos do boleto ${b.fotos?.length ? `(${b.fotos.length})` : ''}</div>
      <div id="d-fotos">${await fotosHTML(b.fotos || [], true)}</div>
      ${b.obs ? `<div class="lbl">Observação</div><div class="code"><p style="font-family:inherit">${esc(b.obs).replace(/\n/g, '<br>')}</p></div>` : ''}
      ${irmas.length ? `<div class="lbl">Outras parcelas</div><div class="list">${irmas.map(x => rowHTML(x, { showDate: true })).join('')}</div>` : ''}
      ${!b.pago ? `<button class="btn gray" data-d="ics">${ic('calendar', 20)} Lembrete no Calendário (2 dias antes)</button>` : ''}
      <button class="btn red" data-d="excluir">${ic('trash', 20)} Excluir conta</button>`;
  };
  sh.b.onclick = async e => {
    const b = S.bills.find(x => x.id === id);
    const d = e.target.closest('[data-d]')?.dataset.d;
    const foto = e.target.closest('[data-foto]'), rm = e.target.closest('[data-rmfoto]'), row = e.target.closest('[data-act]');
    if (rm) {
      if (!(await ask('Remover foto?', '', [{ t: 'Cancelar', v: false }, { t: 'Remover', v: true, c: 'danger' }]))) return;
      if (rm.closest('#d-comp')) b.pago.comp = b.pago.comp.filter(x => x !== rm.dataset.rmfoto);
      else b.fotos = b.fotos.filter(x => x !== rm.dataset.rmfoto);
      await saveBills(b); await limparFotosOrfas([rm.dataset.rmfoto]); sh.refresh(); render(); return;
    }
    if (foto) return verFoto(foto.dataset.foto);
    if (row && row.dataset.id && row.dataset.id !== id) { e.stopPropagation(); return acao(row.dataset.act, row.dataset); }
    if (d === 'pagar') pagar([b]);
    if (d === 'desfazer') { const antes = b.pago; b.pago = null; await saveBills(b); sh.refresh(); render(); toast('Pagamento desfeito', async () => { b.pago = antes; await saveBills(b); sh.refresh(); render(); }); }
    if (d === 'copiar') { try { await navigator.clipboard.writeText(b.codigo); toast('Código copiado. Cole no app do banco.'); } catch { toast('Não consegui copiar. Segure o dedo no código para copiar.'); } }
    if (d === 'ics') baixarICS([b]);
    if (d === 'excluir') { sh.close(true); excluir(b); }
  };
  sh.b.onchange = async e => {
    if (!e.target.matches('[data-addfoto]')) return;
    const b = S.bills.find(x => x.id === id), novas = [];
    for (const file of e.target.files) novas.push({ id: uid(), blob: await comprimir(file) });
    await DB.put('photos', novas);
    if (e.target.closest('#d-comp')) b.pago.comp = [...(b.pago.comp || []), ...novas.map(n => n.id)];
    else b.fotos = [...(b.fotos || []), ...novas.map(n => n.id)];
    await saveBills(b); sh.refresh(); render(); toast(novas.length > 1 ? 'Fotos adicionadas' : 'Foto adicionada');
  };
  await sh.refresh();
}

async function excluir(b) {
  let alvo = [b];
  if (b.grupo) {
    const g = S.bills.filter(x => x.grupo === b.grupo);
    if (g.length > 1) {
      const r = await ask('Excluir parcela', `Esta conta tem ${g.length} parcelas.`, [{ t: 'Só esta parcela', v: 'uma' }, { t: `Todas as ${g.length} parcelas`, v: 'todas', c: 'danger' }, { t: 'Cancelar', v: null, c: 'b' }]);
      if (!r) return;
      if (r === 'todas') alvo = g;
    } else if (!(await ask('Excluir esta conta?', '', [{ t: 'Cancelar', v: false }, { t: 'Excluir', v: true, c: 'danger' }]))) return;
  } else if (b.rec) {
    const r = await ask('Excluir conta fixa', 'Esta conta se repete todo mês.', [{ t: 'Só este mês', v: 'uma' }, { t: 'Este e os próximos meses', v: 'futuras', c: 'danger' }, { t: 'Cancelar', v: null, c: 'b' }]);
    if (!r) return;
    const rec = S.recs.find(x => x.id === b.rec);
    if (rec) {
      if (r === 'uma') rec.pulados = [...(rec.pulados || []), b.mes];
      else { rec.parado = true; alvo = S.bills.filter(x => x.rec === rec.id && !x.pago && x.venc >= b.venc); }
      await saveRec(rec);
    }
  } else if (!(await ask('Excluir esta conta?', `${esc(titulo(b))} — ${money(b.valor)}`, [{ t: 'Cancelar', v: false }, { t: 'Excluir', v: true, c: 'danger' }]))) return;
  const { gone, orfas } = await delBills(alvo.map(x => x.id));
  sheets.forEach(s => s.refresh?.());
  render();
  let desfeito = false;
  toast(gone.length > 1 ? `${gone.length} contas excluídas` : 'Conta excluída', async () => { desfeito = true; await saveBills(gone); render(); });
  setTimeout(() => { if (!desfeito && orfas.length) DB.del('photos', orfas); }, 6500);
}

/* ================= entradas (contas a receber) ================= */
function formEntrada(ed = null) {
  const e = ed ? { ...ed } : { id: uid(), valor: 0, data: today(), tipo: 'particular', desc: '', local: S.filtro || loc()[0], recebido: true, criado: Date.now() };
  const sh = sheet({ title: ed ? 'Editar entrada' : 'Nova entrada', right: 'Salvar', onRight: () => ok(), body: `
    <div class="money"><label for="e-valor">Valor que entra</label><div class="in"><span>R$</span><input id="e-valor" inputmode="numeric" placeholder="0,00" value="${fmtInput(e.valor)}"></div></div>
    <div class="lbl">De onde vem</div>
    <div class="chips" id="e-tipo">${Object.entries(ENT).map(([k, t]) => `<button type="button" class="chip ${e.tipo === k ? 'on' : ''}" data-t="${k}">${t.nome}</button>`).join('')}</div>
    <div class="lbl">Detalhes</div>
    <div class="list">
      <div class="field"><label for="e-desc">Descrição</label><input id="e-desc" value="${esc(e.desc)}" placeholder="Ex.: Maria – limpeza, Unimed"></div>
      <div class="field"><label for="e-data">Data</label><input id="e-data" type="date" value="${e.data}"></div>
      ${loc().length > 1 ? `<div class="field"><label for="e-loc">Onde</label><select id="e-loc">${loc().map(l => `<option ${l === e.local ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>` : ''}
      <div class="field"><label for="e-rec" style="flex:1">Já recebi</label><span class="toggle"><input id="e-rec" type="checkbox" role="switch" ${e.recebido ? 'checked' : ''}><i></i></span></div>
    </div>
    <p class="help">Desligue “Já recebi” para lançar um valor que ainda vai entrar (ex.: repasse do convênio).</p>
    <button class="btn" id="e-ok">${ic('check', 20, 2.5)} Salvar entrada</button>
    ${ed ? `<button class="btn red" id="e-del">${ic('trash', 20)} Excluir entrada</button>` : ''}` });
  const B = sh.b;
  moneyInput($('#e-valor', B), c => e.valor = c);
  $('#e-tipo', B).onclick = ev => { const b = ev.target.closest('[data-t]'); if (!b) return; e.tipo = b.dataset.t; $$('.chip', B).forEach(x => x.classList.toggle('on', x === b)); };
  $('#e-ok', B).onclick = () => ok();
  $('#e-del', B)?.addEventListener('click', async () => {
    if (!(await ask('Excluir entrada?', '', [{ t: 'Cancelar', v: false }, { t: 'Excluir', v: true, c: 'danger' }]))) return;
    await delEnt(e.id); sh.close(true); render(); toast('Entrada excluída', async () => { await saveEnt(ed); render(); });
  });
  async function ok() {
    if (!e.valor) return toast('Digite o valor.');
    e.desc = $('#e-desc', B).value.trim(); e.data = $('#e-data', B).value || today();
    e.local = $('#e-loc', B)?.value || e.local; e.recebido = $('#e-rec', B).checked;
    await saveEnt(e); sh.close(true);
    if (!e.data.startsWith(S.rel)) S.rel = e.data.slice(0, 7);
    render(); toast(ed ? 'Entrada salva' : 'Entrada lançada');
  }
}

/* ================= relatório em PDF ================= */
async function relatorioPDF() {
  toast('Montando o relatório…');
  try { await carregar('vendor/jspdf.min.js'); } catch { return ask('Sem internet', 'Abra o app uma vez com internet para baixar o gerador de PDF.'); }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const mk = S.rel, t = today();
  const bs = filtrar(S.bills).filter(b => b.venc.startsWith(mk)).sort(sortVenc);
  const ents = (S.filtro ? S.entradas.filter(e => e.local === S.filtro) : S.entradas).filter(e => e.data.startsWith(mk)).sort((a, b) => a.data.localeCompare(b.data));
  const pagasNoMes = filtrar(S.bills).filter(b => b.pago && b.pago.data.startsWith(mk));
  const pago = pagasNoMes.reduce((a, b) => a + b.pago.valor, 0);
  const juros = pagasNoMes.reduce((a, b) => a + Math.max(0, b.pago.valor - b.valor), 0);
  const falta = sum(bs.filter(b => !b.pago)), atras = sum(bs.filter(b => !b.pago && b.venc < t));
  const total = bs.reduce((a, b) => a + (b.pago ? b.pago.valor : b.valor), 0);
  const rec = ents.filter(e => e.recebido).reduce((a, e) => a + e.valor, 0);
  const M = 14, W = 210 - 2 * M;
  let y = 18;
  const nova = () => { doc.addPage(); y = 16; };
  const precisa = h => { if (y + h > 284) nova(); };
  doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
  doc.text(`Relatório de contas — ${mesAno(mk)}`, M, y); y += 7;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(110);
  doc.text(`${S.filtro || loc().join(' e ')} · gerado em ${ddmmyy(t)}`, M, y); y += 9;
  doc.setTextColor(0);
  const cards = [['Total do mês', money(total)], ['Pago no mês', money(pago)], ['Falta pagar', money(falta)], ['Em atraso', money(atras)], ['Juros e multas', money(juros)], ['Entradas recebidas', money(rec)], ['Saldo (entrou - pagou)', (rec - pago < 0 ? '- ' : '') + money(Math.abs(rec - pago))]];
  const cw = W / 2;
  cards.forEach((c, i) => {
    const x = M + (i % 2) * cw;
    if (i % 2 === 0 && i) y += 12;
    doc.setFillColor(242, 242, 247); doc.roundedRect(x, y, cw - 3, 10, 2, 2, 'F');
    doc.setFontSize(9); doc.setTextColor(110); doc.text(c[0], x + 3, y + 4.2);
    doc.setFontSize(11); doc.setTextColor(0); doc.setFont('helvetica', 'bold'); doc.text(c[1], x + cw - 6, y + 7.4, { align: 'right' }); doc.setFont('helvetica', 'normal');
  });
  y += 18;
  function tabela(titulo, cols, linhas, totalTxt) {
    precisa(20);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(titulo, M, y); y += 6;
    const cab = () => {
      doc.setFillColor(230, 230, 235); doc.rect(M, y - 4, W, 6, 'F');
      doc.setFontSize(8.5); doc.setFont('helvetica', 'bold');
      let x = M + 1.5;
      cols.forEach(c => { doc.text(c.t, c.r ? x + c.w - 3 : x, y, c.r ? { align: 'right' } : undefined); x += c.w; });
      doc.setFont('helvetica', 'normal'); y += 5.5;
    };
    cab();
    if (!linhas.length) { doc.setFontSize(9); doc.setTextColor(110); doc.text('Nada neste mês.', M + 1.5, y); doc.setTextColor(0); y += 8; return; }
    linhas.forEach((l, i) => {
      if (y > 282) { nova(); cab(); }
      if (i % 2) { doc.setFillColor(248, 248, 250); doc.rect(M, y - 4, W, 5.5, 'F'); }
      doc.setFontSize(8.5);
      let x = M + 1.5;
      cols.forEach((c, j) => {
        const txt = doc.splitTextToSize(String(l[j] ?? ''), c.w - 2.5)[0] || '';
        doc.text(txt, c.r ? x + c.w - 3 : x, y, c.r ? { align: 'right' } : undefined);
        x += c.w;
      });
      y += 5.5;
    });
    if (totalTxt) { doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.text(totalTxt, M + W - 1.5, y + 1, { align: 'right' }); doc.setFont('helvetica', 'normal'); y += 6; }
    y += 5;
  }
  const porCat = {};
  bs.forEach(b => porCat[b.cat] = (porCat[b.cat] || 0) + (b.pago ? b.pago.valor : b.valor));
  tabela('Por categoria', [{ t: 'Categoria', w: 120 }, { t: '% do mês', w: 30, r: 1 }, { t: 'Valor', w: W - 150, r: 1 }],
    Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([c, v]) => [cat(c).nome, Math.round(v / (total || 1) * 100) + '%', money(v)]), `Total: ${money(total)}`);
  tabela('Contas do mês', [{ t: 'Venc.', w: 12 }, { t: 'Descrição', w: 42 }, { t: 'Categoria', w: 30 }, { t: 'Valor', w: 22, r: 1 }, { t: 'Situação', w: 17 }, { t: 'Pago em', w: 14 }, { t: 'Valor pago', w: 22, r: 1 }, { t: 'Forma', w: W - 159 }],
    bs.map(b => [ddmm(b.venc), titulo(b) + (b.parcelas > 1 ? ` (${b.parcela}/${b.parcelas})` : ''), cat(b.cat).nome, money(b.valor), b.pago ? 'Paga' : b.venc < t ? 'Atrasada' : 'A pagar', b.pago ? ddmm(b.pago.data) : '', b.pago ? money(b.pago.valor) : '', b.pago?.forma || '']));
  tabela('Entradas do mês', [{ t: 'Data', w: 16 }, { t: 'Descrição', w: 70 }, { t: 'Tipo', w: 40 }, { t: 'Situação', w: 26 }, { t: 'Valor', w: W - 152, r: 1 }],
    ents.map(e => [ddmm(e.data), e.desc || '', (ENT[e.tipo] || ENT.outros).nome, e.recebido ? 'Recebido' : 'A receber', money(e.valor)]), `Recebido: ${money(rec)}`);
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFontSize(8); doc.setTextColor(140); doc.text(`Contas a Pagar · página ${i} de ${n}`, 105, 292, { align: 'center' }); }
  await entregar(`relatorio-${mk}.pdf`, doc.output('blob'), 'application/pdf');
}

/* ================= pagar ================= */
function pagar(lista) {
  lista = lista.filter(b => b && !b.pago);
  if (!lista.length) return;
  const um = lista.length === 1, b0 = lista[0];
  const p = { data: today(), valor: b0.valor, forma: S.cfg.forma || 'Pix', comp: [] };
  const temp = {};
  const sh = sheet({
    title: um ? 'Pagar conta' : `Pagar ${lista.length} contas`, right: 'Confirmar', onRight: () => ok(), short: true,
    body: `
      <div class="list">${um ? `<div class="row">${catIco(b0.cat, 'sm')}<span class="mid"><span class="t">${esc(titulo(b0))}</span><span class="s">Vencimento ${ddmmyy(b0.venc)}</span></span><span class="v">${money(b0.valor)}</span></div>`
        : `<div class="row">${ic('check', 22)}<span class="mid"><span class="t">${plural(lista.length, 'conta', 'contas')}</span><span class="s">${esc([...new Set(lista.map(titulo))].slice(0, 3).join(', '))}${lista.length > 3 ? '…' : ''}</span></span><span class="v">${money(sum(lista))}</span></div>`}</div>
      <div class="lbl">Pagamento</div>
      <div class="list">
        <div class="field"><label for="p-data">Pago em</label><input id="p-data" type="date" value="${p.data}"></div>
        ${um ? `<div class="field"><label for="p-valor">Valor pago</label><input id="p-valor" inputmode="numeric" value="${fmtInput(p.valor)}"></div>` : ''}
      </div>
      ${um ? `<p class="help" id="p-help">Pagou com juros, multa ou desconto? Mude o valor pago.</p>` : `<p class="help">Cada conta fica com o seu valor original. Se alguma teve juros, pague essa separadamente.</p>`}
      <div class="lbl">Como pagou</div>
      <div class="chips" id="p-forma">${FORMAS.map(fm => `<button type="button" class="chip ${fm === p.forma ? 'on' : ''}" data-f="${fm}">${fm}</button>`).join('')}</div>
      <div class="lbl">Comprovante (opcional)</div>
      <div id="p-fotos"></div>
      <p class="help">Foto ou print do comprovante do Pix/banco. Ajuda se cobrarem de novo.</p>
      <button class="btn green" type="button" id="p-ok">${ic('check', 22, 2.5)} Confirmar pagamento</button>`,
  });
  const B = sh.b;
  $('#p-data', B).onchange = e => p.data = e.target.value || today();
  if (um) moneyInput($('#p-valor', B), c => {
    p.valor = c;
    const d = c - b0.valor;
    $('#p-help', B).innerHTML = d > 0 ? `<span style="color:var(--red)">Juros/multa de ${money(d)}.</span>` : d < 0 ? `<span style="color:var(--green)">Desconto de ${money(-d)}.</span>` : 'Pagou com juros, multa ou desconto? Mude o valor pago.';
  });
  const fotosP = async () => { $('#p-fotos', B).innerHTML = await fotosHTML(p.comp, true, temp); };
  fotosP();
  $('#p-fotos', B).onclick = e => {
    const v = e.target.closest('[data-foto]'), r = e.target.closest('[data-rmfoto]');
    if (r) { p.comp = p.comp.filter(x => x !== r.dataset.rmfoto); fotosP(); } else if (v) verFoto(v.dataset.foto, temp);
  };
  $('#p-fotos', B).onchange = async e => {
    if (!e.target.matches('[data-addfoto]')) return;
    for (const file of e.target.files) { const id = uid(); temp[id] = await comprimir(file); p.comp.push(id); }
    fotosP();
  };
  $('#p-forma', B).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; p.forma = b.dataset.f; $$('.chip', B).forEach(x => x.classList.toggle('on', x === b)); };
  $('#p-ok', B).onclick = () => ok();
  async function ok() {
    if (um && !p.valor) { toast('Digite o valor pago.'); return; }
    const antes = lista.map(b => ({ ...b }));
    if (p.comp.length) await DB.put('photos', p.comp.map(id => ({ id, blob: temp[id] })));
    lista.forEach(b => b.pago = { data: p.data, valor: um ? p.valor : b.valor, forma: p.forma, comp: [...p.comp] });
    await saveBills(lista);
    S.cfg.forma = p.forma; saveCfg();
    S.sel = null;
    sh.close(true);
    sheets.forEach(s => s.refresh?.());
    render();
    toast(um ? 'Conta paga!' : `${lista.length} contas pagas!`, async () => { await saveBills(antes); sheets.forEach(s => s.refresh?.()); render(); });
  }
}

/* ================= arquivos: backup, planilha, calendário ================= */
async function entregar(nome, blob, tipo) {
  const file = new File([blob], nome, { type: tipo });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: nome }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
const blobToData = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
const dataToBlob = async d => (await fetch(d)).blob();

/* ---- teste: qual jeito de abrir o Calendário funciona neste iPhone ---- */
function icsTeste(letra) {
  const amanha = addDays(today(), 1).replace(/-/g, '');
  const depois = addDays(today(), 2).replace(/-/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Contas a Pagar//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:teste-${letra}-${Date.now()}@contas-a-pagar`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${amanha}`, `DTEND;VALUE=DATE:${depois}`, `SUMMARY:TESTE jeito ${letra} - Contas a Pagar`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Teste', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function testarCalendario() {
  const jeitos = [
    ['A', 'Abrir pelo app (jeito atual)'],
    ['B', 'Menu Compartilhar'],
    ['C', 'Abrir como “data”'],
    ['D', 'Abrir como arquivo temporário'],
    ['E', 'Arquivo fixo do site'],
    ['F', 'Arquivo fixo por outro endereço'],
  ];
  const sh = sheet({ title: 'Testar lembrete', left: 'Fechar', body: `
    <p class="help" style="margin-top:0">Toque em cada botão, um de cada vez. Se aparecer a tela do Calendário, toque em <b>Adicionar</b>.
    Depois abra o app <b>Calendário</b> e veja ${'amanhã'} (os jeitos E e F aparecem no dia 16/12): cada teste aparece com a letra dele, ex.: “TESTE jeito B”.<br><br>
    Depois me diga <b>quais letras apareceram no Calendário</b>.</p>
    <div class="list">${jeitos.map(([l, t]) => `<button class="row" data-j="${l}" style="width:100%;text-align:left;padding:14px 16px;font-size:calc(17px * var(--fs))"><b style="color:var(--blue);margin-right:10px">${l}</b>${t}</button>`).join('')}</div>` });
  sh.b.onclick = async e => {
    const b = e.target.closest('[data-j]'); if (!b) return;
    const l = b.dataset.j, texto = icsTeste(l), blob = new Blob([texto], { type: 'text/calendar' });
    try {
      if (l === 'A') {
        const c = await caches.open('contas-arquivos');
        await c.put('lembretes.ics', new Response(texto, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
        location.href = 'lembretes.ics?v=' + Date.now();
      } else if (l === 'B') {
        const file = new File([blob], 'lembrete-teste.ics', { type: 'text/calendar' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else toast('Este iPhone não deixou compartilhar o arquivo');
      } else if (l === 'C') {
        location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(texto);
      } else if (l === 'D') {
        location.href = URL.createObjectURL(blob);
      } else if (l === 'E') {
        window.open('cal/teste.ics', '_blank');
      } else if (l === 'F') {
        window.open('https://cdn.jsdelivr.net/gh/guiohashi-jpg/contas-a-pagar@main/cal/teste.ics', '_blank');
      }
    } catch (err) { if (err?.name !== 'AbortError') toast('Jeito ' + l + ' deu erro: ' + (err?.message || err)); }
  };
}

async function fazerBackup() {
  toast('Preparando backup…');
  const fotos = await DB.all('photos');
  const dados = {
    app: 'contas-a-pagar', versao: 1, criado: new Date().toISOString(),
    bills: S.bills, recs: S.recs, entradas: S.entradas, cfg: { ...S.cfg, pin: null, bio: null },
    fotos: await Promise.all(fotos.map(async f => ({ id: f.id, data: await blobToData(f.blob) }))),
  };
  const nome = `contas-backup-${today()}.json`;
  if (await entregar(nome, new Blob([JSON.stringify(dados)], { type: 'application/json' }), 'application/json')) {
    S.cfg.backup = Date.now(); await saveCfg(); render(); toast('Backup pronto. Guarde o arquivo em lugar seguro.');
  }
}
function restaurar() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const file = inp.files[0];
    if (!file) return;
    let d;
    try { d = JSON.parse(await file.text()); } catch { return ask('Arquivo inválido', 'Esse arquivo não é um backup do Contas a Pagar.'); }
    if (d.app !== 'contas-a-pagar' || !Array.isArray(d.bills)) return ask('Arquivo inválido', 'Esse arquivo não é um backup do Contas a Pagar.');
    const ok = await ask('Restaurar backup?', `O backup de ${esc(ddmmyy(d.criado.slice(0, 10)))} tem ${plural(d.bills.length, 'conta', 'contas')}. As contas atuais deste iPhone serão <b>substituídas</b>.`, [{ t: 'Cancelar', v: false }, { t: 'Restaurar', v: true, c: 'danger' }]);
    if (!ok) return;
    await Promise.all(['bills', 'recs', 'photos', 'entradas'].map(DB.clear));
    const fotos = await Promise.all((d.fotos || []).map(async f => ({ id: f.id, blob: await dataToBlob(f.data) })));
    if (fotos.length) await DB.put('photos', fotos);
    if (d.bills.length) await DB.put('bills', d.bills);
    if (d.recs?.length) await DB.put('recs', d.recs);
    if (d.entradas?.length) await DB.put('entradas', d.entradas);
    S.cfg = { ...S.cfg, ...d.cfg, id: 'cfg', pin: S.cfg.pin, bio: S.cfg.bio, visto: true };
    await saveCfg();
    fotoURLs.clear();
    S.bills = d.bills; S.recs = d.recs || []; S.entradas = d.entradas || [];
    await gerarFixas();
    render(); toast(`Backup restaurado: ${plural(d.bills.length, 'conta', 'contas')}`);
  };
  inp.click();
}
async function planilha(lista = S.bills, nome = `contas-${today()}.csv`) {
  const c = v => { v = String(v ?? ''); return /[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
  const n = v => v == null ? '' : NUM.format(v / 100);
  const head = ['Vencimento', 'Descrição', 'Categoria', 'Local', 'Valor', 'Parcela', 'Nº nota/boleto', 'Situação', 'Pago em', 'Valor pago', 'Forma', 'Código', 'Observação'];
  const rows = [...lista].sort(sortVenc).map(b => [ddmmyy(b.venc), titulo(b), cat(b.cat).nome, b.local, n(b.valor), b.parcelas > 1 ? `${b.parcela}/${b.parcelas}` : b.rec ? 'fixa' : '', b.nota, b.pago ? 'Paga' : b.venc < today() ? 'Atrasada' : 'A pagar', b.pago ? ddmmyy(b.pago.data) : '', b.pago ? n(b.pago.valor) : '', b.pago?.forma || '', b.codigo, b.obs].map(c).join(';'));
  await entregar(nome, new Blob(['\ufeff' + [head.join(';'), ...rows].join('\r\n')], { type: 'text/csv' }), 'text/csv');
}
// Próxima data de uma conta fixa (hoje ou depois)
function proximaFixa(r) {
  const t = today();
  const ja = S.bills.filter(b => b.rec === r.id && b.venc >= t && !b.pago).map(b => b.venc).sort()[0];
  if (ja) return ja;
  let d = addMonths(t.slice(0, 7) + '-01', 0, r.dia);
  return d >= t ? d : addMonths(t.slice(0, 7) + '-01', 1, r.dia);
}
function baixarICS(lista, recs = [], silencioso = false) {
  const t = today();
  lista = lista.filter(b => !b.pago && b.venc >= t);
  recs = recs.filter(r => !r.parado);
  if (!lista.length && !recs.length) return silencioso ? null : ask('Nada para lembrar', 'Não há contas futuras pendentes. Contas atrasadas aparecem no início do app.');
  const e = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const st = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Contas a Pagar//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Contas a Pagar'];
  for (const b of lista) {
    const txt = `${titulo(b)} – ${money(b.valor)}`;
    L.push('BEGIN:VEVENT', `UID:${b.id}@contas-a-pagar`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${b.venc.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(b.venc, 1).replace(/-/g, '')}`,
      `SUMMARY:${e('Pagar: ' + txt)}`, `DESCRIPTION:${e([cat(b.cat).nome, b.local, b.parcelas > 1 ? `Parcela ${b.parcela}/${b.parcelas}` : '', b.nota ? 'Nota ' + b.nota : '', b.codigo ? 'Código: ' + b.codigo : ''].filter(Boolean).join('\n'))}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Vence em 2 dias: ' + txt)}`, 'TRIGGER:-PT39H', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Vence hoje: ' + txt)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
  }
  // contas fixas: um evento que se repete todo mês, para sempre
  for (const r of recs) {
    const ini = proximaFixa(r), txt = `${titulo(r)} – ${money(r.valor)}`;
    const regra = r.dia <= 28 ? `FREQ=MONTHLY;BYMONTHDAY=${r.dia}` : `FREQ=MONTHLY;BYMONTHDAY=${r.dia},-1;BYSETPOS=1`;
    L.push('BEGIN:VEVENT', `UID:fixa-${r.id}@contas-a-pagar`, `DTSTAMP:${st}`, `DTSTART;VALUE=DATE:${ini.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${addDays(ini, 1).replace(/-/g, '')}`,
      `RRULE:${regra}`, `SUMMARY:${e('Pagar: ' + txt)}`, `DESCRIPTION:${e([cat(r.cat).nome, r.local, 'Conta fixa: todo dia ' + r.dia].join('\n'))}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Vence em 2 dias: ' + txt)}`, 'TRIGGER:-PT39H', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${e('Vence hoje: ' + txt)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  const texto = L.join('\r\n');
  const n = lista.length + recs.length;
  const msg = n === 1 ? 'Toque em “Adicionar” para o iPhone te avisar 2 dias antes' : `Toque em “Adicionar todos” para o iPhone te avisar 2 dias antes`;
  // O iPhone abre o Calendário quando recebe um endereço .ics de verdade.
  // O service worker guarda o arquivo e o entrega como se viesse da internet.
  if (navigator.serviceWorker?.controller && window.caches) {
    caches.open('contas-arquivos')
      .then(c => c.put('lembretes.ics', new Response(texto, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } })))
      .then(() => fetch('lembretes.ics?checar=' + Date.now(), { redirect: 'manual' }))
      .then(r => {
        if (!r.ok || !/calendar/.test(r.headers.get('Content-Type') || '')) throw new Error('sem arquivo');
        toast(msg); location.href = 'lembretes.ics?v=' + Date.now();
      })
      .catch(() => entregar('lembretes-contas.ics', new Blob([texto], { type: 'text/calendar' }), 'text/calendar'));
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: 'text/calendar' }));
  document.body.appendChild(a); a.click(); a.remove();
  toast(msg);
}

/* ================= ajustes: telas auxiliares ================= */
function comoFunciona() {
  sheet({
    title: 'Como usar', left: 'Fechar', body: `<ol class="steps">
      <li><span><b>Lance a conta</b><span>Toque no botão azul <b>+</b>. Digite o valor, escolha o que é e a data de vencimento. Pode tirar foto do boleto.</span></span></li>
      <li><span><b>Atalho: foto do boleto</b><span>No formulário, toque em “Foto do boleto”. O app lê o código de barras (ou o QR Code do Pix) e preenche valor e vencimento sozinho.</span></span></li>
      <li><span><b>Parcelado ou todo mês?</b><span>Ligue “Parcelado” e o app divide sozinho. Confira as datas e os valores com a nota. Ligue “Conta fixa” para aluguel, luz, funcionários…</span></span></li>
      <li><span><b>Pague com um toque</b><span>Toque no círculo ao lado da conta. Se pagou com juros, mude o valor. Para pagar várias, use “Selecionar” ou “Pagar todas”.</span></span></li>
      <li><span><b>Fique de olho no início</b><span>Vermelho = atrasada. Laranja = vence em até 2 dias. Verde = paga.</span></span></li>
      <li><span><b>Lembretes automáticos</b><span>Ao salvar uma conta, o Calendário do iPhone abre: toque em “Adicionar” e ele avisa 2 dias antes. Contas fixas se repetem todo mês sozinhas.</span></span></li>
      <li><span><b>Entradas e saldo</b><span>Em Relatórios, lance o que entra (pacientes, convênios) e veja quanto sobrou no mês. Lá também sai o PDF para o contador.</span></span></li>
      <li><span><b>Faça backup toda semana</b><span>As contas ficam só neste iPhone. Ajustes › Fazer backup e guarde o arquivo no iCloud Drive.</span></span></li>
    </ol>`,
  });
}
function comoInstalar() {
  sheet({
    title: 'Instalar no iPhone', left: 'Fechar', short: true, body: `<ol class="steps">
      <li><span><b>Abra no Safari</b><span>Precisa ser o Safari (a bússola azul).</span></span></li>
      <li><span><b>Toque em Compartilhar</b><span>O quadrado com a seta para cima ${ic('share', 16)} na barra de baixo.</span></span></li>
      <li><span><b>“Adicionar à Tela de Início”</b><span>Role a lista para baixo se não aparecer. Depois toque em Adicionar.</span></span></li>
      <li><span><b>Pronto!</b><span>Abra sempre pelo ícone “Contas a Pagar”. Funciona sem internet.</span></span></li>
    </ol>${standalone() ? '<p class="help">O app já está instalado neste iPhone.</p>' : ''}`,
  });
}
function telaFixas() {
  const sh = sheet({ title: 'Contas fixas', left: 'Fechar', body: '' });
  sh.refresh = () => {
    const ativas = S.recs.filter(r => !r.parado);
    sh.b.innerHTML = ativas.length ? `<div class="list">${ativas.map(r => `<button class="row" data-r="${r.id}">${catIco(r.cat, 'sm')}<span class="mid"><span class="t">${esc(titulo(r))}</span><span class="s">Todo dia ${r.dia}${loc().length > 1 ? ' · ' + esc(r.local) : ''}</span></span><span class="v">${money(r.valor)}</span><span class="chev">${ic('chevR', 18)}</span></button>`).join('')}</div>
      <p class="help">Para criar uma conta fixa, toque em + e ligue “Conta fixa”.</p>`
      : `<div class="empty">${catIco('outros').replace(/background:[^"]+/, 'background:var(--blue)').replace(P.dots, P.repeat)}<b>Nenhuma conta fixa</b><p>Para aluguel, luz, internet, funcionários: toque em + e ligue “Conta fixa”.</p></div>`;
  };
  sh.b.onclick = e => { const r = e.target.closest('[data-r]'); if (r) editarFixa(S.recs.find(x => x.id === r.dataset.r), sh); };
  sh.refresh();
}
function editarFixa(r, pai) {
  const f = { valor: r.valor, dia: r.dia, cat: r.cat, local: r.local, desc: r.desc };
  const sh = sheet({
    title: 'Conta fixa', right: 'Salvar', onRight: () => ok(), body: `
    <div class="money"><label for="r-valor">Valor todo mês</label><div class="in"><span>R$</span><input id="r-valor" inputmode="numeric" value="${fmtInput(f.valor)}"></div></div>
    <div class="lbl">Detalhes</div>
    <div class="list">
      <div class="field"><label for="r-desc">Descrição</label><input id="r-desc" value="${esc(f.desc)}" placeholder="${esc(cat(f.cat).nome)}"></div>
      <div class="field"><label for="r-dia">Vence todo dia</label><select id="r-dia">${[...Array(31)].map((_, i) => `<option ${i + 1 === f.dia ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></div>
      <div class="field"><label for="r-cat">Categoria</label><select id="r-cat">${cats().map(c => `<option value="${c.id}" ${c.id === f.cat ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></div>
      ${loc().length > 1 ? `<div class="field"><label for="r-loc">Onde</label><select id="r-loc">${loc().map(l => `<option ${l === f.local ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>` : ''}
    </div>
    <p class="help">As mudanças valem para as contas deste mês em diante que ainda não foram pagas.</p>
    <button class="btn" id="r-ok">${ic('check', 20, 2.5)} Salvar</button>
    <button class="btn red" id="r-stop">${ic('x', 20)} Parar de repetir</button>`,
  });
  moneyInput($('#r-valor', sh.b), c => f.valor = c);
  $('#r-ok', sh.b).onclick = () => ok();
  $('#r-stop', sh.b).onclick = async () => {
    const futuras = S.bills.filter(b => b.rec === r.id && !b.pago && b.venc >= today());
    if (!(await ask('Parar de repetir?', `A conta não será mais criada.${futuras.length ? ` ${plural(futuras.length, 'conta futura ainda não paga será apagada', 'contas futuras ainda não pagas serão apagadas')}.` : ''} As já pagas continuam no histórico.`, [{ t: 'Cancelar', v: false }, { t: 'Parar', v: true, c: 'danger' }]))) return;
    r.parado = true; await saveRec(r); await delBills(futuras.map(b => b.id));
    sh.close(true); pai.refresh(); render(); toast('Conta fixa encerrada');
  };
  async function ok() {
    if (!f.valor) return toast('Digite o valor.');
    Object.assign(r, { valor: f.valor, desc: $('#r-desc', sh.b).value.trim(), dia: Number($('#r-dia', sh.b).value), cat: $('#r-cat', sh.b).value, local: $('#r-loc', sh.b)?.value || r.local });
    await saveRec(r);
    const mk = today().slice(0, 7);
    const afetadas = S.bills.filter(b => b.rec === r.id && !b.pago && b.mes >= mk).map(b => ({ ...b, valor: r.valor, desc: r.desc, cat: r.cat, local: r.local, venc: addMonths(b.mes + '-01', 0, r.dia) }));
    await saveBills(afetadas);
    sh.close(true); pai.refresh(); render(); toast('Conta fixa atualizada');
  }
}
function telaCategorias() {
  const sh = sheet({ title: 'Categorias', left: 'Fechar', body: '' });
  sh.refresh = () => {
    sh.b.innerHTML = `<div class="list">${cats().map(c => {
      const extra = S.cfg.cats.some(x => x.id === c.id);
      return `<div class="row">${catIco(c.id, 'sm')}<span class="mid"><span class="t">${esc(c.nome)}</span></span>${extra ? `<button class="link" style="color:var(--red)" data-del="${c.id}" aria-label="Apagar ${esc(c.nome)}">${ic('trash', 20)}</button>` : ''}</div>`;
    }).join('')}</div>
    <button class="btn" id="c-add">${ic('plus', 20, 2.5)} Nova categoria</button>`;
  };
  sh.b.onclick = async e => {
    if (e.target.closest('#c-add')) {
      const nome = await ask('Nova categoria', 'Ex.: Dentista parceiro, Escola, Plano de saúde', [{ t: 'Cancelar', v: false }, { t: 'Criar', v: true, c: 'b' }], { ph: 'Nome' });
      if (!nome) return;
      S.cfg.cats.push({ id: 'c-' + uid().slice(0, 8), nome: nome.slice(0, 40), cor: EXTRA_CORES[S.cfg.cats.length % EXTRA_CORES.length], ic: 'tag' });
      await saveCfg(); sh.refresh(); toast('Categoria criada');
    }
    const d = e.target.closest('[data-del]');
    if (d) {
      const usadas = S.bills.filter(b => b.cat === d.dataset.del).length;
      if (!(await ask('Apagar categoria?', usadas ? `${plural(usadas, 'conta usa', 'contas usam')} essa categoria e ${usadas === 1 ? 'vai' : 'vão'} para “Outros”.` : '', [{ t: 'Cancelar', v: false }, { t: 'Apagar', v: true, c: 'danger' }]))) return;
      const mud = S.bills.filter(b => b.cat === d.dataset.del).map(b => ({ ...b, cat: 'outros' }));
      await saveBills(mud);
      S.recs.filter(r => r.cat === d.dataset.del).forEach(r => { r.cat = 'outros'; saveRec(r); });
      S.cfg.cats = S.cfg.cats.filter(c => c.id !== d.dataset.del);
      await saveCfg(); sh.refresh(); render();
    }
  };
  sh.refresh();
}
function telaLocais() {
  const sh = sheet({ title: 'Locais', left: 'Fechar', body: '' });
  sh.refresh = () => {
    sh.b.innerHTML = `<div class="list">${loc().map((l, i) => `<div class="row plain"><span class="mid"><span class="t">${esc(l)}</span><span class="s">${plural(S.bills.filter(b => b.local === l).length, 'conta', 'contas')}</span></span><button class="link" data-ren="${i}">Renomear</button>${loc().length > 1 ? `<button class="link" style="color:var(--red);margin-left:12px" data-del="${i}" aria-label="Apagar ${esc(l)}">${ic('trash', 20)}</button>` : ''}</div>`).join('')}</div>
    <p class="help">Com um só local, o app esconde o filtro e o campo “Onde”.</p>
    <button class="btn" id="l-add">${ic('plus', 20, 2.5)} Novo local</button>`;
  };
  sh.b.onclick = async e => {
    if (e.target.closest('#l-add')) {
      const n = await ask('Novo local', 'Ex.: Consultório 2', [{ t: 'Cancelar', v: false }, { t: 'Criar', v: true, c: 'b' }], { ph: 'Nome' });
      if (n && !loc().includes(n)) { S.cfg.locais.push(n.slice(0, 30)); await saveCfg(); sh.refresh(); render(); }
    }
    const r = e.target.closest('[data-ren]');
    if (r) {
      const velho = loc()[r.dataset.ren];
      const n = await ask('Renomear local', '', [{ t: 'Cancelar', v: false }, { t: 'Salvar', v: true, c: 'b' }], { value: velho });
      if (!n || n === velho || loc().includes(n)) return;
      S.cfg.locais[r.dataset.ren] = n.slice(0, 30);
      await saveBills(S.bills.filter(b => b.local === velho).map(b => ({ ...b, local: n })));
      for (const x of S.recs.filter(x => x.local === velho)) { x.local = n; await saveRec(x); }
      if (S.filtro === velho) S.filtro = n;
      await saveCfg(); sh.refresh(); render();
    }
    const d = e.target.closest('[data-del]');
    if (d) {
      const velho = loc()[d.dataset.del], outro = loc().find(l => l !== velho);
      const n = S.bills.filter(b => b.local === velho).length;
      if (!(await ask(`Apagar “${esc(velho)}”?`, n ? `${plural(n, 'conta vai', 'contas vão')} para “${esc(outro)}”.` : '', [{ t: 'Cancelar', v: false }, { t: 'Apagar', v: true, c: 'danger' }]))) return;
      await saveBills(S.bills.filter(b => b.local === velho).map(b => ({ ...b, local: outro })));
      for (const x of S.recs.filter(x => x.local === velho)) { x.local = outro; await saveRec(x); }
      S.cfg.locais = S.cfg.locais.filter(l => l !== velho);
      if (S.filtro === velho) S.filtro = '';
      await saveCfg(); sh.refresh(); render();
    }
  };
  sh.refresh();
}

/* ================= senha ================= */
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('contas:' + s)))].map(b => b.toString(16).padStart(2, '0')).join('');
function teclado({ titulo, sub = '', cancel = false, esqueci = false, bio = false }) {
  return new Promise(res => {
    const el = document.createElement('div');
    el.className = 'lock';
    let v = '';
    el.innerHTML = `${ic('lock', 34)}<h2>${esc(titulo)}</h2><p class="help" style="margin:0;text-align:center">${sub}</p><div class="pdots">${'<i></i>'.repeat(4)}</div>
      ${bio ? `<button class="link b" data-k="bio" style="font-size:17px">${ic('face', 24)} Usar Face ID</button>` : ''}
      <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button class="t" data-k="x">${cancel ? 'Cancelar' : esqueci ? 'Esqueci' : ''}</button><button data-k="0">0</button><button class="t" data-k="del" aria-label="Apagar">${ic('chevL', 26)}</button></div>`;
    document.body.appendChild(el);
    const dots = $$('.pdots i', el);
    el.api = { erro() { $('.pdots', el).classList.remove('shake'); void el.offsetWidth; $('.pdots', el).classList.add('shake'); v = ''; dots.forEach(d => d.classList.remove('on')); }, close() { el.remove(); } };
    el.onclick = e => {
      const k = e.target.closest('[data-k]')?.dataset.k;
      if (!k) return;
      if (k === 'x') { if (cancel || esqueci) res({ acao: cancel ? 'cancel' : 'esqueci', el: el.api }); return; }
      if (k === 'bio') { res({ acao: 'bio', el: el.api }); return; }
      if (k === 'del') v = v.slice(0, -1); else if (v.length < 4) v += k;
      dots.forEach((d, i) => d.classList.toggle('on', i < v.length));
      if (v.length === 4) { const pin = v; setTimeout(() => res({ pin, el: el.api }), 120); }
    };
  });
}
async function bloquear() {
  if (!S.cfg.pin || S.locked) return;
  S.locked = true;
  for (;;) {
    const r = await teclado({ titulo: 'Digite a senha', sub: 'Contas a Pagar', esqueci: true, bio: !!(S.cfg.bio && S.bioOk) });
    if (r.acao === 'bio') {
      if (await bioUsar()) { r.el.close(); S.locked = false; return; }
      r.el.close(); continue;
    }
    if (r.acao === 'esqueci') {
      r.el.close();
      const ok = await ask('Esqueceu a senha?', 'Por segurança, a única forma é <b>apagar todas as contas deste iPhone</b>. Depois você pode restaurar um backup.', [{ t: 'Tentar de novo', v: false, c: 'b' }, { t: 'Apagar tudo', v: true, c: 'danger' }]);
      if (ok) { await apagarTudo(true); S.locked = false; return; }
      continue;
    }
    if (await hash(r.pin) === S.cfg.pin) { r.el.close(); S.locked = false; return; }
    r.el.erro();
    await new Promise(z => setTimeout(z, 450));
    r.el.close();
  }
}
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function bioDisponivel() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
}
// O Face ID é usado só como “chave” para destravar o app neste iPhone; nada sai do aparelho.
async function bioUsar() {
  try {
    const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(S.cfg.bio), transports: ['internal'] }], userVerification: 'required', timeout: 60000 } });
    return !!a;
  } catch { return false; }
}
async function configurarBio() {
  if (S.cfg.bio) {
    if (!(await ask('Desligar Face ID?', 'O app vai pedir só a senha de 4 números.', [{ t: 'Cancelar', v: false }, { t: 'Desligar', v: true, c: 'danger' }]))) return;
    S.cfg.bio = null; await saveCfg(); render(); return toast('Face ID desligado');
  }
  try {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Contas a Pagar' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'Contas a Pagar', displayName: 'Contas a Pagar' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none' } });
    S.cfg.bio = b64(cred.rawId); await saveCfg(); render(); toast('Face ID ligado');
  } catch { ask('Não deu para ligar o Face ID', 'Confira se o Face ID está ativo em Ajustes do iPhone › Face ID e Código. A senha de 4 números continua funcionando.'); }
}
async function configurarPin() {
  if (S.cfg.pin) {
    const a = await ask('Senha', '', [{ t: 'Mudar senha', v: 'mudar' }, { t: 'Desligar senha', v: 'off', c: 'danger' }, { t: 'Cancelar', v: null, c: 'b' }]);
    if (!a) return;
    const r = await teclado({ titulo: 'Senha atual', cancel: true });
    r.el.close();
    if (r.acao) return;
    if (await hash(r.pin) !== S.cfg.pin) return toast('Senha errada');
    if (a === 'off') { S.cfg.pin = null; S.cfg.bio = null; await saveCfg(); render(); return toast('Senha desligada'); }
  }
  const r1 = await teclado({ titulo: 'Crie uma senha', sub: '4 números. Anote em lugar seguro: se esquecer, só apagando as contas.', cancel: true });
  r1.el.close();
  if (r1.acao) return;
  const r2 = await teclado({ titulo: 'Repita a senha', cancel: true });
  r2.el.close();
  if (r2.acao) return;
  if (r1.pin !== r2.pin) return ask('As senhas não são iguais', 'Tente de novo.');
  S.cfg.pin = await hash(r1.pin); await saveCfg(); render(); toast('Senha ligada');
}

/* ================= exemplos / apagar ================= */
async function carregarExemplos() {
  const t = today(), ex = { exemplo: true, codigo: '', obs: '', fotos: [] };
  const L = [];
  const add = (o) => L.push({ ...ex, ...o, id: uid(), pago: o.pago || null, criado: Date.now() + L.length });
  const g1 = uid();
  [0, 1, 2].forEach(i => add({ valor: 84590, cat: 'material', local: 'Consultório', desc: 'Dental Speed – resinas e luvas', nota: '004512', venc: addDays(t, -6 + i * 30), grupo: g1, parcela: i + 1, parcelas: 3 }));
  add({ valor: 31000, cat: 'impostos', local: 'Consultório', desc: 'ISS', venc: addDays(t, -2) });
  add({ valor: 41235, cat: 'energia', local: 'Consultório', desc: 'Luz do consultório', venc: addDays(t, 1), codigo: '83640000004-1 12350138000-8 12345678901-2 34567890123-4' });
  const g2 = uid();
  [0, 1].forEach(i => add({ valor: 60000, cat: 'lab', local: 'Consultório', desc: 'Prótese – paciente Ana', venc: addDays(t, 4 + i * 15), grupo: g2, parcela: i + 1, parcelas: 2 }));
  add({ valor: 69000, cat: 'condominio', local: 'Casa', desc: 'Condomínio', venc: addDays(t, 9) });
  add({ valor: 12990, cat: 'internet', local: 'Consultório', desc: 'Internet e telefone', venc: addDays(t, -8), pago: { data: addDays(t, -9), valor: 12990, forma: 'Débito automático' } });
  add({ valor: 9840, cat: 'agua', local: 'Casa', desc: 'Água de casa', venc: addDays(t, -4), pago: { data: addDays(t, -2), valor: 10236, forma: 'Pix' } });
  add({ valor: 45780, cat: 'cartao', local: 'Casa', desc: 'Cartão Nubank', venc: addMonths(t, -1), pago: { data: addMonths(t, -1), valor: 45780, forma: 'Pix' } });
  add({ valor: 158000, cat: 'material', local: 'Consultório', desc: 'Dental Cremer', venc: addMonths(t, -2), pago: { data: addMonths(t, -2), valor: 158000, forma: 'Boleto' } });
  const rec = { ...ex, id: uid(), valor: 280000, cat: 'aluguel', local: 'Consultório', desc: 'Aluguel do consultório', dia: 10, inicio: addMonths(t, -2).slice(0, 7), gerados: [], pulados: [], parado: false };
  const rec2 = { ...ex, id: uid(), valor: 195000, cat: 'funcionarios', local: 'Consultório', desc: 'Salário auxiliar', dia: 5, inicio: addMonths(t, -2).slice(0, 7), gerados: [], pulados: [], parado: false };
  await saveRec(rec); await saveRec(rec2);
  for (const [i, [v, tipo, desc, dd, r]] of [[45000, 'particular', 'Maria – restauração', -10, 1], [28000, 'particular', 'João – limpeza', -7, 1], [312000, 'convenio', 'Repasse Odontoprev', -5, 1], [90000, 'particular', 'Carla – clareamento (1/2)', -1, 1], [185000, 'convenio', 'Repasse Amil Dental', 12, 0]].entries())
    await saveEnt({ id: uid(), valor: v, tipo, desc, data: addDays(t, dd), local: 'Consultório', recebido: !!r, criado: Date.now() + i, exemplo: true });
  await saveBills(L);
  await gerarFixas();
  // marca fixas antigas como pagas
  const antigas = S.bills.filter(b => b.rec && b.exemplo && b.venc < t && !b.pago).map(b => ({ ...b, pago: { data: b.venc, valor: b.valor, forma: 'Transferência' } }));
  await saveBills(antigas);
  S.cfg.visto = true; await saveCfg();
  S.tab = 'inicio'; render(false); toast('Contas de exemplo carregadas');
}
async function limparExemplos() {
  if (!(await ask('Apagar exemplos?', 'Só as contas de exemplo serão apagadas. As suas continuam.', [{ t: 'Cancelar', v: false }, { t: 'Apagar', v: true, c: 'danger' }]))) return;
  await delBills(S.bills.filter(b => b.exemplo).map(b => b.id));
  const rs = S.recs.filter(r => r.exemplo);
  await DB.del('recs', rs.map(r => r.id));
  S.recs = S.recs.filter(r => !r.exemplo);
  for (const e of S.entradas.filter(e => e.exemplo)) await delEnt(e.id);
  render(false); toast('Exemplos apagados');
}
async function apagarTudo(semPerguntar) {
  if (!semPerguntar) {
    const v = await ask('Apagar todos os dados?', 'Todas as contas, fotos e contas fixas deste iPhone serão apagadas. Para confirmar, digite APAGAR.', [{ t: 'Cancelar', v: false }, { t: 'Apagar', v: true, c: 'danger' }], { ph: 'APAGAR' });
    if ((v || '').toUpperCase() !== 'APAGAR') return;
  }
  await Promise.all(['bills', 'recs', 'photos', 'entradas'].map(DB.clear));
  S.bills = []; S.recs = []; S.entradas = []; S.cfg.pin = null; S.cfg.bio = null; S.cfg.backup = null; await saveCfg();
  fotoURLs.clear(); render(false); toast('Tudo apagado');
}

/* ================= ações (cliques) ================= */
async function acao(act, ds) {
  const b = ds.id && S.bills.find(x => x.id === ds.id);
  switch (act) {
    case 'tab': S.tab = ds.v; S.sel = null; render(false); scrollTo(0, 0); break;
    case 'open': if (S.sel) { S.sel.has(ds.id) ? S.sel.delete(ds.id) : S.sel.add(ds.id); render(); } else detalhe(ds.id); break;
    case 'toggle': S.sel.has(ds.id) ? S.sel.delete(ds.id) : S.sel.add(ds.id); render(); break;
    case 'quickpay': pagar([b]); break;
    case 'paygroup': pagar(ds.ids.split(',').map(id => S.bills.find(x => x.id === id))); break;
    case 'paysel': pagar(S.bills.filter(x => S.sel.has(x.id))); break;
    case 'selmode': S.sel = S.sel ? null : new Set(); render(); break;
    case 'filtro': S.filtro = ds.v; render(); break;
    case 'goto': $('#' + ds.v)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); break;
    case 'vepagas': S.tab = 'buscar'; S.qModo = 'pagas'; S.q = ''; render(false); scrollTo(0, 0); break;
    case 'calmes': S.cal = addMonths(S.cal + '-01', Number(ds.v)).slice(0, 7); S.calDia = S.cal === today().slice(0, 7) ? today() : S.cal + '-01'; render(); break;
    case 'calhoje': S.cal = today().slice(0, 7); S.calDia = today(); render(); break;
    case 'dia': S.calDia = ds.v; if (!ds.v.startsWith(S.cal)) S.cal = ds.v.slice(0, 7); render(); break;
    case 'novanodia': formConta(null, S.calDia); break;
    case 'qmodo': S.qModo = ds.v; render(); break;
    case 'relmes': S.rel = addMonths(S.rel + '-01', Number(ds.v)).slice(0, 7); render(); break;
    case 'exemplos': carregarExemplos(); break;
    case 'limparexemplos': limparExemplos(); break;
    case 'backup': fazerBackup(); break;
    case 'restaurar': restaurar(); break;
    case 'csv': planilha(); break;
    case 'ics': baixarICS(S.bills.filter(b => !b.rec), S.recs); break;
    case 'testecal': testarCalendario(); break;
    case 'autocal': S.cfg.autoCal = S.cfg.autoCal === false; await saveCfg(); render(); toast(S.cfg.autoCal ? 'Lembrete ao salvar: ligado' : 'Lembrete ao salvar: desligado'); break;
    case 'badge':
      try { const p = await Notification.requestPermission(); if (p === 'granted') { badge(); toast('Número no ícone ligado'); } else toast('Permissão negada. Ative em Ajustes do iPhone › Notificações.'); } catch { toast('Instale o app na Tela de Início para usar isso.'); }
      render(); break;
    case 'pin': configurarPin(); break;
    case 'bio': configurarBio(); break;
    case 'fonte': S.cfg.fonte = Number(ds.v); aplicarFonte(); await saveCfg(); render(); break;
    case 'novaentrada': formEntrada(); break;
    case 'entrada': formEntrada(S.entradas.find(x => x.id === ds.id)); break;
    case 'pdf': relatorioPDF(); break;
    case 'csvmes': planilha(filtrar(S.bills).filter(b => b.venc.startsWith(S.rel)), `contas-${S.rel}.csv`); break;
    case 'fixas': telaFixas(); break;
    case 'categorias': telaCategorias(); break;
    case 'locais': telaLocais(); break;
    case 'comofunciona': comoFunciona(); break;
    case 'instalar': comoInstalar(); break;
    case 'apagartudo': apagarTudo(); break;
  }
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.closest('.sheet-wrap') && !el.closest('.sheet-b')) return;
  if (el.closest('.sheet-b')) { if (el.closest('.sheet-b').onclick) return; }
  e.stopPropagation();
  acao(el.dataset.act, el.dataset);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.row[role=button]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && sheets.length) sheets[sheets.length - 1].close();
});
$('#fab').innerHTML = ic('plus', 30, 2.6);
$('#fab').onclick = () => formConta(null, S.tab === 'calendario' ? S.calDia : null);

/* bloqueia de novo depois de 1 minuto fora do app */
let saiu = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) { saiu = Date.now(); return; }
  if (S.cfg.pin && Date.now() - saiu > 60000) bloquear();
  await gerarFixas(); render();
});

/* ================= início ================= */
(async () => {
  try {
    const [bills, recs, kv, ents] = await Promise.all([DB.all('bills'), DB.all('recs'), DB.get('kv', 'cfg'), DB.all('entradas')]);
    S.bills = bills; S.recs = recs; S.entradas = ents;
    if (kv) S.cfg = { ...S.cfg, ...kv };
  } catch (e) {
    $('#view').innerHTML = `<div class="screen"><h1>Contas a Pagar</h1><div class="note"><span class="ico" style="background:var(--red)">${ic('warn', 18)}</span><span><b>Não consegui abrir o armazenamento</b><p>Se estiver no modo de navegação privada do Safari, abra em uma aba normal.</p></span></div></div>`;
    return;
  }
  aplicarFonte();
  S.bioOk = await bioDisponivel();
  if (S.cfg.pin) bloquear();
  await gerarFixas();
  render(false);
  if (!S.cfg.visto && !S.bills.length) { S.cfg.visto = true; saveCfg(); comoFunciona(); }
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
}
