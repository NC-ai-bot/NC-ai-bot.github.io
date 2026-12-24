{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { C, esc, ds } = CH;
const LS = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('feel-' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('feel-' + k, JSON.stringify(v)); } catch (e) {} } };
const pc = (v, n = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(n) + '%', cl = v => v > 0 ? 'u' : v < 0 ? 'd' : '';
const A = { u: '看漲', d: '看跌', n: '不會買' };

// ---------- 設定 ----------
const DEF = { main: ['ma'], sub: ['vol', 'kd', 'macd'], q: {} };
let I = Object.assign({}, DEF, LS.get('ind', {})), O = Object.assign({ m: 's', h: 10, k: 'any', ix: 'both', blind: true, log: false, per: 'D' }, LS.get('opt', {}));
const defOf = w => id => { const d = IND[w].find(x => x.id === id); return d && Object.assign({}, d, { q: I.q[id] && I.q[id].length === d.p.length ? I.q[id] : d.p }); };
const applyInd = () => { C.main = I.main.map(defOf('main')).filter(Boolean); C.sub = I.sub.map(defOf('sub')).filter(Boolean); };
const press = (sel, key, val) => $$(sel + ' button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset[key]) === String(val)));

// ---------- 資料 ----------
const cache = new Map(); let LIST = null, J1 = {}, TSE = null;
async function get(u) { for (let k = 0; ; k++) { try { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r; } catch (e) { if (k > 1) throw e; await new Promise(r => setTimeout(r, 500 * (k + 1))); } } }
// p/N.csv：每包約 6 檔，用「#代號」分段；每行是 日期,開,高,低,收,量（個股已還原除權息）
const packs = new Map();
async function pack(c) { const n = c === 'TSE01' || c === 'OTC01' ? 0 : item(c)[3]; if (!packs.has(n)) { if (packs.size > 8) packs.delete([...packs.keys()].find(k => k)); packs.set(n, get(`p/${n}.csv`).then(r => r.text())); } let t; try { t = await packs.get(n); } catch (e) { packs.delete(n); throw e; } const a = t.indexOf('#' + c + '\n') + c.length + 2, b = t.indexOf('#', a); return t.slice(a, b < 0 ? undefined : b).trim().split('\n'); }
async function load(c) {
  if (cache.has(c)) return cache.get(c);
  const D = { d: [], o: [], h: [], l: [], c: [], v: [] }; (await pack(c)).forEach(x => { const a = x.split(','); D.d.push(+a[0]); D.o.push(+a[1]); D.h.push(+a[2]); D.l.push(+a[3]); D.c.push(+a[4]); D.v.push(+a[5]); });
  D.n = D.d.length; D.m5 = IND.fn.sma(D.c, 5); D.m20 = IND.fn.sma(D.c, 20); D.m60 = IND.fn.sma(D.c, 60); D.v20 = IND.fn.sma(D.v, 20); D.hh = IND.fn.hh(D.c, 60); D.h20 = IND.fn.hh(D.h, 20); D.l20 = IND.fn.ll(D.l, 20); D.rsi = IND.fn.rsi(D.c, 12); D.at = new Map(D.d.map((d, i) => [d, i]));
  if (cache.size > 25) cache.delete(cache.keys().next().value); cache.set(c, D); return D;
}
const T = { any: () => true, nh: (D, i) => D.c[i] >= D.hh[i], dd: (D, i) => D.c[i] <= D.hh[i] * .9, a60: (D, i) => D.c[i] > D.m60[i], b60: (D, i) => D.c[i] <= D.m60[i], sq: (D, i) => D.h20[i] / D.l20[i] < 1.08, vs: (D, i) => D.v[i] > 2 * D.v20[i - 1] };
const pkey = { D: d => d, W: d => { const t = Date.UTC(Math.floor(d / 1e4), Math.floor(d / 100) % 100 - 1, d % 100) / 864e5; return Math.floor((t + 3) / 7); }, M: d => Math.floor(d / 100), Q: d => Math.floor(d / 1e4) * 4 + Math.ceil((Math.floor(d / 100) % 100) / 3), Y: d => Math.floor(d / 1e4) };
function series(D, lim, p, k, idx) {
  const S = { t: [], o: [], h: [], l: [], c: [], v: [], x: idx ? null : [] }; let key = null;
  for (let i = 0; i <= lim; i++) { const q = pkey[p](D.d[i]), j = S.t.length - 1; let x = null; if (!idx) { const e = TSE.at.get(D.d[i]); x = e == null ? (j >= 0 ? S.x[j] : null) : D.c[i] / TSE.c[e] * 1e3 * k; } if (q !== key) { S.t.push(D.d[i]); S.o.push(D.o[i] * k); S.h.push(D.h[i] * k); S.l.push(D.l[i] * k); S.c.push(D.c[i] * k); S.v.push(D.v[i]); if (!idx) S.x.push(x); key = q; } else { S.t[j] = D.d[i]; S.h[j] = Math.max(S.h[j], D.h[i] * k); S.l[j] = Math.min(S.l[j], D.l[i] * k); S.c[j] = D.c[i] * k; S.v[j] += D.v[i]; if (!idx) S.x[j] = x; } }
  S.n = S.t.length; return S;
}

// ---------- 出題 ----------
let Q = null, D = null, ext = 0, t0 = 0, job = 0, tm = 0;
const isIdx = () => Q.m === 'i', item = c => LIST.items.find(x => x[0] === c) || [c, c, ''];
const err = f => { $('#msg').hidden = false; $('#msg').textContent = '資料沒有載入成功。'; const b = document.createElement('button'); b.className = 'b'; b.textContent = '再試一次'; b.onclick = f; $('#msg').append(b); };
async function newQ() {
  const me = ++job; clearInterval(tm); busy(true); $('#msg').hidden = false; $('#msg').textContent = '正在抽題…';
  try {
    const pool = O.m === 'i' ? (O.ix === 'both' ? ['TSE01', 'OTC01'] : [O.ix]) : LIST.items.filter(x => x[2] !== '大盤').map(x => x[0]);
    for (let k = 0; k < 40; k++) {
      const c = pool[Math.floor(Math.random() * pool.length)], d = await load(c); if (me !== job) return; const ok = []; for (let i = 240; i + O.h < d.n; i++) if (T[O.k](d, i)) ok.push(i);
      if (!ok.length) continue; Q = { m: O.m, c, i: ok[Math.floor(Math.random() * ok.length)], h: O.h, d: 0 }; Q.d = d.d[Q.i]; D = d; ext = 0; LS.set('q', Q); return show();
    }
    $('#msg').textContent = '這個題型目前抽不到題目，請到「出題」換一種。';
  } catch (e) { if (me === job) err(newQ); }
}
const busy = b => ['#a-u', '#a-n', '#a-d'].forEach(s => $(s).disabled = b);
function render(keep) {
  const p = O.per, end = Q.a ? Math.min(D.n - 1, Q.i + Q.h + ext) : Q.i, k = O.blind && !Q.a ? 100 / D.c[Q.i] : 1; C.S = series(D, end, p, k, isIdx()); C.vis = C.S.n; C.dec = Q.a ? series(D, Q.i, p, 1, true).n - 1 : null; C.blind = O.blind && !Q.a; C.log = O.log; C.per = p; if (!keep) { C.end = null; C.cur = null; } CH.calc(); CH.draw();
}
const VN = { D: 75, W: 75, M: 60, Q: 40, Y: 15 };
function show() {
  $('#msg').hidden = true; C.n = Math.round(VN[O.per] * Math.min(2, Math.max(1, $('#cw').clientWidth / 400))); $('#more').hidden = true; $('#ask').hidden = false; $('#aft').hidden = true; busy(false); press('#mode', 'm', Q.m); press('#per', 'p', O.per);
  const it = item(Q.c); $('#info').innerHTML = `<div class="info"><p><b>${O.blind ? (isIdx() ? '大盤指數，名稱已遮住' : '個股，股名已遮住') : esc(it[1]) + ' ' + ds(Q.d)}</b><small>${Q.h} 個交易日後，收盤價會比現在高還是低？</small></p></div>`; t0 = Date.now(); render(); scrollTo(0, 0);
}
function outcome() { const e = Q.i + Q.h, c0 = D.c[Q.i], r = (D.c[e] / c0 - 1) * 100; let mx = -1e9, mn = 1e9; for (let i = Q.i + 1; i <= e; i++) { mx = Math.max(mx, D.h[i]); mn = Math.min(mn, D.l[i]); } return { r: +r.toFixed(2), mx: +((mx / c0 - 1) * 100).toFixed(1), mn: +((mn / c0 - 1) * 100).toFixed(1) }; }
function models() {
  const i = Q.i, f = Math.max(0, i - 500), ta = TASCORE.compute(D.d.slice(f, i + 1).map((d, j) => { const k = f + j; return [String(d), D.o[k], D.h[k], D.l[k], D.c[k], D.v[k]]; })); let j = '', js = 0;
  if (isIdx()) { let mb = 9; for (let k = i - 9; k <= i; k++) mb = Math.min(mb, D.c[k] / D.m20[k] - 1); if (D.c[i] > D.m60[i]) { j = '大盤在季線上，可以找股票買'; js = 1; } else if (mb < -.07 && D.c[i] > D.m5[i]) { j = '急跌後站回五日線，搶反彈的條件成立'; js = 1; } else j = '大盤在季線下，空手等待'; }
  else if (Q.d < 20180102) j = '2018 年以前沒有 J1b 的紀錄'; else { j = '沒有選這檔'; for (const [a, b, ret] of J1[Q.c] || []) { if (a === Q.d) { j = `當天選進。那一筆後來${b ? '出場' : '到目前'} ${pc(ret)}`; js = 1; } else if (a < Q.d && (!b || Q.d < b)) { j = `持有中。那一筆後來${b ? '出場' : '到目前'} ${pc(ret)}`; js = 1; } else if (b === Q.d) { j = `當天決定賣出，那一筆 ${pc(ret)}`; js = -1; } } }
  return { ta, j, js };
}
function ctx() { const i = Q.i, e = TSE.at.get(Q.d), g = {}; const b = v => v ? 1 : 0; g.a = b(T.a60(D, i)); g.h = b(T.nh(D, i)); g.p = b(T.dd(D, i)); g.q = b(T.sq(D, i)); g.v = b(T.vs(D, i)); g.s = Math.round(D.rsi[i]); if (e != null && TSE.m60[e]) g.k = b(TSE.c[e] > TSE.m60[e]); return g; }
const verdict = (a, r) => a === 'n' ? (r > 0 ? '沒買，錯過這段漲' : r < 0 ? '沒買，躲過這段跌' : '沒買，後來平盤') : (a === 'u' ? r > 0 : r < 0) ? A[a] + '，看對了' : r === 0 ? A[a] + '，後來平盤' : A[a] + '，看錯了';
function answer(a) {
  if (!Q || Q.a || $('#a-u').disabled) return; Q.a = a; const o = outcome(), M = models();
  if (!Q.rid) { Q.rid = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); add({ id: Q.rid, t: Date.now(), m: Q.m, c: Q.c, d: Q.d, h: Q.h, a, r: o.r, mx: o.mx, mn: o.mn, ta: M.ta ? M.ta.score : null, j: M.js, p: O.per, k: O.k, b: O.blind ? 1 : 0, s: Math.min(3600, Math.round((Date.now() - t0) / 1000)), x: ctx() }); }
  LS.set('q', Q); reveal(o, M, true);
}
function reveal(o, M, anim) {
  $('#ask').hidden = true; $('#aft').hidden = false; $('#a-ext').disabled = false; const it = item(Q.c), end = D.d[Q.i + Q.h], ts = M.ta ? M.ta.score : null, tc = ts == null ? '' : ts >= 60 ? 'u' : ts <= 40 ? 'd' : '';
  $('#info').innerHTML = `<div class="res"><b>${verdict(Q.a, o.r)}</b><strong class="${cl(o.r)}">${pc(o.r)}</strong><small>${esc(it[1])}${isIdx() ? '' : ' ' + esc(it[0])}，${ds(Q.d)} 到 ${ds(end)}</small></div>`;
  $('#more').innerHTML = `<div><div class="row"><span>途中高低</span><span>最高 <b class="${cl(o.mx)}">${pc(o.mx)}</b>，最低 <b class="${cl(o.mn)}">${pc(o.mn)}</b></span></div>${ts == null ? '' : `<div class="row"><span>技術評分</span><span>${ts} 分，${TASCORE.label(ts)}${tc && o.r ? `。${(tc === 'u') === (o.r > 0) ? '模型看對' : '模型看錯'}` : '。模型沒有表態'}</span></div>`}<div class="row"><span>J1b 模型</span><span>${esc(M.j)}</span></div></div>${M.ta ? `<details><summary>看技術評分的 ${M.ta.items.length} 個項目</summary>${M.ta.items.map(x => `<div class="row"><span>${esc(x.name)}<br>${x.score} 分</span><span>${esc(x.val)}</span></div>`).join('')}</details>` : ''}`; $('#more').hidden = false;
  render(); scrollTo(0, 0); clearInterval(tm);
  if (anim && !matchMedia('(prefers-reduced-motion:reduce)').matches && C.S.n - 1 > C.dec) { const N = C.S.n, a0 = C.dec + 1; let v = a0; C.vis = v; CH.draw(); tm = setInterval(() => { v = Math.min(N, v + Math.max(1, Math.round((N - a0) / 14))); C.vis = v; CH.redraw(); if (v >= N) clearInterval(tm); }, 65); }
}
async function reopen(q) { const me = ++job; clearInterval(tm); page('p'); $('#msg').hidden = false; $('#msg').textContent = '正在打開…'; try { const d = await load(q.c); if (me !== job) return; D = d; const i = d.at.get(q.d); if (i == null || i + q.h >= d.n) return newQ(); Q = { m: q.m, c: q.c, i, h: q.h, d: q.d, a: q.a, rid: q.rid || q.id }; ext = 0; O.m = Q.m; $('#msg').hidden = true; press('#mode', 'm', Q.m); press('#per', 'p', O.per); C.n = Math.round(VN[O.per] * Math.min(2, Math.max(1, $('#cw').clientWidth / 400))); if (Q.a) reveal(outcome(), models(), false); else show(); } catch (e) { if (me === job) err(() => reopen(q)); } }

// ---------- 紀錄（store.js，只存這支手機） ----------
const rows = REC.rows, add = r => REC.add(r).then(note), del = id => REC.del(id).then(note);
const note = () => { $('#sync').textContent = REC.ok === false ? '這個瀏覽器不讓 app 存資料，關掉後紀錄會不見。請改用一般模式打開，不要用無痕模式。' : `共 ${rows().length} 題，只存在這支手機，不會上傳。換手機或刪掉 app 之前，記得先備份。`; };
const say = t => { $('#sync').textContent = t; };
$('#bk-out').onclick = async () => { const n = new Date(), nm = `盤感訓練紀錄_${n.getFullYear()}${String(n.getMonth() + 1).padStart(2, '0')}${String(n.getDate()).padStart(2, '0')}.json`, f = new File([JSON.stringify({ app: 'feel', rows: rows() })], nm, { type: 'application/json' }); try { if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = nm; l.click(); setTimeout(() => URL.revokeObjectURL(u), 9e3); };
$('#bk-in').onclick = () => $('#bk-f').click();
$('#bk-f').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const j = JSON.parse(await f.text()); if (j.app !== 'feel' || !Array.isArray(j.rows)) throw 0; const n = await REC.merge(j.rows); report(); say(n ? `匯入了 ${n} 題，已經有的不會重複。` : '這個檔案裡的題目，這支手機都已經有了。'); } catch (_) { say('這個檔案讀不出來，請選「備份成檔案」存下來的那個檔。'); } };

