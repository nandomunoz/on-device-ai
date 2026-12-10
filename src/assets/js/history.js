// Historial de respuestas. Se guarda solo en este dispositivo, en IndexedDB (estándar del navegador):
// es asíncrono, admite mucho más que localStorage (~5 MB) y no bloquea la página mientras se escribe.
// Todo falla en silencio: si el navegador no deja guardar (p. ej. ventana privada), la app sigue igual.
const AnswerHistory = (() => {
  const DB_NAME = "on-device-ai";
  const STORE = "history";
  const MAX_PER_TOOL = 50; // al pasar de aquí se borran las más antiguas
  const MAX_CHARS = 50000; // tope por texto guardado

  let dbPromise;
  const open = () =>
    (dbPromise ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const store = req.result.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
        store.createIndex("tool", "tool");
      };
      req.onsuccess = () => {
        req.result.onversionchange = () => req.result.close(); // deja actualizar la base desde otra pestaña
        resolve(req.result);
      };
      req.onerror = () => reject(req.error);
    }).catch((err) => {
      dbPromise = null; // el próximo intento vuelve a abrir
      throw err;
    }));

  // Ejecuta fn(store) en una transacción y devuelve su resultado cuando termina.
  async function run(mode, fn) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const out = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(out?.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }

  const clip = (s) => (typeof s === "string" && s.length > MAX_CHARS ? s.slice(0, MAX_CHARS) : s);

  /** ¿Está activado guardar el historial? (Configuración → Opciones avanzadas) */
  const enabled = () => loadConfig().saveHistory !== false;

  /** Guarda una respuesta: { tool, values, output, rows? }. Devuelve true si se guardó. */
  async function add({ tool, values, output, rows }) {
    if (!enabled() || !output) return false;
    try {
      const clean = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, clip(String(v))]));
      await run("readwrite", (s) => s.add({ tool, values: clean, output: clip(output), rows: rows ?? null, createdAt: Date.now() }));
      await prune(tool);
      return true;
    } catch {
      return false;
    }
  }

  // Conserva solo las últimas MAX_PER_TOOL de una herramienta.
  async function prune(tool) {
    const ids = (await run("readonly", (s) => s.index("tool").getAllKeys(tool))) ?? [];
    if (ids.length <= MAX_PER_TOOL) return;
    const old = [...ids].sort((a, b) => a - b).slice(0, ids.length - MAX_PER_TOOL);
    await run("readwrite", (s) => old.forEach((id) => s.delete(id)));
  }

  /** Respuestas de una herramienta, de la más nueva a la más antigua. */
  async function list(tool) {
    try {
      const all = await run("readonly", (s) => s.index("tool").getAll(tool));
      return (all ?? []).sort((a, b) => b.id - a.id);
    } catch {
      return [];
    }
  }

  async function remove(id) {
    try {
      await run("readwrite", (s) => s.delete(id));
    } catch {}
  }

  /** Cuántas respuestas hay guardadas en total. */
  async function count() {
    try {
      return (await run("readonly", (s) => s.count())) ?? 0;
    } catch {
      return 0;
    }
  }

  async function clear() {
    try {
      await run("readwrite", (s) => s.clear());
    } catch {}
  }

  /** "ahora mismo", "hace 5 min", "ayer"… */
  function ago(ts) {
    const secs = Math.round((Date.now() - ts) / 1000);
    if (secs < 45) return t("Ahora mismo");
    const rtf = new Intl.RelativeTimeFormat(I18N.locale, { numeric: "auto" });
    if (secs < 3600) return rtf.format(-Math.round(secs / 60), "minute");
    if (secs < 86400) return rtf.format(-Math.round(secs / 3600), "hour");
    if (secs < 7 * 86400) return rtf.format(-Math.round(secs / 86400), "day");
    return new Date(ts).toLocaleDateString(I18N.locale, { day: "numeric", month: "short", year: "numeric" });
  }

  return { enabled, add, list, remove, count, clear, ago };
})();
