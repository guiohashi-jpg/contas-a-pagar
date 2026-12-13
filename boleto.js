/* Lê boletos (linha digitável ou código de barras) e Pix "copia e cola".
   Devolve valor em centavos e vencimento (AAAA-MM-DD) quando o código traz essas informações. */
(function (root) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (y, m, d, n) => iso(new Date(y, m - 1, d + n));

  // DV geral do código de barras bancário (módulo 11, pesos 2 a 9)
  function dvBanco(cod43) {
    let s = 0, p = 2;
    for (let i = cod43.length - 1; i >= 0; i--) { s += Number(cod43[i]) * p; p = p === 9 ? 2 : p + 1; }
    const r = 11 - (s % 11);
    return r === 0 || r === 10 || r === 11 ? 1 : r;
  }
  function mod10(num) {
    let s = 0, p = 2;
    for (let i = num.length - 1; i >= 0; i--) { let v = Number(num[i]) * p; s += v > 9 ? v - 9 : v; p = p === 2 ? 1 : 2; }
    return (10 - (s % 10)) % 10;
  }
  function mod11Arrec(num) {
    let s = 0, p = 2;
    for (let i = num.length - 1; i >= 0; i--) { s += Number(num[i]) * p; p = p === 9 ? 2 : p + 1; }
    const r = s % 11;
    return r === 0 || r === 1 ? 0 : r === 10 ? 1 : 11 - r;
  }

  // Fator de vencimento: dias desde 07/10/1997. Em 22/02/2025 o fator voltou para 1000.
  function fatorParaData(fator, hoje) {
    if (!fator) return null;
    const c1 = addDays(1997, 10, 7, fator);
    const c2 = fator >= 1000 ? addDays(2025, 2, 22, fator - 1000) : null;
    if (!c2) return c1;
    const t = new Date(hoje + 'T12:00:00').getTime();
    const dist = s => Math.abs(new Date(s + 'T12:00:00').getTime() - t);
    return dist(c2) < dist(c1) ? c2 : c1;
  }

  function bancario(barras, hoje) {
    const dv = Number(barras[4]);
    const ok = dvBanco(barras.slice(0, 4) + barras.slice(5)) === dv;
    const venc = fatorParaData(Number(barras.slice(5, 9)), hoje);
    const valor = Number(barras.slice(9, 19));
    return { tipo: 'boleto', banco: barras.slice(0, 3), valor, venc, barras, ok };
  }
  function linhaParaBarras47(l) {
    return l.slice(0, 4) + l[32] + l.slice(33, 47) + l.slice(4, 9) + l.slice(10, 20) + l.slice(21, 31);
  }
  function linha47Ok(l) {
    return mod10(l.slice(0, 9)) === Number(l[9]) && mod10(l.slice(10, 20)) === Number(l[20]) && mod10(l.slice(21, 31)) === Number(l[31]);
  }

  function arrecadacao(barras, hoje) {
    const idv = barras[2];
    const dvf = idv === '6' || idv === '7' ? mod10 : mod11Arrec;
    const ok = dvf(barras.slice(0, 3) + barras.slice(4)) === Number(barras[3]);
    const valor = idv === '6' || idv === '8' ? Number(barras.slice(4, 15)) : 0;
    // muitas contas de consumo trazem a data AAAAMMDD logo depois do código da empresa
    let venc = null;
    for (const pos of [19, 20, 23, 15]) {
      const s = barras.slice(pos, pos + 8), y = +s.slice(0, 4), m = +s.slice(4, 6), d = +s.slice(6, 8);
      if (y >= 2000 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        const dt = new Date(y, m - 1, d);
        const diasDeHoje = (dt - new Date(hoje + 'T00:00:00')) / 864e5;
        if (dt.getMonth() === m - 1 && Math.abs(diasDeHoje) < 400) { venc = iso(dt); break; }
      }
    }
    const segs = { 1: 'Prefeitura', 2: 'Saneamento', 3: 'Energia e gás', 4: 'Telecomunicações', 5: 'Órgão público', 6: 'Carnê', 7: 'Multa de trânsito', 9: 'Uso exclusivo do banco' };
    return { tipo: 'convenio', segmento: segs[barras[1]] || '', valor, venc, barras, ok };
  }

  // Pix copia e cola (BR Code, formato EMV)
  function pix(txt) {
    const campos = {};
    let i = 0;
    while (i + 4 <= txt.length) {
      const id = txt.slice(i, i + 2), n = Number(txt.slice(i + 2, i + 4));
      if (!/^\d{2}$/.test(id) || isNaN(n)) break;
      campos[id] = txt.slice(i + 4, i + 4 + n);
      i += 4 + n;
    }
    const v = campos['54'] ? Math.round(parseFloat(campos['54']) * 100) : 0;
    return { tipo: 'pix', valor: v || 0, venc: null, nome: (campos['59'] || '').trim(), cidade: (campos['60'] || '').trim(), ok: !!campos['26'] || !!campos['59'] };
  }

  // código de barras (44) -> linha digitável (47 ou 48), que é o que se cola no app do banco
  function barrasParaLinha(b) {
    if (b[0] === '8') {
      const f = b[2] === '6' || b[2] === '7' ? mod10 : mod11Arrec;
      return [0, 1, 2, 3].map(i => { const p = b.slice(i * 11, i * 11 + 11); return p + f(p); }).join('');
    }
    const c1 = b.slice(0, 4) + b.slice(19, 24), c2 = b.slice(24, 34), c3 = b.slice(34, 44);
    return c1 + mod10(c1) + c2 + mod10(c2) + c3 + mod10(c3) + b[4] + b.slice(5, 19);
  }
  function formatarLinha(l) {
    if (l.length === 47) return l.replace(/^(\d{5})(\d{5})(\d{5})(\d{6})(\d{5})(\d{6})(\d)(\d{14})$/, '$1.$2 $3.$4 $5.$6 $7 $8');
    if (l.length === 48) return l.replace(/(\d{11})(\d)/g, '$1-$2 ').trim();
    return l;
  }

  function ler(texto, hoje) {
    texto = String(texto || '').trim();
    if (!texto) return null;
    if (/^000201/.test(texto)) return pix(texto);
    const d = texto.replace(/\D/g, '');
    if (d.length === 44) { const r = d[0] === '8' ? arrecadacao(d, hoje) : bancario(d, hoje); r.linha = barrasParaLinha(d); return r; }
    if (d.length === 47) { const r = bancario(linhaParaBarras47(d), hoje); r.ok = r.ok && linha47Ok(d); r.linha = d; return r; }
    if (d.length === 48 && d[0] === '8') {
      const barras = d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47);
      const r = arrecadacao(barras, hoje); r.linha = d; return r;
    }
    if (d.length === 46 || d.length === 36 || d.length === 33) return { tipo: 'incompleto', ok: false };
    return null;
  }

  const api = { ler, fatorParaData, dvBanco, mod10, mod11Arrec, barrasParaLinha, formatarLinha };
  if (typeof module !== 'undefined') module.exports = api; else root.Boleto = api;
})(this);
