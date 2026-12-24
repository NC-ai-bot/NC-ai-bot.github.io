/* 離線：所有檔案存在 IndexedDB（不用 Cache Storage，因為同網域的晨報 app 更新時會清掉不認得的快取）。
   改程式：V 加一。換題庫：P 加一。 */
const V = 'v1', P = 'p1', SHELL = ['index.html', 'ind.js', 'ta.js', 'chart.js', 'store.js', 'app.js', 'manifest.webmanifest', 'f/500.woff2', 'f/600.woff2', 'f/700.woff2', 'icons/icon-192.png'];
const BASE = new URL('./', self.location).pathname;
let dbp = null; const open = () => dbp || (dbp = new Promise((ok, no) => { const r = indexedDB.open('feel-files', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => { r.result.onclose = () => dbp = null; ok(r.result); }; r.onerror = () => { dbp = null; no(r.error); }; }));
const tx = async (m, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('f', m), q = f(t.objectStore('f')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); };
const key = p => (p.startsWith('p/') ? P : V) + '|' + p;
const save = async (p, r) => { const b = await r.arrayBuffer(); await tx('readwrite', s => s.put({ b, t: r.headers.get('content-type') || '' }, key(p))); };
const res = x => new Response(x.b, { headers: { 'content-type': x.t } });
self.addEventListener('install', e => e.waitUntil((async () => { for (const p of SHELL) { const r = await fetch(BASE + p, { cache: 'reload' }); if (!r.ok) throw new Error(p + ' ' + r.status); await save(p, r); } await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { try { const ks = await tx('readonly', s => s.getAllKeys()); await tx('readwrite', s => { ks.filter(k => !k.startsWith(V + '|') && !k.startsWith(P + '|')).forEach(k => s.delete(k)); }); } catch (_) {} await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  const p = u.pathname.slice(BASE.length) || 'index.html';
  e.respondWith((async () => { let x = null; try { x = await tx('readonly', s => s.get(key(p))); } catch (_) {} if (x) return res(x); const r = await fetch(e.request); if (r.ok) { const c = r.clone(); e.waitUntil(save(p, c).catch(() => {})); } return r; })());
});
