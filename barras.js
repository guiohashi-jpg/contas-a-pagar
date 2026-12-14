/* Leitor próprio do código de barras de boleto (Intercalado 2 de 5, 44 dígitos).
   Feito para imagens pequenas ou borradas (prints de PDF, fotos de longe):
   mede a largura de cada barra com precisão de fração de pixel e, em cada dígito,
   escolhe as 2 barras mais largas entre as 5 — não depende de um limiar fixo.
   O resultado só é aceito se passar no dígito verificador do boleto. */
const LeitorBarras = (() => {
  const PAD = ['nnwwn', 'wnnnw', 'nwnnw', 'wwnnn', 'nnwnw', 'wnwnn', 'nwwnn', 'nnnww', 'wnnwn', 'nwnwn'];
  const ELEM = 4 + 22 * 10 + 3; // início + 22 pares + fim

  // Converte um perfil (claro = alto) em larguras alternadas barra/espaço
  function larguras(perfil) {
    let mn = Infinity, mx = -Infinity;
    for (const v of perfil) { if (v < mn) mn = v; if (v > mx) mx = v; }
    const delta = (mx - mn) * 0.08;
    if (delta <= 0) return null;
    // extremos alternados com histerese (picos claros e vales escuros)
    const ext = []; // {i, v, escuro}
    let busca = 'min', cand = { i: 0, v: perfil[0] };
    for (let i = 1; i < perfil.length; i++) {
      const v = perfil[i];
      if (busca === 'min') {
        if (v < cand.v) cand = { i, v };
        else if (v > cand.v + delta) { ext.push({ ...cand, escuro: true }); busca = 'max'; cand = { i, v }; }
      } else {
        if (v > cand.v) cand = { i, v };
        else if (v < cand.v - delta) { ext.push({ ...cand, escuro: false }); busca = 'min'; cand = { i, v }; }
      }
    }
    // bordas: ponto entre cada extremo e o seguinte, interpolado
    const borda = (a, b) => {
      const meio = (a.v + b.v) / 2;
      for (let i = a.i; i < b.i; i++) {
        const v0 = perfil[i], v1 = perfil[i + 1];
        if ((v0 - meio) * (v1 - meio) <= 0 && v0 !== v1) return i + (meio - v0) / (v1 - v0);
      }
      return (a.i + b.i) / 2;
    };
    const bordas = [];
    for (let k = 0; k < ext.length - 1; k++) bordas.push(borda(ext[k], ext[k + 1]));
    return { ext, bordas };
  }

  // Tenta decodificar a partir de uma sequência de larguras começando por uma barra
  function decodificar(w) {
    if (w.length < ELEM) return null;
    for (let ini = 0; ini + ELEM <= w.length; ini += 2) {
      const s = w.slice(ini, ini + ELEM);
      // padrão de início: 4 estreitos; o primeiro par não pode ser maior que o menor do dígito seguinte
      const st = s.slice(0, 4), unid = st.reduce((a, b) => a + b) / 4;
      if (Math.max(...st) > unid * 1.9) continue;
      let dig = '';
      let ok = true;
      for (let p = 0; p < 22 && ok; p++) {
        const g = s.slice(4 + p * 10, 14 + p * 10);
        for (const par of [0, 1]) {
          const cinco = [0, 1, 2, 3, 4].map(k => g[k * 2 + par]);
          const ord = cinco.map((v, k) => [v, k]).sort((a, b) => b[0] - a[0]);
          // as 2 mais largas precisam se destacar das 3 estreitas
          if (ord[1][0] < ord[2][0] * 1.25) { ok = false; break; }
          const pad = [0, 1, 2, 3, 4].map(k => (k === ord[0][1] || k === ord[1][1]) ? 'w' : 'n').join('');
          const d = PAD.indexOf(pad);
          if (d < 0) { ok = false; break; }
          dig += d;
        }
      }
      if (ok && dig.length === 44) return dig;
    }
    return null;
  }

  function valido(d) {
    try {
      const r = Boleto.ler(d);
      return r && r.ok && (r.tipo === 'boleto' || r.tipo === 'convenio');
    } catch { return false; }
  }

  function tentarPerfil(perfil) {
    const r = larguras(perfil);
    if (!r || r.bordas.length < ELEM + 1) return null;
    const { ext, bordas } = r;
    // larguras entre bordas; ext[k] escuro => elemento k é barra
    const w = [], escuro = [];
    for (let k = 0; k < bordas.length - 1; k++) { w.push(bordas[k + 1] - bordas[k]); escuro.push(ext[k + 1].escuro); }
    for (const rev of [false, true]) {
      const ww = rev ? [...w].reverse() : w, ee = rev ? [...escuro].reverse() : escuro;
      // começa em cada barra possível
      for (let i = 0; i < ee.length; i++) {
        if (!ee[i]) continue;
        const d = decodificar(ww.slice(i));
        if (d && valido(d)) return d;
        break; // decodificar já percorre os inícios possíveis
      }
    }
    return null;
  }

  // Procura faixas horizontais com muitas transições (onde está o código) e lê cada uma
  function lerCinza(g, W, H) {
    const trans = new Array(H).fill(0);
    for (let y = 0; y < H; y++) {
      let s = 0; for (let x = 0; x < W; x++) s += g[y * W + x];
      const m = s / W; let n = 0, ant = g[y * W] > m;
      for (let x = 1; x < W; x++) { const c = g[y * W + x] > m; if (c !== ant) n++; ant = c; }
      trans[y] = n;
    }
    const minT = 120; // um boleto tem ~227 elementos
    const faixas = [];
    for (let y = 0; y < H;) {
      if (trans[y] < minT) { y++; continue; }
      let f = y; while (f < H && trans[f] >= minT) f++;
      if (f - y >= 3) faixas.push([y, f]);
      y = f;
    }
    faixas.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    for (const [y0, y1] of faixas.slice(0, 4)) {
      const alt = y1 - y0;
      // várias sub-faixas (ajuda quando a foto está um pouco torta)
      const partes = [[0.15, 0.85], [0.3, 0.7], [0.05, 0.35], [0.65, 0.95], [0.45, 0.55]];
      for (const [a, b] of partes) {
        const ya = y0 + Math.floor(alt * a), yb = Math.max(ya + 1, y0 + Math.ceil(alt * b));
        const perfil = new Float32Array(W);
        for (let y = ya; y < yb; y++) for (let x = 0; x < W; x++) perfil[x] += g[y * W + x];
        const d = tentarPerfil(perfil);
        if (d) return d;
      }
    }
    return null;
  }

  // canvas -> tons de cinza; tenta em pé e deitado
  function lerCanvas(c) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    const W = c.width, H = c.height, g = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) g[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
    let d = lerCinza(g, W, H);
    if (d) return d;
    const t = new Float32Array(W * H); // transposta (código na vertical)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) t[x * H + y] = g[y * W + x];
    return lerCinza(t, H, W);
  }

  return { lerCanvas, lerCinza, decodificar };
})();
