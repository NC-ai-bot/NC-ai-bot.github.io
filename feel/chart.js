/* K 線圖。CH.set(S, opt) 放資料，CH.draw() 重畫。S = {t,o,h,l,c,v,n,x} */
const CH = (() => {
  const $ = s => document.querySelector(s), cv = $('#cv'), PR = 53, PL = 4;
  const C = { S: null, n: 70, end: null, cur: null, vis: 0, dec: null, blind: true, log: false, per: 'D', main: [], sub: [], M: [], B: [], hover: false };
  const fmt = v => { if (v == null) return '—'; const a = Math.abs(v); return a >= 1e8 ? (v / 1e8).toFixed(1) + '億' : a >= 1e5 ? (v / 1e4).toFixed(a >= 1e6 ? 0 : 1) + '萬' : a >= 1000 ? v.toFixed(0) : a >= 100 ? v.toFixed(1) : a >= 1 || a === 0 ? v.toFixed(2) : a >= .01 ? v.toFixed(3) : v.toExponential(1); };
  const esc = s => String(s).replace(/[&<>"']/g, m => '&#' + m.charCodeAt(0) + ';');
  const ds = t => `${Math.floor(t / 10000)}/${Math.floor(t / 100) % 100}/${t % 100}`;
  let col = {};
  const theme = () => { const g = getComputedStyle(document.documentElement), v = k => g.getPropertyValue(k).trim(); col = { u: v('--up'), d: v('--down'), m: v('--muted'), line: v('--line'), fg: v('--fg'), bg: v('--paper'), now: v('--now'), f: v('--f') }; for (let i = 0; i < 6; i++) col[i] = v('--c' + i); };
  const K = k => col[k == null ? 'm' : k] || col.m;
  function calc() { if (!C.S) return; const all = Object.fromEntries(C.main.map(d => [d.id, d.q])); C.M = C.main.map(d => { try { return Object.assign({ d }, d.f(C.S, d.q, all)); } catch (e) { return { d }; } }); C.B = C.sub.map(d => { try { return Object.assign({ d }, d.f(C.S, d.q, all)); } catch (e) { return { d, note: '資料不夠長，算不出來' }; } }); }
  const fut = () => Math.max(2, ...C.M.map(q => q.fut || 0));
  function clamp() { const T = C.S.n + fut(); C.n = Math.max(15, Math.min(C.n, Math.max(20, T), 800)); if (C.end == null || C.end >= T) C.end = null; else C.end = Math.max(Math.min(C.n, T), C.end); }
  function draw() {
    const S = C.S; if (!S) return; theme(); clamp();
    const W = cv.parentElement.clientWidth; if (!W) return; const dpr = Math.min(devicePixelRatio || 1, 3), mh = Math.round(Math.max(230, Math.min(440, innerHeight * (W > 620 ? .46 : .4)))), ph = 72, gp = 18, ax = 20, H = 8 + mh + C.B.length * (ph + gp) + ax;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const tot = S.n + fut(), e = C.end == null ? tot : C.end, st = Math.max(0, e - C.n), n = e - st, pw = W - PL - PR, sp = pw / n, bw = Math.max(1, Math.min(sp * .7, 15)), X = i => PL + (i - st + .5) * sp, vis = Math.min(C.vis, S.n), be = Math.min(e, vis), F = (z, w) => g.font = `${w || 600} ${z}px ${col.f}`;
    C.geo = { st, sp, n, vis };
    if (be <= st) return;
    let lo = Infinity, hi = -Infinity; for (let i = st; i < be; i++) { lo = Math.min(lo, S.l[i]); hi = Math.max(hi, S.h[i]); }
    const l0 = lo, h0 = hi, rg = hi - lo || hi * .02, fit = v => { if (v != null && v > l0 - rg * .4 && v < h0 + rg * .4) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
    C.M.forEach(q => (q.lines || []).concat(q.dots || []).forEach(a => { for (let i = st; i < Math.min(e, vis + (q.fut || 0)); i++) fit(a.a[i]); }));
    const pd = (hi - lo) * .05 || hi * .01; lo = Math.max(lo - pd, lo * .5); hi += pd; const top = 8, lg = C.log && lo > 0, Y = lg ? v => top + Math.log(hi / v) / Math.log(hi / lo) * mh : v => top + (hi - v) / (hi - lo) * mh;
    // 格線與刻度
    const nice = r => { const p = 10 ** Math.floor(Math.log10(r)), f = r / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; }, gs = nice((hi - lo) / 5); F(12); g.textBaseline = 'middle'; g.lineWidth = 1;
    for (let v = Math.ceil(lo / gs) * gs; v < hi; v += gs) { const y = Math.round(Y(v)) + .5; g.strokeStyle = col.line; g.beginPath(); g.moveTo(PL, y); g.lineTo(W - PR, y); g.stroke(); g.fillStyle = col.m; g.textAlign = 'left'; g.fillText(gs >= 1 ? v.toFixed(0) : v.toFixed(gs >= .1 ? 1 : 2), W - PR + 5, y); }
    let lx = -99; g.textAlign = 'center'; g.textBaseline = 'top'; const stp = nice(n / 5), base = C.dec == null ? vis - 1 : C.dec;
    for (let i = st; i < be; i++) { let t = null; if (C.blind) { const k = i - base; if (k <= 0 && Math.round(k) % Math.max(1, Math.round(stp)) === 0) t = k ? String(k) : '出題日'; } else { const a = S.t[i], b = i ? S.t[i - 1] : 0, ya = Math.floor(a / 1e4), mo = Math.floor(a / 100) % 100; if (ya !== Math.floor(b / 1e4)) t = String(ya); else if (C.per === 'D' && n < 260 && mo !== Math.floor(b / 100) % 100) t = mo + '月'; } if (!t) continue; const x = X(i), hw = g.measureText(t).width / 2; if (x - hw < lx + 8) continue; g.strokeStyle = col.line; g.beginPath(); g.moveTo(Math.round(x) + .5, top); g.lineTo(Math.round(x) + .5, H - ax); g.stroke(); g.fillStyle = col.m; g.fillText(t, Math.max(hw + 2, Math.min(W - PR - hw, x)), H - ax + 4); lx = x + hw; }
    const clip = (t, h, f) => { g.save(); g.beginPath(); g.rect(PL, t, pw, h); g.clip(); f(); g.restore(); };
    const path = (a, y, c, w, dash, lim) => { g.strokeStyle = c; g.lineWidth = w || 1.4; g.setLineDash(dash || []); g.beginPath(); let on = 0; for (let i = Math.max(0, st - 1); i < Math.min(e, lim); i++) { const v = a[i]; if (v == null) { on = 0; continue; } on ? g.lineTo(X(i), y(v)) : g.moveTo(X(i), y(v)); on = 1; } g.stroke(); g.setLineDash([]); };
    const future = (t, h) => { if (C.dec != null && C.dec < e) { const x = Math.max(PL, X(C.dec) + sp / 2); g.fillStyle = col.now; g.globalAlpha = .1; g.fillRect(x, t, W - PR - x, h); g.globalAlpha = 1; g.strokeStyle = col.now; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, t); g.lineTo(x, t + h); g.stroke(); } };
    clip(top, mh, () => {
      future(top, mh);
      C.M.forEach(q => {
        const lim = vis + (q.fut || 0);
        (q.bands || []).forEach(([a, b, k]) => { for (let i = st; i < Math.min(e, lim); i++) if (a[i] != null && b[i] != null) { g.fillStyle = k === 'ud' ? (a[i] >= b[i] ? col.u : col.d) : K(k); g.globalAlpha = k === 'ud' ? .14 : .09; g.fillRect(X(i) - sp / 2, Math.min(Y(a[i]), Y(b[i])), sp + .4, Math.abs(Y(a[i]) - Y(b[i]))); } g.globalAlpha = 1; });
        (q.rects || []).forEach(r => { if (r.i >= vis) return; g.fillStyle = K(r.k); g.globalAlpha = .2; g.fillRect(X(r.i - 1), Y(r.a), W - PR - X(r.i - 1), Math.max(1.5, Y(r.b) - Y(r.a))); g.globalAlpha = 1; });
        if (q.vp) { const m = q.vp, s = (h0 - l0) / m || 1, b = new Array(m).fill(0); for (let i = st; i < be; i++) { const p = Math.max(0, Math.floor((S.l[i] - l0) / s)), r = Math.min(m - 1, Math.floor((S.h[i] - l0) / s)); for (let j = p; j <= r; j++) b[j] += S.v[i] / (r - p + 1); } const mx = Math.max(...b, 1); b.forEach((v, j) => { const y = Y(l0 + s * (j + 1)), w = v / mx * pw * .34; g.fillStyle = col.now; g.globalAlpha = v === mx ? .45 : .2; g.fillRect(W - PR - w, y + .5, w, Math.max(1, Y(l0 + s * j) - y - 1)); }); g.globalAlpha = 1; }
        (q.marks || []).forEach(m => { if (m.i < st || m.i >= be) return; g.fillStyle = K(m.k); g.globalAlpha = .12; g.fillRect(X(m.i) - sp / 2, top, Math.max(sp, 2) * Math.min(5, vis - m.i), mh); g.globalAlpha = 1; const y = Math.min(top + mh - 24, Y(S.l[m.i]) + 4); g.beginPath(); g.moveTo(X(m.i), y); g.lineTo(X(m.i) - 5, y + 8); g.lineTo(X(m.i) + 5, y + 8); g.fill(); F(12, 700); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('扣' + m.t, X(m.i), y + 9); });
      });
      for (let i = st; i < be; i++) { const o = S.o[i], c = S.c[i], up = c > o || (c === o && (!i || c >= S.c[i - 1])); g.fillStyle = g.strokeStyle = up ? col.u : col.d; g.lineWidth = Math.min(1.2, bw); g.beginPath(); g.moveTo(X(i), Y(S.h[i])); g.lineTo(X(i), Y(S.l[i])); g.stroke(); g.fillRect(X(i) - bw / 2, Math.min(Y(o), Y(c)), bw, Math.max(1, Math.abs(Y(o) - Y(c)))); }
      C.M.forEach(q => {
        const lim = vis + (q.fut || 0); (q.lines || []).forEach(l => path(l.a, Y, K(l.k), l.w, l.dash, lim));
        (q.dots || []).forEach(p => { for (let i = st; i < be; i++) if (p.a[i] != null) { g.fillStyle = p.k ? K(p.k) : p.a[i] < S.c[i] ? col.u : col.d; g.beginPath(); g.arc(X(i), Y(p.a[i]), Math.max(1.2, Math.min(2.6, sp * .3)), 0, 7); g.fill(); } });
        if (q.zig) { g.strokeStyle = col[3]; g.lineWidth = 1.8; g.beginPath(); q.zig.forEach(([i, v], k) => k ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke(); }
        const used = []; (q.hs || []).forEach(h => { if (h.v < lo || h.v > hi) return; const y = Y(h.v); g.strokeStyle = K(h.k); g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(PL, y); g.lineTo(W - PR, y); g.stroke(); g.setLineDash([]); if (used.some(u => Math.abs(u - y) < 13)) return; used.push(y); F(12, 600); const t = `${h.t} ${fmt(h.v)}`; g.fillStyle = col.bg; g.globalAlpha = .82; g.fillRect(PL, y - 14, g.measureText(t).width + 5, 13); g.globalAlpha = 1; g.fillStyle = K(h.k); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText(t, PL + 2, y - 1); });
      });
    });
    const tag = (y, t, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(W - PR + 1, y - 9, PR - 2, 18, 3); g.fill(); g.fillStyle = col.bg; F(12, 700); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, W - PR + 5, y + .5); };
    { const c = S.c[vis - 1], p = vis > 1 ? S.c[vis - 2] : c, y = Y(c); if (be === vis && y > top && y < top + mh) tag(y, fmt(c), c >= p ? col.u : col.d); }
    // 副圖
    const cur = C.cur == null ? be - 1 : Math.max(st, Math.min(be - 1, C.cur)), avgv = i => { const a = S.v.slice(Math.max(0, i - 20), i); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; };
    C.B.forEach((q, k) => {
      const t = top + mh + gp + k * (ph + gp), Ls = q.lines || []; F(12.5, 600); g.textAlign = 'left'; g.textBaseline = 'bottom'; let xx = PL + 2; const put = (s, c) => { g.fillStyle = c; g.fillText(s, xx, t - 2); xx += g.measureText(s).width + 8; };
      put(q.d.name.replace(/（.*?）/, m => m === '（%）' ? '%' : '') + (q.d.q.length ? ' ' + q.d.q.join(',') : ''), col.fg);
      g.strokeStyle = col.line; g.lineWidth = 1; g.beginPath(); g.moveTo(PL, t + .5); g.lineTo(W - PR, t + .5); g.stroke();
      if (q.note) { g.fillStyle = col.m; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(q.note, PL + pw / 2, t + ph / 2); return; }
      const hideV = q.d.id === 'vol' && C.blind; if (hideV) { const a = avgv(cur); put(a ? `是前 20 根均量的 ${(S.v[cur] / a).toFixed(2)} 倍` : '', col.m); } else { if (q.bars) put(fmt(q.bars[cur]), q.zero ? (q.bars[cur] >= 0 ? col.u : col.d) : col.m); Ls.forEach(l => l.n && put(`${l.n} ${fmt(l.a[cur])}`, K(l.k))); }
      let a = Infinity, b = -Infinity; const see = v => { if (v != null) { a = Math.min(a, v); b = Math.max(b, v); } }; for (let i = st; i < be; i++) { Ls.forEach(l => see(l.a[i])); if (q.bars) see(q.bars[i]); }
      if (a === Infinity) { g.fillStyle = col.m; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('這個週期的 K 棒不夠多，算不出來', PL + pw / 2, t + ph / 2); return; }
      if (q.max != null) { a = q.min; b = q.max; } else { if (q.zero) { a = Math.min(a, 0); b = Math.max(b, 0); } if (q.min != null) a = q.min; } if (a === b) { a -= 1; b += 1; } const y = v => t + 2 + (b - Math.max(a, Math.min(b, v))) / (b - a) * (ph - 3);
      clip(t, ph, () => { future(t, ph); (q.guides || []).concat(q.zero ? [0] : []).forEach(v => { if (v < a || v > b) return; g.strokeStyle = col.m; g.globalAlpha = .45; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(PL, y(v)); g.lineTo(W - PR, y(v)); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; });
        if (q.bars) { g.globalAlpha = .72; for (let i = st; i < be; i++) { const v = q.bars[i]; if (v == null) continue; const z = y(q.zero ? 0 : a); g.fillStyle = (q.vol ? S.c[i] >= (i ? S.c[i - 1] : S.o[i]) : v >= 0) ? col.u : col.d; g.fillRect(X(i) - bw / 2, Math.min(z, y(v)), bw, Math.max(.8, Math.abs(y(v) - z))); } g.globalAlpha = 1; } Ls.forEach(l => path(l.a, y, K(l.k), l.w, l.dash, vis)); });
      F(12); g.fillStyle = col.m; g.textAlign = 'left'; if (!hideV) { const gd = (q.guides || []).filter(v => v > a && v < b); if (gd.length) { g.textBaseline = 'middle'; let py = -99; gd.slice().sort((x, z) => z - x).forEach(v => { if (y(v) - py > 12) { g.fillText(String(v), W - PR + 5, y(v)); py = y(v); } }); } else { g.textBaseline = 'top'; g.fillText(fmt(b), W - PR + 5, t); g.textBaseline = 'bottom'; g.fillText(fmt(a), W - PR + 5, t + ph); } }
    });
    if (C.cur != null) { const x = X(cur), y = Y(S.c[cur]); g.strokeStyle = col.fg; g.globalAlpha = .6; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, top); g.lineTo(x, H - ax); g.moveTo(PL, y); g.lineTo(W - PR, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; tag(y, fmt(S.c[cur]), col.fg); }
    // 文字讀數
    const seen = new Set(); $('#lg').innerHTML = C.M.flatMap(q => (q.lines || []).concat(q.dots || []).filter(l => l.n && l.a[cur] != null && !seen.has(l.n) && seen.add(l.n)).map(l => `<span style="color:${l.k == null ? 'var(--muted)' : typeof l.k === 'number' ? `var(--c${l.k})` : l.k === 'u' ? 'var(--up)' : l.k === 'd' ? 'var(--down)' : 'var(--muted)'}">${esc(l.n)} ${fmt(l.a[cur])}</span>`)).join('');
    const p = cur ? S.c[cur - 1] : S.o[cur], r = (S.c[cur] / p - 1) * 100, k = cur - base, av = avgv(cur); $('#ro').innerHTML = `<span>${C.blind ? (k ? (k > 0 ? '後' : '前') + Math.abs(k) + ' 根' : '出題日') : ds(S.t[cur])}</span><span>開 ${fmt(S.o[cur])}</span><span>高 ${fmt(S.h[cur])}</span><span>低 ${fmt(S.l[cur])}</span><span>收 ${fmt(S.c[cur])}</span><span class="${r > 0 ? 'u' : r < 0 ? 'd' : ''}">${r > 0 ? '+' : ''}${r.toFixed(2)}%</span>${C.blind ? '' : `<span>量 ${fmt(S.v[cur])}</span>`}`;
  }
  // 手勢：左右拖曳移動、兩指縮放、點一下出現十字線
  const P = new Map(); let g0 = null, raf = 0; const rd = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  const at = x => C.geo ? Math.max(0, Math.min(C.geo.vis - 1, C.geo.st + Math.floor((x - cv.getBoundingClientRect().left - PL) / C.geo.sp))) : null;
  const E = () => C.end == null ? C.S.n + fut() : C.end;
  cv.addEventListener('pointerdown', e => { if (!C.S) return; P.set(e.pointerId, e.clientX); try { cv.setPointerCapture(e.pointerId); } catch (_) {} const a = [...P.values()]; g0 = { x: e.clientX, y: e.clientY, end: E(), n: C.n, mv: false, d: a.length > 1 ? Math.abs(a[0] - a[1]) : 0, cur: C.cur, touch: e.pointerType !== 'mouse' }; });
  cv.addEventListener('pointermove', e => { if (!C.S) return; if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse') { C.cur = at(e.clientX); rd(); } return; } P.set(e.pointerId, e.clientX); if (!g0) return; const a = [...P.values()]; if (a.length > 1) { g0.mv = true; if (g0.d > 10) { C.n = Math.round(g0.n * g0.d / Math.max(20, Math.abs(a[0] - a[1]))); C.end = g0.end; rd(); } return; } if (Math.abs(e.clientX - g0.x) > 5) g0.mv = true; if (!g0.mv) return; if (g0.touch && g0.cur != null) C.cur = at(e.clientX); else C.end = Math.round(g0.end - (e.clientX - g0.x) / C.geo.sp); rd(); });
  const up = e => { if (!P.delete(e.pointerId)) return; if (g0 && !g0.mv && g0.touch && e.type === 'pointerup') { C.cur = g0.cur != null ? null : at(e.clientX); rd(); } g0 = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !P.size) { C.cur = null; rd(); } });
  cv.addEventListener('wheel', e => { if (!C.S || !(e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) return; e.preventDefault(); if (e.ctrlKey) C.n = Math.round(C.n * (e.deltaY > 0 ? 1.12 : .89)); else C.end = E() + Math.round(e.deltaX / C.geo.sp / 2) ; rd(); }, { passive: false });
  const ro = new ResizeObserver(rd); ro.observe(cv.parentElement); new MutationObserver(rd).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', rd);
  return { C, calc, draw, redraw: rd, esc, ds, fmt, zoom: k => { C.n = Math.round(C.n * k); rd(); } };
})();
