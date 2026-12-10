// Sesiones de la IA del navegador: precalentar y reutilizar para que la espera se note menos.
//
// Crear una sesión (cargar el modelo en memoria) es lo más lento. Por eso:
//   - warm(): la crea en segundo plano en cuanto la herramienta está lista, mientras la persona escribe.
//     Solo si el modelo ya está descargado ("available"): nunca lanza una descarga sin permiso.
//   - run(): usa la sesión guardada. LanguageModel guarda conversación, así que cada ejecución trabaja
//     sobre una copia limpia (clone()). Summarizer, Writer, Rewriter, Translator y LanguageDetector no
//     guardan estado y se reutilizan tal cual.
//   - Las sesiones se cierran al salir de la página (o si cambian sus opciones, se crea otra).
const Sessions = (() => {
  const cache = new Map(); // clave → Promise<sesión base>
  const STATEFUL = new Set(["LanguageModel"]);

  const keyOf = (name, options) => `${name}|${JSON.stringify(options)}`;

  function base(name, options, extra = {}) {
    const key = keyOf(name, options);
    if (!cache.has(key)) {
      const api = BrowserAI.get(name);
      if (!api) return Promise.reject(Object.assign(new Error(`${name} no disponible`), { name: "NotSupportedError" }));
      const t0 = performance.now();
      const p = api.create({ ...options, ...extra }).then((s) => {
        console.info(`[IA] ${name}: sesión lista en ${Math.round(performance.now() - t0)} ms`);
        return s;
      });
      p.catch(() => cache.delete(key)); // si falla (o se cancela), el próximo intento vuelve a crearla
      cache.set(key, p);
    }
    return cache.get(key);
  }

  /** Prepara la sesión en segundo plano si el modelo ya está descargado. No lanza errores. */
  async function warm(name, options) {
    try {
      const api = BrowserAI.get(name);
      if (!api || cache.has(keyOf(name, options))) return;
      if ((await api.availability(options)) !== "available") return;
      await base(name, options);
    } catch {}
  }

  /**
   * Ejecuta fn(sesión) con la sesión preparada (o la crea ahora, mostrando la descarga con ctx.monitor).
   * Con LanguageModel, fn recibe una copia limpia que se cierra al terminar.
   */
  async function run(name, options, ctx, fn) {
    // Si la sesión no está precalentada, avisar de que la primera vez tarda (después va más rápido).
    if (!cache.has(keyOf(name, options))) ctx.state?.(t("Preparando la IA (la primera vez tarda un poco)…"));
    const session = await base(name, options, { monitor: ctx.monitor });
    if (!STATEFUL.has(name)) return fn(session);
    const copy = session.clone ? await session.clone({ signal: ctx.signal }) : session;
    try {
      return await fn(copy);
    } finally {
      if (copy !== session) copy.destroy?.();
      else cache.delete(keyOf(name, options)); // sin clone(): la sesión ya tiene historia, no se reutiliza
    }
  }

  /** Pide una respuesta en JSON con esquema obligatorio y la devuelve ya convertida. */
  async function promptJSON(session, text, schema, signal) {
    return JSON.parse(await session.prompt(text, { responseConstraint: schema, signal }));
  }

  function releaseAll() {
    for (const p of cache.values()) p.then((s) => s.destroy?.(), () => {});
    cache.clear();
  }
  addEventListener("pagehide", releaseAll);

  return { warm, run, promptJSON, releaseAll };
})();
