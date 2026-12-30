// Auditoria de slides: sobreposição de elementos e contraste texto/fundo.
// Uso: cole no console da página da aula. Retorna lista de problemas.
(() => {
  const st = document.createElement("style");
  st.textContent = "*{animation:none!important;transition:none!important} [data-s]{opacity:1!important;transform:none!important;visibility:visible!important}";
  document.head.appendChild(st);
  const rgb = c => (c.match(/[\d.]+/g) || []).map(Number);
  const lum = ([r, g, b]) => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const fundo = el => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] === undefined || c[3] > .5)) return c.slice(0, 3); } return [255, 248, 231]; };
  const visivel = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 4 && r.height > 4 && c.visibility !== "hidden" && +c.opacity > .05 && c.display !== "none"; };
  const out = [];
  document.querySelectorAll(".slide").forEach(s => {
    const antes = s.hidden; s.hidden = false;
    const R = s.getBoundingClientRect(), k = R.width / 1600;
    // blocos = filhos diretos do slide (menos decorativos e o selo de número)
    // mede o conteúdo real: texto pelo range; figuras somando os desenhos (svg/img) que vazam da caixa
    const corta = (d, e) => { for (let p = d.parentElement; p && p !== e; p = p.parentElement) if (getComputedStyle(p).overflow !== "visible") return true; return getComputedStyle(e).overflow !== "visible"; };
    const caixa = e => { if (e.matches(".t,.t2")) { const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); }
      let r = e.getBoundingClientRect(), L = r.left, T = r.top, Rr = r.right, B = r.bottom;
      e.querySelectorAll("svg,img").forEach(d => { if (d.closest("svg") !== d && d.tagName !== "IMG") return; if (corta(d, e)) return; const q = d.getBoundingClientRect(); if (q.width < 2) return; L = Math.min(L, q.left); T = Math.min(T, q.top); Rr = Math.max(Rr, q.right); B = Math.max(B, q.bottom); });
      return { left: L, top: T, right: Rr, bottom: B }; };
    const blocos = [...s.children].filter(e => visivel(e) && !e.matches(".bolha,.alvoPulse,.msg,.cert"));
    for (let i = 0; i < blocos.length; i++) for (let j = i + 1; j < blocos.length; j++) {
      const a = blocos[i], b = blocos[j];
      // mede o conteúdo real (texto/figura), não a caixa inteira
      const x = caixa(a), y = caixa(b);
      const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
      if (w > 12 * k && h > 12 * k) out.push(`SOBREPOE ${s.id}: [${a.className}] x [${b.className}] ${Math.round(w / k)}x${Math.round(h / k)}`);
    }
    // saindo do palco
    blocos.forEach(e => { const r = caixa(e); if (r.right > R.right + 4 || r.bottom > R.bottom + 4 || r.left < R.left - 4) out.push(`FORA ${s.id}: [${e.className}]`); });
    // contraste de cada texto
    const tw = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
    let n; const vistos = new Set();
    while ((n = tw.nextNode())) {
      const el = n.parentElement; if (!/[\p{L}\p{N}]/u.test(n.textContent) || vistos.has(el) || !visivel(el) || el.closest("svg,.vs")) continue;
      vistos.add(el);
      const c = getComputedStyle(el), cor = rgb(c.color);
      if (c.webkitTextFillColor && c.webkitTextFillColor.includes("0, 0, 0, 0")) continue;
      const r = ratio(cor.slice(0, 3), fundo(el)), grande = parseFloat(c.fontSize) >= 24;
      if (r < (grande ? 3 : 4.5)) out.push(`CONTRASTE ${s.id}: "${n.textContent.trim().slice(0, 30)}" ${r.toFixed(2)} (${c.color} sobre rgb(${fundo(el)}))`);
    }
    s.hidden = antes;
  });
  st.remove();
  return out;
})();