// ---------- 成績 ----------
let F = { m: '', h: 0 };
const calls = R => R.filter(r => r.a !== 'n'), mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function score(R, f) { const g = R.map(r => [f(r), r.r]).filter(x => x[0]), n = g.length; if (!n) return { n: 0 }; const U = g.filter(x => x[0] === 'u').length, pu = R.filter(r => r.r > 0).length / R.length, pd = R.filter(r => r.r < 0).length / R.length; return { n, hit: g.filter(x => x[0] === 'u' ? x[1] > 0 : x[1] < 0).length / n, ret: mean(g.map(x => x[0] === 'u' ? x[1] : -x[1])), exp: (U * pu + (n - U) * pd) / n }; }
const G = [['股價在季線上', r => r.x.a], ['股價在季線下', r => !r.x.a], ['大盤在季線上', r => r.x.k === 1, 's'], ['大盤在季線下', r => r.x.k === 0, 's'], ['創 60 日新高', r => r.x.h], ['從高點跌逾一成', r => r.x.p], ['盤整', r => r.x.q], ['爆量', r => r.x.v], ['RSI 70 以上', r => r.x.s >= 70], ['RSI 30 以下', r => r.x.s <= 30]];
function report() {
  const R = rows().filter(r => (!F.m || r.m === F.m) && (!F.h || r.h === F.h)), X = $('#rep'); note(); press('#fm', 'f', F.m); press('#fh', 'f', F.h);
  if (!R.length) { X.innerHTML = `<div class="empty"><h2>還沒有成績</h2><p>回到練習頁作答，每一題都會記在這裡。累積到 30 題左右，才看得出你的判斷和亂猜有沒有差別。</p></div>`; return; }
  const V = calls(R), me = score(V, r => r.a), ta = score(V, r => r.ta >= 60 ? 'u' : r.ta != null && r.ta <= 40 ? 'd' : ''), up = score(V, () => 'u'), P = v => (v * 100).toFixed(0) + '%';
  let h, p; if (!me.n) { h = `${R.length} 題都選了不會買`; p = '選看漲或看跌，才會有命中率。'; } else { const z = (me.hit - me.exp) / Math.sqrt(me.exp * (1 - me.exp) / me.n || 1); h = `${me.n} 次出手，看對 ${P(me.hit)}`; const b = `照你看漲看跌的比例隨便猜，大約會中 ${P(me.exp)}。`; p = b + (me.n < 30 ? `再做 ${30 - me.n} 題，這個比較才有參考價值。` : z > 2 ? '你明顯比亂猜準，不太像運氣。' : z < -2 ? '你明顯比亂猜差，可以看下面是哪一種盤拖累你。' : '目前的差距還在運氣範圍內。'); }
  const tr = (n, s, c) => `<tr class="${c || ''}"><td>${n}</td><td>${s.n}</td><td>${s.n ? P(s.hit) : '—'}</td><td class="${s.n ? cl(s.ret) : ''}">${s.n ? pc(s.ret) : '—'}</td></tr>`, by = a => R.filter(r => r.a === a), line = a => { const g = by(a); return `<tr><td>${A[a]}</td><td>${g.length}</td><td class="${g.length ? cl(mean(g.map(r => r.r))) : ''}">${g.length ? pc(mean(g.map(r => r.r))) : '—'}</td></tr>`; };
  const gs = G.filter(g => !g[2] || F.m !== 'i').map(([n, f, k]) => { const q = V.filter(r => r.x && (!k || r.m === k) && f(r)); return [n, score(q, r => r.a)]; }).filter(x => x[1].n >= 5);
  X.innerHTML = `<div class="find"><h2>${h}</h2><p>${p}</p></div>${me.n ? `<h3>同樣的題目，和模型比</h3><table><thead><tr><th></th><th>出手</th><th>看對</th><th>平均賺賠</th></tr></thead><tbody>${tr('你', me, 'me')}${tr('技術評分', ta)}${tr('每題都看漲', up)}</tbody></table>` : ''}
  <h3>你選了之後，股價平均怎麼走</h3><table><thead><tr><th></th><th>題數</th><th>後來平均漲跌</th></tr></thead><tbody>${line('u')}${line('n')}${line('d')}</tbody></table><p class="m" style="font-size:.88rem">盤感好的話，看漲那列應該最高，看跌那列應該最低。</p>
  ${me.n > 4 ? '<h3>命中率的變化</h3><svg id="cum" role="img" aria-label="累積命中率走勢"></svg>' : ''}
  ${gs.length ? `<h3>哪一種盤你看得準</h3>${gs.map(([n, s]) => `<div class="g"><span>${n}<small>${s.n} 次</small></span><div class="tr"><i style="width:${s.hit * 100}%"></i><u style="left:${s.exp * 100}%"></u></div><b>${P(s.hit)}</b></div>`).join('')}<p class="m" style="font-size:.88rem">直線是亂猜會中的比例。出手滿 5 次才列出來，次數少的先當參考。</p>` : ''}
  <h3>最近的題目</h3><div id="hist">${R.slice(-60).reverse().map(r => `<button class="h" data-id="${esc(r.id)}"><span>${esc(item(r.c)[1])}<small>${ds(r.d)} 起 ${r.h} 天，選${A[r.a]}</small></span><b class="${cl(r.r)}">${pc(r.r)}</b><span class="m">${r.r === 0 ? '平' : r.a === 'n' ? (r.r > 0 ? '錯過' : '躲過') : (r.a === 'u' ? r.r > 0 : r.r < 0) ? '對' : '錯'}</span></button>`).join('')}</div>`;
  cum(V);
}
function cum(V) { const s = $('#cum'); if (!s) return; const W = s.clientWidth, H = 150, n = V.length; if (!W) return; let k = 0; const a = V.map((r, i) => (k += (r.a === 'u' ? r.r > 0 : r.r < 0) ? 1 : 0) / (i + 1)).map((v, i) => [i, v]).slice(4), x = i => 34 + (i - 4) / Math.max(1, n - 5) * (W - 78), y = v => 8 + (1 - v) * (H - 28); s.innerHTML = [0, .5, 1].map(v => `<line x1="34" x2="${W - 40}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line2)" ${v === .5 ? 'stroke-dasharray="3 3"' : ''}/><text x="0" y="${y(v) + 4}">${v * 100}%</text>`).join('') + `<polyline fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" points="${a.map(([i, v]) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ')}"/><text x="${W - 36}" y="${y(a[a.length - 1][1]) + 4}" style="fill:var(--fg);font-weight:700">${(a[a.length - 1][1] * 100).toFixed(0)}%</text><text x="34" y="${H - 2}">第 5 次出手</text><text x="${W - 40}" y="${H - 2}" text-anchor="end">第 ${n} 次</text>`; }
new ResizeObserver(() => { if (!$('#record').hidden) cum(calls(rows().filter(r => (!F.m || r.m === F.m) && (!F.h || r.h === F.h)))); }).observe($('#record'));

