// Guarda todo en el celular (IndexedDB). Misma forma que usa la app: doc(ruta) y collection(nombre).
window.almacen = async () => {
  const COLS = ['tandas', 'pagos', 'hojas', 'ajustes'];
  const idb = await new Promise((ok, mal) => {
    const r = indexedDB.open('tandas-costura', 1);
    r.onupgradeneeded = () => COLS.forEach(c => r.result.createObjectStore(c));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
  navigator.storage?.persist?.().catch(() => {});
  const oyentes = {}, turnos = {};
  const canal = 'BroadcastChannel' in window ? new BroadcastChannel('tandas-costura') : null;

  async function emitir(c) {
    if (!oyentes[c]) return;
    const tx = idb.transaction(c), s = tx.objectStore(c), k = s.getAllKeys(), v = s.getAll();
    await new Promise((ok, mal) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => mal(tx.error); });
    const docs = k.result.map((id, i) => ({ id, data: () => v.result[i] }));
    oyentes[c].bien({ metadata: { fromCache: false }, docs });
  }
  // Varias escrituras seguidas se avisan una sola vez.
  function avisar(c) {
    clearTimeout(turnos[c]);
    turnos[c] = setTimeout(() => emitir(c).catch(e => oyentes[c]?.mal?.(e)), 15);
  }
  canal?.addEventListener('message', e => avisar(e.data));

  function escribir(ruta, hacer) {
    const [c, id] = ruta.split('/');
    return new Promise((ok, mal) => {
      const tx = idb.transaction(c, 'readwrite', { durability: 'strict' });
      hacer(tx.objectStore(c), id, tx);
      tx.oncomplete = () => { avisar(c); canal?.postMessage(c); ok(); };
      tx.onerror = tx.onabort = () => mal(tx.error || new Error('No existe'));
    });
  }
  return {
    doc: ruta => ({
      set: d => escribir(ruta, (s, id) => s.put(d, id)),
      delete: () => escribir(ruta, (s, id) => s.delete(id)),
      update: d => escribir(ruta, (s, id, tx) => {
        const g = s.get(id);
        g.onsuccess = () => g.result ? s.put({ ...g.result, ...d }, id) : tx.abort();
      })
    }),
    collection: c => ({ onSnapshot(bien, mal) { oyentes[c] = { bien, mal }; emitir(c).catch(e => mal?.(e)); } })
  };
};
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
