/* 作答紀錄：只存在這支手機的 IndexedDB，不上傳。一題一筆。 */
const REC = (() => {
  const M = new Map(); let db = null, ok = null;
  const run = (m, f) => new Promise((y, n) => { const t = db.transaction('rec', m); f(t.objectStore('rec')); t.oncomplete = y; t.onerror = t.onabort = () => n(t.error); });
  const connect = () => new Promise((y, n) => { const r = indexedDB.open('feel-rec', 1); r.onupgradeneeded = () => r.result.createObjectStore('rec', { keyPath: 'id' }); r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; y(); }; r.onerror = () => n(r.error); });
  const safe = async f => { try { if (!db) await connect(); await f(); ok = true; } catch (e) { ok = false; } return ok; };
  const good = r => r && typeof r.id === 'string' && r.id.length < 40 && 'si'.includes(r.m) && 'udn'.includes(r.a) && /^[0-9A-Z]{3,8}$/.test(r.c) && [r.t, r.d, r.h, r.r].every(Number.isFinite) && r.x && typeof r.x === 'object';
  return {
    get ok() { return ok; }, rows: () => [...M.values()].sort((a, b) => a.t - b.t),
    load: () => safe(() => new Promise((y, n) => { const q = db.transaction('rec').objectStore('rec').getAll(); q.onsuccess = () => { q.result.filter(good).forEach(r => M.set(r.id, r)); y(); }; q.onerror = () => n(q.error); })),
    add(r) { M.set(r.id, r); return safe(() => run('readwrite', s => s.put(r))); },
    del(id) { M.delete(id); return safe(() => run('readwrite', s => s.delete(id))); },
    async merge(a) { const g = a.filter(good).filter(r => !M.has(r.id)); g.forEach(r => M.set(r.id, r)); await safe(() => run('readwrite', s => g.forEach(r => s.put(r)))); return g.length; }
  };
})();
