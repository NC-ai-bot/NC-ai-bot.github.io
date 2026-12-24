/* 指標。輸入 S = {t,o,h,l,c,v,n}（舊到新），輸出畫圖用的線。只用到當下為止的資料。
   主圖 out: {lines:[{n,a,k,w,dash}], bands:[[a,b,k]], dots:[{a,k}], hs:[{v,t,k}], rects:[{i,a,b,k}], marks:[{i,k,t}], zig:[[i,v]]}
   副圖 out: {lines, bars, guides, min, max, zero}   k = 顏色編號 0–5，'u' 紅、'd' 綠、'm' 灰 */
const IND = (() => {
  const N = null, arr = n => new Array(n).fill(N);
  const sma = (a, p) => { const o = arr(a.length); let s = 0, m = 0; for (let i = 0; i < a.length; i++) { if (a[i] == N) { s = 0; m = 0; continue; } s += a[i]; if (++m > p) { s -= a[i - p]; } if (m >= p) o[i] = s / p; } return o; };
  const ema = (a, p) => { const k = 2 / (p + 1); let e = N; return a.map(v => v == N ? N : (e = e == N ? v : v * k + e * (1 - k))); };
  const rma = (a, p) => { const o = arr(a.length); let e = N, s = 0, m = 0; for (let i = 0; i < a.length; i++) { if (a[i] == N) continue; if (e == N) { s += a[i]; if (++m === p) o[i] = e = s / p; } else o[i] = e = (e * (p - 1) + a[i]) / p; } return o; };
  const wma = (a, p) => a.map((_, i) => { if (i < p - 1 || a[i - p + 1] == N) return N; let s = 0; for (let j = 0; j < p; j++) s += a[i - j] * (p - j); return s / (p * (p + 1) / 2); });
  const roll = (a, p, f) => a.map((_, i) => { if (i < p - 1) return N; let r = a[i]; for (let j = i - p + 1; j < i; j++) { if (a[j] == N) return N; r = f(r, a[j]); } return r; });
  const hh = (a, p) => roll(a, p, Math.max), ll = (a, p) => roll(a, p, Math.min), sum = (a, p) => sma(a, p).map(v => v == N ? N : v * p);
  const std = (a, p) => { const m = sma(a, p); return a.map((_, i) => { if (m[i] == N) return N; let s = 0; for (let j = i - p + 1; j <= i; j++) s += (a[j] - m[i]) ** 2; return Math.sqrt(s / p); }); };
  const z = (a, b, f) => a.map((x, i) => x == N || b[i] == N ? N : f(x, b[i], i));
  const diff = (a, k = 1) => a.map((x, i) => i < k || x == N || a[i - k] == N ? N : x - a[i - k]);
  const tr = S => S.c.map((c, i) => i ? Math.max(S.h[i] - S.l[i], Math.abs(S.h[i] - S.c[i - 1]), Math.abs(S.l[i] - S.c[i - 1])) : N);
  const atr = (S, p) => rma(tr(S), p);
  const cum = a => { let s = 0; return a.map(v => s += v || 0); };
  const div = (a, b) => b ? a / b : 0;
  const L = (n, a, k, w, dash) => ({ n, a, k, w, dash });
  const typ = S => S.c.map((c, i) => (S.h[i] + S.l[i] + c) / 3), mid = S => S.h.map((h, i) => (h + S.l[i]) / 2);
  const clv = S => S.c.map((c, i) => S.h[i] > S.l[i] ? (2 * c - S.h[i] - S.l[i]) / (S.h[i] - S.l[i]) : 0);
  function rsi(c, p) { const d = diff(c), u = rma(d.map(v => v == N ? N : Math.max(v, 0)), p), w = rma(d.map(v => v == N ? N : Math.max(-v, 0)), p); return z(u, w, (a, b) => a + b ? a / (a + b) * 100 : 50); }
  function kd(S, p, a, b) { const H = hh(S.h, p), W = ll(S.l, p), K = arr(S.n), D = arr(S.n); let k = 50, d = 50; for (let i = p - 1; i < S.n; i++) { const r = H[i] > W[i] ? (S.c[i] - W[i]) / (H[i] - W[i]) * 100 : 50; k += (r - k) / a; d += (k - d) / b; K[i] = k; D[i] = d; } return { K, D, J: z(K, D, (x, y) => 3 * x - 2 * y) }; }
  function macd(c, f, s, g) { const e = z(ema(c, f), ema(c, s), (a, b) => a - b), q = ema(e, g); const dif = e.map((v, i) => i < s - 1 ? N : v), dea = q.map((v, i) => i < s + g - 2 ? N : v); return { dif, dea, osc: z(dif, dea, (a, b) => a - b) }; }
  function dmi(S, p) { const P = arr(S.n), M = arr(S.n); for (let i = 1; i < S.n; i++) { const u = S.h[i] - S.h[i - 1], d = S.l[i - 1] - S.l[i]; P[i] = u > d && u > 0 ? u : 0; M[i] = d > u && d > 0 ? d : 0; } const t = atr(S, p), pd = z(rma(P, p), t, (a, b) => div(a, b) * 100), md = z(rma(M, p), t, (a, b) => div(a, b) * 100); return { pd, md, adx: rma(z(pd, md, (a, b) => div(Math.abs(a - b), a + b) * 100), p) }; }
  function supertrend(S, p, m) { const A = atr(S, p), o = arr(S.n), d = arr(S.n); let U, W, dir = 1; for (let i = p; i < S.n; i++) { const q = (S.h[i] + S.l[i]) / 2; let u = q + m * A[i], w = q - m * A[i]; if (W != N && S.c[i - 1] >= W) w = Math.max(w, W); if (U != N && S.c[i - 1] <= U) u = Math.min(u, U); if (dir === 1 ? S.c[i] < w : S.c[i] > u) dir = -dir; o[i] = dir === 1 ? w : u; d[i] = dir; U = u; W = w; } return { o, d }; }
  function sar(S, s, mx) { const o = arr(S.n); if (S.n < 3) return o; let up = S.c[1] >= S.c[0], af = s, ep = up ? S.h[1] : S.l[1], v = up ? S.l[0] : S.h[0]; o[1] = v; for (let i = 2; i < S.n; i++) { v += af * (ep - v); if (up) v = Math.min(v, S.l[i - 1], S.l[i - 2]); else v = Math.max(v, S.h[i - 1], S.h[i - 2]); if (up ? S.l[i] <= v : S.h[i] >= v) { up = !up; v = ep; ep = up ? S.h[i] : S.l[i]; af = s; v = up ? Math.min(v, S.l[i], S.l[i - 1]) : Math.max(v, S.h[i], S.h[i - 1]); } else if (up ? S.h[i] > ep : S.l[i] < ep) { ep = up ? S.h[i] : S.l[i]; af = Math.min(mx, af + s); } o[i] = v; } return o; }
  function zig(S, pct) { const q = []; let d = 0, hi = 0, lo = 0; for (let i = 1; i < S.n; i++) { if (d >= 0 && S.h[i] > S.h[hi]) hi = i; if (d <= 0 && S.l[i] < S.l[lo]) lo = i; if (d >= 0 && S.l[i] < S.h[hi] * (1 - pct / 100) && i > hi) { q.push([hi, S.h[hi]]); d = -1; lo = i; } else if (d <= 0 && S.h[i] > S.l[lo] * (1 + pct / 100) && i > lo) { q.push([lo, S.l[lo]]); d = 1; hi = i; } } q.push(d >= 0 ? [hi, S.h[hi]] : [lo, S.l[lo]]); return q; }
  // 支撐壓力：沿用晨報 app 的算法（轉折高低點聚成價位帶）
  function sr(S, look) { const f = Math.max(0, S.n - look), m = S.n - f, k = 3; if (m < 12) return []; const H = S.h.slice(f), W = S.l.slice(f), last = S.c[S.n - 1], pv = []; for (let i = k; i < m - k; i++) { let a = true, b = true; for (let j = i - k; j <= i + k; j++) if (j !== i) { if (H[j] >= H[i]) a = false; if (W[j] <= W[i]) b = false; } if (a) pv.push([H[i], i]); if (b) pv.push([W[i], i]); } const x = H.indexOf(Math.max(...H)), y = W.indexOf(Math.min(...W)); pv.push([H[x], x], [W[y], y]); pv.sort((a, b) => a[0] - b[0]); const tol = Math.max(last * .012, (H[x] - W[y]) / 60), g = []; pv.forEach(p => { const e = g[g.length - 1]; if (e && p[0] - e[0][0] <= tol) e.push(p); else g.push([p]); }); const o = g.map(e => ({ v: e.reduce((s, p) => s + p[0], 0) / e.length, n: new Set(e.map(p => p[1])).size, s: new Set(e.map(p => p[1])).size + Math.max(...e.map(p => p[1])) / m * 1.2 + (e.some(p => p[1] === x || p[1] === y) ? .6 : 0) })).filter(e => Math.abs(e.v / last - 1) > .004 && Math.abs(e.v / last - 1) < .25); const pick = q => q.sort((a, b) => b.s - a.s).slice(0, 4).sort((a, b) => Math.abs(a.v - last) - Math.abs(b.v - last)).slice(0, 2); return pick(o.filter(e => e.v > last)).map(e => ({ v: e.v, t: `壓力 碰 ${e.n} 次`, k: 'u' })).concat(pick(o.filter(e => e.v < last)).map(e => ({ v: e.v, t: `支撐 碰 ${e.n} 次`, k: 'd' }))); }
  const band = (m, s, k, nm) => { const u = z(m, s, (a, b) => a + k * b), d = z(m, s, (a, b) => a - k * b); return { lines: [L(nm + '上', u, 'm', 1), L(nm + '中', m, 2, 1), L(nm + '下', d, 'm', 1)], bands: [[u, d, 'm']] }; };

  const main = [
    ['ma', '均線 MA', [5, 10, 20, 60, 120, 240], (S, p) => ({ lines: p.map((q, k) => L('MA' + q, sma(S.c, q), k)) }), '趨勢'],
    ['ded', '均線扣抵', [], (S, p, all) => ({ marks: (all.ma || [5, 10, 20, 60, 120, 240]).map((q, k) => ({ i: S.n - q, k, t: String(q) })).filter(m => m.i >= 0) }), '趨勢'],
    ['ema', '指數均線 EMA', [12, 26, 50], (S, p) => ({ lines: p.map((q, k) => L('EMA' + q, ema(S.c, q), k, 1.3, [5, 3])) }), '趨勢'],
    ['wma', '加權均線 WMA', [10, 20], (S, p) => ({ lines: p.map((q, k) => L('WMA' + q, wma(S.c, q), k + 2, 1.3, [2, 2])) }), '趨勢'],
    ['hma', '赫爾均線 HMA', [20], (S, [p]) => ({ lines: [L('HMA' + p, wma(z(wma(S.c, Math.round(p / 2)), wma(S.c, p), (a, b) => 2 * a - b), Math.round(Math.sqrt(p))), 4)] }), '趨勢'],
    ['kama', '自適應均線 KAMA', [10], (S, [p]) => { const o = arr(S.n), d = diff(S.c).map(v => Math.abs(v || 0)), s = sum(d, p); let k = N; for (let i = p; i < S.n; i++) { const e = div(Math.abs(S.c[i] - S.c[i - p]), s[i]), q = (e * (2 / 3 - 2 / 31) + 2 / 31) ** 2; k = k == N ? S.c[i - 1] : k; o[i] = k += q * (S.c[i] - k); } return { lines: [L('KAMA' + p, o, 5)] }; }, '趨勢'],
    ['bbi', '多空指標 BBI', [3, 6, 12, 24], (S, p) => { const m = p.map(q => sma(S.c, q)); return { lines: [L('BBI', m[0].map((_, i) => m.some(a => a[i] == N) ? N : m.reduce((s, a) => s + a[i], 0) / m.length), 3, 1.6)] }; }, '趨勢'],
    ['gmma', '顧比均線 GMMA', [], S => ({ lines: [3, 5, 8, 10, 12, 15].map(q => L('', ema(S.c, q), 1, .8)).concat([30, 35, 40, 45, 50, 60].map(q => L('', ema(S.c, q), 2, .8))) }), '趨勢'],
    ['ichi', '一目均衡表', [9, 26, 52], (S, [a, b, c]) => { const m = q => z(hh(S.h, q), ll(S.l, q), (x, y) => (x + y) / 2), t = m(a), k = m(b), pad = arr(b), A = pad.concat(z(t, k, (x, y) => (x + y) / 2)), B = pad.concat(m(c)); return { lines: [L('轉換', t, 1), L('基準', k, 5), L('先行A', A, 'u', .8), L('先行B', B, 'd', .8), L('遲行', S.c.slice(b), 'm', .8)], bands: [[A, B, 'ud']], fut: b }; }, '趨勢'],
    ['alli', '鱷魚線', [13, 8, 5], (S, p) => { const m = mid(S); return { lines: p.map((q, k) => L(['顎', '齒', '唇'][k], arr([8, 5, 3][k]).concat(rma(m, q)), [1, 'u', 'd'][k])), fut: 8 }; }, '趨勢'],
    ['st', '超級趨勢線', [10, 3], (S, [p, m]) => { const r = supertrend(S, p, m); return { lines: [L('超級趨勢', r.o.map((v, i) => r.d[i] === 1 ? v : N), 'u', 1.8), L('', r.o.map((v, i) => r.d[i] === -1 ? v : N), 'd', 1.8)] }; }, '停損與轉向'],
    ['sar', '拋物線 SAR', [.02, .2], (S, [a, b]) => { const v = sar(S, a, b); return { dots: [{ n: 'SAR', a: v }] }; }, '停損與轉向'],
    ['chan', '吊燈線', [22, 3], (S, [p, m]) => { const A = atr(S, p); return { lines: [L('吊燈多', z(hh(S.h, p), A, (a, b) => a - m * b), 'u', 1, [4, 3]), L('吊燈空', z(ll(S.l, p), A, (a, b) => a + m * b), 'd', 1, [4, 3])] }; }, '停損與轉向'],
    ['zig', '轉折線 ZigZag（%）', [8], (S, [p]) => ({ zig: zig(S, p) }), '停損與轉向'],
    ['frac', '分形高低點', [2], (S, [p]) => { const u = arr(S.n), d = arr(S.n); for (let i = p; i < S.n - p; i++) { let a = 1, b = 1; for (let j = i - p; j <= i + p; j++) if (j !== i) { if (S.h[j] >= S.h[i]) a = 0; if (S.l[j] <= S.l[i]) b = 0; } if (a) u[i] = S.h[i] * 1.006; if (b) d[i] = S.l[i] * .994; } return { dots: [{ a: u, k: 'd' }, { a: d, k: 'u' }] }; }, '停損與轉向'],
    ['boll', '布林通道', [20, 2], (S, [p, k]) => band(sma(S.c, p), std(S.c, p), k, '布林'), '通道'],
    ['kelt', '肯特納通道', [20, 2, 10], (S, [p, k, a]) => band(ema(S.c, p), atr(S, a), k, '肯特納'), '通道'],
    ['donc', '唐奇安通道', [20], (S, [p]) => { const u = hh(S.h, p), d = ll(S.l, p); return { lines: [L('唐奇安上', u, 'u', 1), L('唐奇安下', d, 'd', 1)], bands: [[u, d, 'm']] }; }, '通道'],
    ['env', '均線包絡（%）', [20, 6], (S, [p, k]) => { const m = sma(S.c, p); return band(m, m.map(v => v == N ? N : v / 100), k, '包絡'); }, '通道'],
    ['reg', '線性回歸通道', [60, 2], (S, [p, k]) => { const f = S.n - p, m = arr(S.n), u = arr(S.n), d = arr(S.n); if (f < 0) return {}; const y = S.c.slice(f), mx = (p - 1) / 2, my = y.reduce((a, b) => a + b) / p; let a = 0, b = 0; y.forEach((v, i) => { a += (i - mx) * (v - my); b += (i - mx) ** 2; }); const s = a / b, e = Math.sqrt(y.reduce((q, v, i) => q + (v - my - s * (i - mx)) ** 2, 0) / p); y.forEach((_, i) => { const v = my + s * (i - mx); m[f + i] = v; u[f + i] = v + k * e; d[f + i] = v - k * e; }); return { lines: [L('回歸上', u, 'm', 1), L('回歸中', m, 3, 1.2), L('回歸下', d, 'm', 1)], bands: [[u, d, 'm']] }; }, '通道'],
    ['vwap', '近期均價 VWAP', [20], (S, [p]) => ({ lines: [L('均價' + p, z(sum(typ(S).map((t, i) => t * S.v[i]), p), sum(S.v, p), (a, b) => b ? a / b : N), 0, 1.6)] }), '價位'],
    ['sr', '支撐壓力', [160], (S, [p]) => ({ hs: sr(S, p) }), '價位'],
    ['vp', '分價量（畫面範圍）', [26], (S, [p]) => ({ vp: p }), '價位'],
    ['fib', '黃金分割', [120], (S, [p]) => { const f = Math.max(0, S.n - p), a = Math.max(...S.h.slice(f)), b = Math.min(...S.l.slice(f)), up = S.h.lastIndexOf(a) > S.l.lastIndexOf(b); return { hs: [0, .236, .382, .5, .618, .786, 1].map(q => ({ v: up ? a - (a - b) * q : b + (a - b) * q, t: (q * 100).toFixed(1).replace('.0', '') + '%', k: 0 })) }; }, '價位'],
    ['gap', '跳空缺口', [120], (S, [p]) => { const o = []; for (let i = Math.max(1, S.n - p); i < S.n; i++) { if (S.l[i] > S.h[i - 1]) { let b = S.l[i]; const a = S.h[i - 1]; for (let j = i + 1; j < S.n; j++) b = Math.min(b, S.l[j]); if (b > a) o.push({ i, a: b, b: a, k: 'u' }); } else if (S.h[i] < S.l[i - 1]) { const a = S.l[i - 1]; let b = S.h[i]; for (let j = i + 1; j < S.n; j++) b = Math.max(b, S.h[j]); if (b < a) o.push({ i, a, b, k: 'd' }); } } return { rects: o }; }, '價位'],
    ['cdp', '逆勢操作 CDP', [], S => { const i = S.n - 1, H = S.h[i], W = S.l[i], c = (H + W + 2 * S.c[i]) / 4; return { hs: [[c + H - W, 'AH', 'u'], [2 * c - W, 'NH', 'u'], [c, 'CDP', 'm'], [2 * c - H, 'NL', 'd'], [c - H + W, 'AL', 'd']].map(([v, t, k]) => ({ v, t, k })) }; }, '價位'],
  ];

  const sub = [
    ['vol', '成交量', [5, 20], (S, p) => ({ bars: S.v, vol: 1, min: 0, lines: p.map((q, k) => L('均' + q, sma(S.v, q), k * 2)) }), '量能'],
    ['kd', 'KDJ', [9, 3, 3], (S, p) => { const r = kd(S, ...p); return { lines: [L('K', r.K, 0), L('D', r.D, 1), L('J', r.J, 2, .9)], guides: [20, 50, 80], min: -10, max: 110 }; }, '擺盪'],
    ['macd', 'MACD', [12, 26, 9], (S, p) => { const r = macd(S.c, ...p); return { bars: r.osc, zero: 1, lines: [L('DIF', r.dif, 0), L('MACD', r.dea, 1)] }; }, '擺盪'],
    ['rsi', 'RSI', [6, 12], (S, p) => ({ lines: p.map((q, k) => L('RSI' + q, rsi(S.c, q), k)), guides: [30, 50, 70], min: 0, max: 100 }), '擺盪'],
    ['srsi', '隨機 RSI', [14, 14, 3, 3], (S, [a, b, c, d]) => { const r = rsi(S.c, a), H = hh(r, b), W = ll(r, b), k = sma(r.map((v, i) => H[i] == N || W[i] == N ? N : H[i] > W[i] ? (v - W[i]) / (H[i] - W[i]) * 100 : 50), c); return { lines: [L('K', k, 0), L('D', sma(k, d), 1)], guides: [20, 80], min: 0, max: 100 }; }, '擺盪'],
    ['wr', '威廉 %R', [14], (S, [p]) => { const H = hh(S.h, p), W = ll(S.l, p); return { lines: [L('%R', S.c.map((c, i) => H[i] == N ? N : H[i] > W[i] ? (c - H[i]) / (H[i] - W[i]) * 100 : -50), 3)], guides: [-80, -50, -20], min: -100, max: 0 }; }, '擺盪'],
    ['cci', 'CCI 順勢', [20], (S, [p]) => { const t = typ(S), m = sma(t, p); return { lines: [L('CCI', t.map((v, i) => { if (m[i] == N) return N; let s = 0; for (let j = i - p + 1; j <= i; j++) s += Math.abs(t[j] - m[i]); return s ? (v - m[i]) / (.015 * s / p) : 0; }), 3)], guides: [-100, 100], zero: 1 }; }, '擺盪'],
    ['uo', '終極指標', [7, 14, 28], (S, p) => { const bp = S.c.map((c, i) => i ? c - Math.min(S.l[i], S.c[i - 1]) : N), t = tr(S), q = p.map(k => z(sum(bp, k), sum(t, k), div)); return { lines: [L('UO', q[0].map((v, i) => q[2][i] == N ? N : (4 * v + 2 * q[1][i] + q[2][i]) / 7 * 100), 4)], guides: [30, 50, 70], min: 0, max: 100 }; }, '擺盪'],
    ['psy', '心理線 PSY', [12], (S, [p]) => ({ lines: [L('PSY', sma(diff(S.c).map(v => v == N ? N : v > 0 ? 100 : 0), p), 0)], guides: [25, 50, 75], min: 0, max: 100 }), '擺盪'],
    ['bbp', '布林 %B', [20, 2], (S, [p, k]) => { const m = sma(S.c, p), s = std(S.c, p); return { lines: [L('%B', S.c.map((c, i) => m[i] == N ? N : s[i] ? (c - m[i] + k * s[i]) / (2 * k * s[i]) * 100 : 50), 1)], guides: [0, 50, 100] }; }, '擺盪'],
    ['bias', '乖離率 BIAS（%）', [5, 20, 60], (S, p) => ({ zero: 1, lines: p.map((q, k) => L('乖離' + q, z(S.c, sma(S.c, q), (a, b) => (a / b - 1) * 100), k)) }), '動能'],
    ['b36', '3-6 乖離', [3, 6], (S, [a, b]) => ({ zero: 1, bars: z(sma(S.c, a), sma(S.c, b), (x, y) => x - y), lines: [] }), '動能'],
    ['mtm', '動量 MTM', [10, 10], (S, [p, q]) => { const m = diff(S.c, p); return { zero: 1, lines: [L('MTM', m, 0), L('均', sma(m, q), 1)] }; }, '動能'],
    ['roc', '變動率 ROC（%）', [12], (S, [p]) => ({ zero: 1, lines: [L('ROC', S.c.map((c, i) => i < p ? N : (c / S.c[i - p] - 1) * 100), 0)] }), '動能'],
    ['dma', '均線差 DMA', [10, 50, 10], (S, [a, b, c]) => { const d = z(sma(S.c, a), sma(S.c, b), (x, y) => x - y); return { zero: 1, lines: [L('DMA', d, 0), L('AMA', sma(d, c), 1)] }; }, '動能'],
    ['trix', 'TRIX', [12, 9], (S, [p, q]) => { const e = ema(ema(ema(S.c, p), p), p), t = e.map((v, i) => i < 3 * p - 2 ? N : (v / e[i - 1] - 1) * 100); return { zero: 1, lines: [L('TRIX', t, 0), L('均', sma(t, q), 1)] }; }, '動能'],
    ['tsi', '真實強弱 TSI', [25, 13, 7], (S, [a, b, c]) => { const d = diff(S.c), t = z(ema(ema(d, a), b), ema(ema(d.map(v => v == N ? N : Math.abs(v)), a), b), (x, y) => div(x, y) * 100); return { zero: 1, lines: [L('TSI', t, 0), L('訊號', ema(t, c), 1)] }; }, '動能'],
    ['ao', '動量震盪 AO', [5, 34], (S, [a, b]) => ({ zero: 1, bars: z(sma(mid(S), a), sma(mid(S), b), (x, y) => x - y), lines: [] }), '動能'],
    ['dpo', '去趨勢 DPO', [20], (S, [p]) => { const m = sma(S.c, p), k = Math.floor(p / 2) + 1; return { zero: 1, lines: [L('DPO', S.c.map((c, i) => i < k || m[i - k] == N ? N : c - m[i - k]), 3)] }; }, '動能'],
    ['dmi', 'DMI／ADX', [14], (S, [p]) => { const r = dmi(S, p); return { lines: [L('+DI', r.pd, 'u'), L('−DI', r.md, 'd'), L('ADX', r.adx, 0, 1.6)], guides: [25], min: 0 }; }, '趨勢強弱'],
    ['aroon', '阿隆', [25], (S, [p]) => { const f = (a, g) => a.map((_, i) => { if (i < p) return N; let b = i - p; for (let j = b + 1; j <= i; j++) if (g(a[j], a[b])) b = j; return (p - i + b) / p * 100; }); return { lines: [L('上', f(S.h, (x, y) => x >= y), 'u'), L('下', f(S.l, (x, y) => x <= y), 'd')], guides: [50], min: 0, max: 100 }; }, '趨勢強弱'],
    ['vtx', '渦流 VI', [14], (S, [p]) => { const t = sum(tr(S), p), a = sum(S.h.map((h, i) => i ? Math.abs(h - S.l[i - 1]) : N), p), b = sum(S.l.map((l, i) => i ? Math.abs(l - S.h[i - 1]) : N), p); return { lines: [L('VI+', z(a, t, div), 'u'), L('VI−', z(b, t, div), 'd')], guides: [1] }; }, '趨勢強弱'],
    ['elder', '多空力道', [13], (S, [p]) => { const e = ema(S.c, p); return { zero: 1, lines: [L('多方', z(S.h, e, (a, b) => a - b), 'u'), L('空方', z(S.l, e, (a, b) => a - b), 'd')] }; }, '趨勢強弱'],
    ['rs', '和大盤比（比值）', [20], (S, [p]) => S.x ? { lines: [L('比值', S.x, 3, 1.5), L('均', sma(S.x, p), 'm')] } : { note: '大盤版不適用' }, '趨勢強弱'],
    ['obv', '能量潮 OBV', [20], (S, [p]) => { const o = cum(diff(S.c).map((v, i) => Math.sign(v || 0) * S.v[i])); return { lines: [L('OBV', o, 1), L('均', sma(o, p), 'm')] }; }, '量能'],
    ['mfi', '資金流量 MFI', [14], (S, [p]) => { const t = typ(S), d = diff(t).map((v, i) => v == N ? N : Math.abs(v) < t[i] * 1.2e-5 ? 0 : v), a = sum(d.map((v, i) => v == N ? N : v > 0 ? t[i] * S.v[i] : 0), p), b = sum(d.map((v, i) => v == N ? N : v < 0 ? t[i] * S.v[i] : 0), p); return { lines: [L('MFI', z(a, b, (x, y) => x + y ? x / (x + y) * 100 : 50), 4)], guides: [20, 50, 80], min: 0, max: 100 }; }, '量能'],
    ['vr', '成交量比率 VR', [26], (S, [p]) => { const d = diff(S.c), f = g => sum(d.map((v, i) => v == N ? N : g(v) ? S.v[i] : 0), p), u = f(v => v > 0), w = f(v => v < 0), e = f(v => v === 0); return { lines: [L('VR', u.map((v, i) => v == N ? N : w[i] + e[i] ? (v + e[i] / 2) / (w[i] + e[i] / 2) * 100 : N), 0)], guides: [70, 150], min: 0 }; }, '量能'],
    ['rvol', '量比（今量÷均量）', [20], (S, [p]) => ({ min: 0, bars: z(S.v, sma(S.v, p), div), vol: 1, guides: [1, 2], lines: [] }), '量能'],
    ['cmf', '資金流 CMF', [20], (S, [p]) => { const m = clv(S); return { zero: 1, bars: z(sum(m.map((v, i) => v * S.v[i]), p), sum(S.v, p), div), lines: [] }; }, '量能'],
    ['ad', '累積分佈 A/D', [], S => ({ lines: [L('A/D', cum(clv(S).map((v, i) => v * S.v[i])), 5)] }), '量能'],
    ['cho', '蔡金震盪', [3, 10], (S, [a, b]) => { const q = cum(clv(S).map((v, i) => v * S.v[i])); return { zero: 1, lines: [L('蔡金', z(ema(q, a), ema(q, b), (x, y) => x - y), 5)] }; }, '量能'],
    ['efi', '強力指標', [13], (S, [p]) => ({ zero: 1, bars: ema(diff(S.c).map((v, i) => v == N ? N : v * S.v[i]), p), lines: [] }), '量能'],
    ['pvt', '價量趨勢 PVT', [], S => ({ lines: [L('PVT', cum(S.c.map((c, i) => i ? (c / S.c[i - 1] - 1) * S.v[i] : 0)), 1)] }), '量能'],
    ['nvi', '負量／正量指標', [], S => { let a = 100, b = 100; const n = [], q = []; S.c.forEach((c, i) => { if (i) { const r = c / S.c[i - 1]; if (S.v[i] < S.v[i - 1]) a *= r; else if (S.v[i] > S.v[i - 1]) b *= r; } n.push(a); q.push(b); }); return { lines: [L('負量', n, 0), L('正量', q, 1)] }; }, '量能'],
    ['emv', '簡易波動 EMV', [14, 9], (S, [p, q]) => { const m = mid(S), e = sma(m.map((v, i) => i && S.v[i] ? (v - m[i - 1]) * (S.h[i] - S.l[i]) / S.v[i] * 1e6 : i ? 0 : N), p); return { zero: 1, lines: [L('EMV', e, 0), L('均', sma(e, q), 1)] }; }, '量能'],
    ['wvad', '威廉變異量 WVAD', [24], (S, [p]) => ({ zero: 1, bars: sum(S.c.map((c, i) => S.h[i] > S.l[i] ? (c - S.o[i]) / (S.h[i] - S.l[i]) * S.v[i] : 0), p), lines: [] }), '量能'],
    ['arbr', '人氣意願 AR／BR', [26], (S, [p]) => { const s = f => sum(S.c.map((_, i) => i ? f(i) : N), p), a = z(s(i => S.h[i] - S.o[i]), s(i => S.o[i] - S.l[i]), (x, y) => y ? x / y * 100 : N), b = z(s(i => Math.max(0, S.h[i] - S.c[i - 1])), s(i => Math.max(0, S.c[i - 1] - S.l[i])), (x, y) => y ? x / y * 100 : N); return { lines: [L('AR', a, 0), L('BR', b, 1)], guides: [100], min: 0 }; }, '量能'],
    ['cr', '中間意願 CR', [26], (S, [p]) => { const m = mid(S), s = f => sum(S.c.map((_, i) => i ? f(i) : N), p); return { lines: [L('CR', z(s(i => Math.max(0, S.h[i] - m[i - 1])), s(i => Math.max(0, m[i - 1] - S.l[i])), (x, y) => y ? x / y * 100 : N), 2)], guides: [100], min: 0 }; }, '量能'],
    ['atr', '真實波幅 ATR（%）', [14], (S, [p]) => ({ lines: [L('ATR%', z(atr(S, p), S.c, (a, b) => a / b * 100), 5)], min: 0 }), '波動'],
    ['bbw', '布林帶寬（%）', [20, 2], (S, [p, k]) => ({ lines: [L('帶寬', z(std(S.c, p), sma(S.c, p), (a, b) => 2 * k * a / b * 100), 1)], min: 0 }), '波動'],
    ['hv', '歷史波動率（年化 %）', [20], (S, [p]) => { const r = S.c.map((c, i) => i ? Math.log(c / S.c[i - 1]) : N), m = sma(r, p); return { lines: [L('HV', r.map((_, i) => { if (m[i] == N) return N; let s = 0; for (let j = i - p + 1; j <= i; j++) s += (r[j] - m[i]) ** 2; return Math.sqrt(s / (p - 1) * 252) * 100; }), 5)], min: 0 }; }, '波動'],
    ['mass', '梅斯線', [25], (S, [p]) => { const r = S.h.map((h, i) => h - S.l[i]), e = ema(r, 9); return { lines: [L('梅斯', sum(z(e, ema(e, 9), div), p), 3)], guides: [26.5, 27] }; }, '波動'],
  ];
  const mk = a => a.map(([id, name, p, f, g]) => ({ id, name, p, f, g }));
  return { main: mk(main), sub: mk(sub), fn: { sma, ema, rma, std, hh, ll, rsi, kd, macd, dmi, atr, supertrend, sar } };
})();
if (typeof module !== 'undefined') module.exports = IND;
