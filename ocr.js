/* Lê o texto escrito no boleto/nota (OCR, roda dentro do iPhone, sem internet)
   e tira dele: quem cobra, valor, vencimento, número do documento e a linha digitável. */
const LerDocumento = (() => {
  let worker = null;
  const carregarScript = src => new Promise((res, rej) => {
    if (window.Tesseract) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  async function motor() {
    if (worker) return worker;
    await carregarScript('vendor/ocr/tesseract.min.js');
    worker = await Tesseract.createWorker('por', 1, {
      workerPath: 'vendor/ocr/worker.min.js', corePath: 'vendor/ocr/', langPath: 'vendor/ocr',
      gzip: true, workerBlobURL: false,
    });
    return worker;
  }

  // canvas com a imagem reduzida (e girada, se pedido)
  function preparar(img, giro = 0, lado = 2000) {
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
    const c = document.createElement('canvas');
    const deitado = giro % 180 !== 0;
    c.width = deitado ? h : w; c.height = deitado ? w : h;
    const ctx = c.getContext('2d');
    ctx.translate(c.width / 2, c.height / 2); ctx.rotate(giro * Math.PI / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    return c;
  }

  const pontuar = e => (e.valor ? 2 : 0) + (e.venc ? 2 : 0) + (e.nome ? 1 : 0) + (e.linha ? 3 : 0);

  async function lerImagem(img, hoje) {
    const w = await motor();
    let melhor = null;
    for (const giro of [0, 90, 270]) {
      const { data } = await w.recognize(preparar(img, giro));
      const e = extrair(data.text, hoje);
      e.texto = data.text;
      if (!melhor || pontuar(e) > pontuar(melhor)) melhor = e;
      if (pontuar(melhor) >= 4) break; // achou o essencial: não precisa girar
    }
    return melhor;
  }

  /* ---------- tirar os dados do texto ---------- */
  const DINHEIRO = /(?:R\$\s*)?(\d{1,3}(?:[.\s]\d{3})*,\d{2})(?!\d)/g;
  const DATA = /(\d{2})[\/.\-](\d{2})[\/.\-](\d{4}|\d{2})(?!\d)/g;
  const centavos = s => Number(s.replace(/[.\s]/g, '').replace(',', ''));
  const dataISO = (d, m, a) => {
    if (a.length === 2) a = '20' + a;
    const dd = +d, mm = +m;
    if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return null;
    return `${a}-${m}-${d}`;
  };
  const todas = (re, s) => [...s.matchAll(new RegExp(re.source, 'g'))];

  function acharLinha(linhas) {
    // corrige letras que o OCR confunde com números, só dentro de trechos numéricos
    const fix = s => s.replace(/[OoQD]/g, '0').replace(/[Il|]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2');
    const cand = [];
    for (let i = 0; i < linhas.length; i++) {
      for (const l of [linhas[i], linhas[i] + ' ' + (linhas[i + 1] || '')]) {
        for (const m of l.matchAll(/[\dOoQDIl|SBZ][\dOoQDIl|SBZ .\-]{40,}[\dOoQDIl|SBZ]/g)) cand.push(fix(m[0]).replace(/\D/g, ''));
      }
    }
    for (const d of cand) {
      for (const n of [47, 48]) {
        for (let i = 0; i + n <= d.length; i++) {
          const r = Boleto.ler(d.slice(i, i + n));
          if (r && r.ok && r.tipo !== 'pix') return d.slice(i, i + n);
        }
      }
    }
    return null;
  }

  function perto(linhas, rotulo, re, alcance = 2) {
    for (let i = 0; i < linhas.length; i++) {
      const m = linhas[i].match(rotulo);
      if (!m) continue;
      const resto = linhas[i].slice(m.index + m[0].length);
      const r1 = todas(re, resto);
      if (r1.length) return r1[0];
      for (let k = 1; k <= alcance && i + k < linhas.length; k++) {
        const r = todas(re, linhas[i + k]);
        if (r.length) return r[0];
      }
    }
    return null;
  }

  const PEQUENAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'para', 'com']);
  function nomeBonito(s) {
    s = s.replace(/\b(ltda|ltd|me|epp|eireli|s\/?\.?a\.?|s\.a)\b\.?/gi, '').replace(/[\s\-–,.|]+$/, '').replace(/\s{2,}/g, ' ').trim();
    return s.toLowerCase().split(' ').map((p, i) => (i && PEQUENAS.has(p)) ? p : p.charAt(0).toUpperCase() + p.slice(1)).join(' ').slice(0, 60);
  }
  function acharNome(linhas) {
    const rot = /(benefici[áaà]rio|cedente|favorecido|recebedor)(\s+final)?\s*[:\-]?\s*/i;
    for (let i = 0; i < linhas.length; i++) {
      const m = linhas[i].match(rot);
      if (!m) continue;
      let s = linhas[i].slice(m.index + m[0].length);
      if ((s.match(/[A-Za-zÀ-ú]/g) || []).length < 4) s = linhas[i + 1] || '';
      s = s.split(/\bCNPJ\b|\bCPF\b|\d{2}\.?\d{3}\.?\d{3}\s*\/|\s[-–|]\s|\|\s|Autentica|Ag[êe]ncia|C[óo]digo|\bEndere/i)[0];
      s = s.replace(/[^A-Za-zÀ-ú0-9&'. \-]/g, ' ').trim();
      if ((s.match(/[A-Za-zÀ-ú]/g) || []).length >= 3 && !/^(final|sacador|avalista)/i.test(s)) return nomeBonito(s);
    }
    return null;
  }

  function acharDoc(texto, linhas) {
    let m = texto.match(/\d{2}\/\d{2}\/\d{4}\s+([A-Z0-9][\w\/.\-]{0,15})\s+(DM|DS|DMI|DSI|NP|RC|NF|NFE|ME|FAT|DV|DP|CC|OU|OUT|BDP|FS)\b/);
    if (m) return m[1];
    m = texto.match(/n[úu]mero\s+do\s+documento\s*[:\-]?\s*([A-Z0-9][\w\/.\-]{0,15})/i);
    if (m && /\d/.test(m[1])) return m[1];
    m = texto.match(/(?:nota\s+fiscal|NF-?e|NFS-?e|fatura)[^\d\n]{0,20}(\d[\d.\-\/]{0,15}\d)/i);
    if (m) return m[1];
    return null;
  }

  const CATS = [
    [/laborat|prot[ée]s|protetic/i, 'lab'],
    [/dental|odonto|\bdent|implant|cirurg|ortod|radiolog/i, 'material'],
    [/\benel\b|\blight\b|cemig|copel|celesc|cpfl|energia|eletr|equatorial|neoenergia|comg[áa]s|naturgy|elektro/i, 'energia'],
    [/sabesp|saneamento|[áa]gua|cedae|copasa|sanepar|embasa|compesa|corsan|caesb/i, 'agua'],
    [/\bvivo\b|\bclaro\b|\btim\b|\boi\b|\bnet\b|telecom|internet|fibra|telef[ôo]nica/i, 'internet'],
    [/condom[íi]nio/i, 'condominio'],
    [/aluguel|imobili[áa]ria|loca[çc][ãa]o/i, 'aluguel'],
    [/prefeitura|receita federal|\bdarf\b|simples nacional|\biptu\b|\biss\b|\bfgts\b|\binss\b/i, 'impostos'],
    [/cart[ãa]o de cr[ée]dito|nubank|fatura do cart/i, 'cartao'],
    [/supermercado|atacad|mercado/i, 'mercado'],
  ];
  const sugerirCat = s => (CATS.find(([re]) => re.test(s)) || [])[1] || null;

  function extrair(texto, hoje) {
    const linhas = texto.split('\n').map(l => l.trim()).filter(Boolean);
    const out = { linha: acharLinha(linhas), nome: acharNome(linhas), doc: acharDoc(texto, linhas) };
    const vr = perto(linhas, /valor\s+(do\s+)?documento|valor\s+cobrado|valor\s+a\s+pagar|total\s+a\s+pagar|valor\s+total|total\s+da\s+nota|total\s+geral|valor\s+l[íi]quido|\bvalor\b|\btotal\b/i, DINHEIRO, 3);
    if (vr) out.valor = centavos(vr[1]);
    else {
      const todosV = todas(DINHEIRO, texto).map(m => centavos(m[1])).filter(v => v > 0);
      if (todosV.length) out.valor = Math.max(...todosV);
    }
    const dr = perto(linhas, /vencimento|\bvenc\b\.?|vence\s+em|data\s+limite|pagar\s+at[ée]/i, DATA, 2);
    if (dr) out.venc = dataISO(dr[1], dr[2], dr[3]);
    out.cat = out.nome ? sugerirCat(out.nome) : null;
    return out;
  }

  return { lerImagem, extrair, motor, sugerirCat };
})();