// ---------- 介面 ----------
function page(p) { $('#practice').hidden = p !== 'p'; $('#record').hidden = p === 'p'; $('#nav-p').setAttribute('aria-pressed', p === 'p'); $('#nav-r').setAttribute('aria-pressed', p !== 'p'); if (p === 'p') CH.redraw(); else report(); scrollTo(0, 0); }
const on = (s, f) => $(s).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b, e); }), sv = () => LS.set('opt', O);
on('#nav-p', () => page('p')); on('#nav-r', () => page('r'));
on('#mode', b => { if (O.m === b.dataset.m && Q && !Q.a) return; O.m = b.dataset.m; press('#mode', 'm', O.m); sv(); newQ(); });
on('#per', b => { O.per = b.dataset.p; press('#per', 'p', O.per); sv(); if (Q) { clearInterval(tm); C.n = Math.round(VN[O.per] * Math.min(2, Math.max(1, $('#cw').clientWidth / 400))); render(); } });
on('#a-u', () => answer('u')); on('#a-d', () => answer('d')); on('#a-n', () => answer('n')); on('#a-next', newQ);
on('#a-ext', b => { clearInterval(tm); ext += 20; b.disabled = Q.i + Q.h + ext >= D.n - 1; render(); });
on('#fm', b => { F.m = b.dataset.f; report(); }); on('#fh', b => { F.h = +b.dataset.f; report(); });
on('#rep', b => { const r = rows().find(x => x.id === b.dataset.id); if (!r) return; reopen(r).then(() => { const x = document.createElement('button'); x.className = 'b'; x.textContent = '刪掉這筆紀錄'; x.onclick = () => { $('#del-t').textContent = `${item(r.c)[1]}，${ds(r.d)}，選${A[r.a]}。刪掉後不會算進成績，也無法復原。`; $('#del-y').onclick = () => { del(r.id); $('#d-del').close(); page('r'); }; $('#d-del').showModal(); }; $('#more').append(x); }); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }));
let iw = 'main';
function ilist() { press('#iw', 'w', iw); const gs = [...new Set(IND[iw].map(d => d.g))]; $('#il').innerHTML = gs.map(g => `<h3>${g}</h3>` + IND[iw].filter(d => d.g === g).map(d => { const o = I[iw].includes(d.id), q = defOf(iw)(d.id).q; return `<div class="it"><label><input type="checkbox" id="i-${d.id}" data-id="${d.id}" ${o ? 'checked' : ''}>${d.name}</label>${o && q.length ? `<div class="ps">${q.map((v, k) => `<input type="number" inputmode="decimal" id="p-${d.id}-${k}" data-id="${d.id}" data-k="${k}" value="${v}" step="any" aria-label="${d.name} 第 ${k + 1} 個參數">`).join('')}</div>` : ''}</div>`; }).join('')).join(''); }
const reInd = () => { LS.set('ind', I); applyInd(); if (Q && D) { CH.calc(); CH.redraw(); } };
$('#il').addEventListener('change', e => { const id = e.target.dataset.id, d = IND[iw].find(x => x.id === id); if (!d) return; if (e.target.type === 'checkbox') { I[iw] = e.target.checked ? I[iw].concat(id) : I[iw].filter(x => x !== id); reInd(); const y = $('#d-ind .db').scrollTop; ilist(); $('#d-ind .db').scrollTop = y; $('#i-' + id).focus({ preventScroll: true }); } else { const k = +e.target.dataset.k, q = defOf(iw)(id).q.slice(); let v = parseFloat(e.target.value); if (!(v > 0)) v = d.p[k]; const frac = d.p[k] < 1 || ['boll', 'kelt', 'env', 'reg', 'st', 'chan', 'bbp', 'bbw', 'zig'].includes(id) && !(k === 0 && id !== 'zig') && !(id === 'kelt' && k === 2); v = Math.min(500, frac ? v : Math.max(1, Math.round(v))); q[k] = v; e.target.value = v; I.q = Object.assign({}, I.q, { [id]: q }); reInd(); } });
on('#iw', b => { iw = b.dataset.w; ilist(); }); on('#b-ind', () => { ilist(); $('#d-ind').showModal(); });
on('#i-reset', () => { I = JSON.parse(JSON.stringify(DEF)); reInd(); ilist(); }); on('#i-off', () => { I[iw] = []; reInd(); ilist(); });
on('#b-set', () => { press('#s-h', 'h', O.h); $('#s-k').value = O.k; $('#s-i').value = O.ix; $('#s-b').checked = O.blind; $('#s-l').checked = O.log; $('#d-set').showModal(); });
on('#s-h', b => { O.h = +b.dataset.h; press('#s-h', 'h', O.h); sv(); }); $('#s-k').onchange = e => { O.k = e.target.value; sv(); }; $('#s-i').onchange = e => { O.ix = e.target.value; sv(); };
$('#s-b').onchange = e => { O.blind = e.target.checked; sv(); if (Q && !Q.a) show(); }; $('#s-l').onchange = e => { O.log = e.target.checked; sv(); if (Q) render(true); };
addEventListener('keydown', e => { if ($('dialog[open]') || $('#practice').hidden || /INPUT|SELECT/.test(e.target.tagName)) return; if (Q && Q.a) { if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SUMMARY') newQ(); } else if (e.key === 'ArrowUp') { e.preventDefault(); answer('u'); } else if (e.key === 'ArrowDown') { e.preventDefault(); answer('d'); } });

async function boot() {
  applyInd(); press('#mode', 'm', O.m); press('#per', 'p', O.per); note(); await REC.load(); note();
  try { const [l, j, t] = await Promise.all([get('p/list.json').then(r => r.json()), get('p/j1b.json').then(r => r.json()).catch(() => ({})), load('TSE01')]); LIST = l; J1 = j; TSE = t; } catch (e) { return err(() => { $('#msg').textContent = '正在抽題…'; boot(); }); }
  const q = LS.get('q', null); if (q && q.c && LIST.items.some(x => x[0] === q.c)) reopen(q); else newQ();
  offline();
}
boot();

// ---------- 安裝與離線 ----------
async function offline() {
  if (!('serviceWorker' in navigator)) return; const O2 = $('#off'), N = 34;
  try { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 4000); }); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    for (let k = 0; k < N; k++) { O2.textContent = `正在把題庫存進手機：${k}／${N}`; await (await get(`p/${k}.csv`)).arrayBuffer(); } await get('p/list.json'); await get('p/j1b.json'); O2.textContent = '題庫已存進手機，沒有網路也能練習。'; } catch (e) { O2.textContent = '題庫還沒全部存進手機，下次有網路時打開會繼續。'; }
}
{
  const box = $('#inst'), t = $('#inst-t'), ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), inapp = /Line\/|FBAN|FBAV|Instagram|Threads|Barcelona/i.test(ua), alone = navigator.standalone || matchMedia('(display-mode:standalone)').matches; let ev = null;
  const show = s => { if (alone || LS.get('inst', 0)) return; t.textContent = s; box.hidden = false; };
  if (inapp) show(ios ? '先用 Safari 打開這個網址，才能裝成 app。' : '先用 Chrome 打開這個網址，才能裝成 app。'); else if (ios) show('裝成 app：按分享，再選「加入主畫面」。請從桌面圖示打開再開始練，紀錄才會存在 app 裡。'); else if (/Android/.test(ua)) show('裝成 app：瀏覽器選單，再選「安裝應用程式」。');
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; if (inapp) return; show('可以裝成 app，從桌面直接打開。'); $('#inst-go').hidden = false; });
  $('#inst-go').onclick = async () => { if (!ev) return; ev.prompt(); await ev.userChoice; ev = null; box.hidden = true; };
  $('#inst-x').onclick = () => { box.hidden = true; LS.set('inst', 1); }; addEventListener('appinstalled', () => { box.hidden = true; });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
