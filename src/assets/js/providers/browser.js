// Adaptador de la IA integrada en el navegador. Detecta qué API ofrece el navegador
// actual y la expone con una interfaz común: availability(...) y create(options).
//
// Adaptadores:
//   standard: globales LanguageModel, Summarizer, Writer, Rewriter, Translator,
//             LanguageDetector (propuestas del W3C; Chrome y Edge de escritorio).
//   legacy:   espacio de nombres window.ai.* de versiones anteriores de Chrome.
// Para soportar otro navegador basta con añadir un adaptador a ADAPTERS.
const BrowserAI = (() => {
  const LEGACY_NAMES = {
    LanguageModel: "languageModel",
    Summarizer: "summarizer",
    Writer: "writer",
    Rewriter: "rewriter",
    Translator: "translator",
    LanguageDetector: "languageDetector",
  };
  const LEGACY_STATES = { readily: "available", "after-download": "downloadable", no: "unavailable" };

  const ADAPTERS = [
    {
      id: "standard",
      get: (name) => globalThis[name] ?? null,
    },
    {
      id: "legacy",
      get(name) {
        const ns = globalThis.ai?.[LEGACY_NAMES[name]];
        if (!ns) return null;
        return {
          async availability(options) {
            if (ns.availability) return ns.availability(options);
            const caps = await ns.capabilities?.();
            if (name === "Translator" && options && caps?.languagePairAvailable) {
              return LEGACY_STATES[caps.languagePairAvailable(options.sourceLanguage, options.targetLanguage)] ?? "unavailable";
            }
            return LEGACY_STATES[caps?.available] ?? "unavailable";
          },
          create: (options) => ns.create(options),
          params: ns.params?.bind(ns),
        };
      },
    },
  ];

  /** Devuelve la API normalizada (o null si el navegador no la ofrece). */
  function get(name) {
    for (const a of ADAPTERS) {
      const api = a.get(name);
      if (api) return api;
    }
    return null;
  }

  /** Qué navegador es, qué adaptador se usa y qué modelo suele traer. */
  function detect() {
    const ua = navigator.userAgent;
    const brands = (navigator.userAgentData?.brands ?? []).map((b) => b.brand).join(" ");
    const browser = /Electron\//.test(ua)
      ? t("Navegador embebido (Electron)")
      : /Edg\//.test(ua) || /Edge/.test(brands)
        ? "Microsoft Edge"
        : /OPR\//.test(ua)
          ? "Opera"
          : /Firefox\//.test(ua)
            ? "Firefox"
            : /Chrome\//.test(ua)
              ? "Google Chrome"
              : /Safari\//.test(ua)
                ? "Safari"
                : t("Navegador desconocido");
    const model = { "Google Chrome": "Gemini Nano", "Microsoft Edge": "Aion Instruct" }[browser] ?? t("modelo del navegador");
    const names = Object.keys(LEGACY_NAMES);
    const adapter = ADAPTERS.find((a) => names.some((n) => a.get(n)))?.id ?? null;
    const available = names.filter((n) => get(n));
    return { browser, model, adapter, available, mobile: navigator.userAgentData?.mobile ?? /Mobile|Android|iPhone|iPad/.test(ua) };
  }

  return { get, detect };
})();
