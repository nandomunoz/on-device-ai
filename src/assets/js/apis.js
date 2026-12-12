// Herramientas de IA compartidas por todas las páginas.
//   label, desc, action: textos de la interfaz (título, frase corta y botón con la acción concreta), ya traducidos con t()
//   cats: filtros de la portada · color e icon: icono de la tarjeta (trazo SVG en un lienzo 24x24)
//   name, doc, global, args: API de IA del navegador (ver providers/browser.js)
const APIS = [
  {
    id: "prompt", label: t("Preguntar a la IA"), action: t("Preguntar"),
    desc: t("Haz cualquier pregunta y recibe la respuesta al momento."),
    cats: ["write"], color: "#2563eb", icon: "M4 5h16v11H9l-5 4z M8 10h8",
    name: "Prompt API (LanguageModel)", doc: "https://developer.chrome.com/docs/ai/prompt-api", global: "LanguageModel", args: [],
  },
  {
    id: "summarizer", label: t("Resumir texto"), action: t("Resumir"),
    desc: t("Convierte un texto largo en sus ideas principales."),
    cats: ["understand"], color: "#0284c7", icon: "M5 6h14 M5 11h10 M5 16h6",
    name: "Summarizer", doc: "https://developer.chrome.com/docs/ai/summarizer-api", global: "Summarizer", args: [],
  },
  {
    id: "writer", label: t("Escribir texto"), action: t("Escribir"),
    desc: t("Di qué necesitas y la IA lo redacta por ti."),
    cats: ["write"], color: "#4f46e5", icon: "M4 20l4-1 11-11-3-3L5 16z M14 7l3 3",
    name: "Writer", doc: "https://developer.chrome.com/docs/ai/writer-api", global: "Writer", args: [],
  },
  {
    id: "rewriter", label: t("Mejorar texto"), action: t("Mejorar"),
    desc: t("Cambia el tono de un texto: más formal o más cercano."),
    cats: ["write"], color: "#7c3aed", icon: "M5 10a7 7 0 0 1 12-4l2 2 M19 14a7 7 0 0 1-12 4l-2-2 M19 4v4h-4 M5 20v-4h4",
    name: "Rewriter", doc: "https://developer.chrome.com/docs/ai/rewriter-api", global: "Rewriter", args: [],
  },
  {
    id: "translator", label: t("Traducir texto"), action: t("Traducir"),
    desc: t("Pasa un texto a otro idioma sin que salga de tu equipo."),
    cats: ["language"], color: "#0f766e", icon: "M12 3a9 9 0 1 0 0.01 0z M3 12h18 M12 3c3.5 3.5 3.5 14.5 0 18 M12 3c-3.5 3.5-3.5 14.5 0 18",
    name: "Translator", doc: "https://developer.chrome.com/docs/ai/translator-api", global: "Translator", args: [{ sourceLanguage: "en", targetLanguage: "es" }],
  },
  {
    id: "anonymizer", label: t("Tapar datos personales"), action: t("Tapar datos"),
    desc: t("Oculta nombres, teléfonos y otros datos antes de pegar un texto en otra IA."),
    cats: ["understand"], color: "#1e40af", icon: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z M9 12l2 2 4-4",
    name: "Prompt API (LanguageModel)", doc: "https://developer.chrome.com/docs/ai/prompt-api", global: "LanguageModel", args: [],
    optionalAI: true, // sin IA también funciona (modo básico: solo reglas fijas)
    noHistory: true, // guardar el texto original iría contra su propósito
  },
  {
    id: "describer", label: t("Describir una foto"), action: t("Describir"),
    desc: t("Escribe el texto alternativo y una descripción de una imagen."),
    cats: ["understand"], color: "#0369a1", icon: "M4 6h16v12H4z M4 15l4-4 4 4 3-3 5 5 M15.5 9.5h.01",
    name: "Prompt API con imágenes", doc: "https://developer.chrome.com/docs/ai/prompt-api", global: "LanguageModel",
    // Se pregunta al navegador si admite imágenes: si no, la herramienta sale desactivada con "Cómo activarla".
    args: [{ expectedInputs: [{ type: "text" }, { type: "image" }], expectedOutputs: [{ type: "text" }] }],
  },
  {
    id: "transcriber", label: t("Transcribir audio"), action: t("Transcribir"),
    desc: t("Graba tu voz o sube un audio y te lo pasa a texto."),
    cats: ["understand", "language"], color: "#be185d", icon: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M19 11a7 7 0 0 1-14 0 M12 18v3",
    name: "Prompt API con audio", doc: "https://developer.chrome.com/docs/ai/prompt-api", global: "LanguageModel",
    // Se pregunta al navegador si admite audio: si no, la herramienta sale desactivada con "Cómo activarla".
    args: [{ expectedInputs: [{ type: "text", languages: ["es", "en"] }, { type: "audio" }], expectedOutputs: [{ type: "text", languages: ["es", "en"] }] }],
    browserOnly: true, // los programas del equipo (Ollama…) no entienden audio: siempre la IA del navegador
  },
  {
    id: "detector", label: t("Detectar idioma"), action: t("Detectar idioma"),
    desc: t("Descubre en qué idioma está escrito un texto."),
    cats: ["language", "understand"], color: "#0891b2", icon: "M10.5 4a6.5 6.5 0 1 0 0.01 0z M15.5 15.5L20 20",
    name: "LanguageDetector", doc: "https://developer.chrome.com/docs/ai/language-detection", global: "LanguageDetector", args: [],
  },
];

const CATEGORIES = [
  ["all", t("Todas")],
  ["write", tc("filtro", "Escribir")],
  ["understand", t("Entender")],
  ["language", t("Idiomas")],
];

// Icono de una herramienta: cuadrado de color con el trazo en blanco (contenido estático propio).
function toolIcon(api, size = 48) {
  const span = document.createElement("span");
  span.className = "tool-icon";
  span.style.setProperty("--tool-color", api.color);
  span.style.setProperty("--tool-size", `${size}px`);
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${api.icon}"/></svg>`;
  return span;
}

// Consulta availability() con timeout. Devuelve { state, message? }.
// state: available | downloadable | downloading | unavailable | missing | timeout | error
async function checkAvailability({ global, args }, timeoutMs) {
  const api = BrowserAI.get(global);
  if (!api) return { state: "missing" };
  try {
    const state = await Promise.race([
      api.availability(...args),
      new Promise((resolve) => setTimeout(() => resolve("timeout"), timeoutMs)),
    ]);
    return { state };
  } catch (e) {
    console.error(global, e);
    return { state: "error", message: `${e.name}: ${e.message}` };
  }
}

const displayName = (api) => api.label;

// Estado de las tareas según el proveedor activo. Con servidor local, todas las tareas
// comparten el estado del servidor (se consulta una sola vez por carga de página).
const healthCache = new Map();
const clearHealthCache = () => healthCache.clear();

// Herramientas con optionalAI siguen funcionando sin IA: entonces su estado es "basic" (modo básico).
// { raw: true } devuelve el estado real del modelo (Configuración lo necesita para las descargas).
const AI_USABLE = new Set(["available", "downloadable", "downloading"]);
async function checkTask(api, timeoutMs, { raw = false } = {}) {
  const cfg = loadConfig();
  let result;
  if (cfg.provider !== "server" || api.browserOnly) result = await checkAvailability(api, timeoutMs);
  else {
    const key = `${cfg.baseUrl}|${cfg.model}|${timeoutMs}`;
    if (!healthCache.has(key)) healthCache.set(key, LocalAI.health(cfg.baseUrl, cfg.model, timeoutMs));
    const { state, message } = await healthCache.get(key);
    result = { state, message };
  }
  if (!raw && api.optionalAI && !AI_USABLE.has(result.state)) return { state: "basic", message: result.message, reason: result.state };
  return result;
}

// Idiomas que puede ofrecer el traductor del navegador (cada uno es un paquete que se descarga aparte).
const TRANSLATION_LANGS = ["es", "en", "fr", "de", "it", "pt", "nl", "ca", "pl", "ro", "sv", "da", "no", "fi", "cs", "sk", "sl", "hr", "hu", "bg", "el", "lt", "uk", "ru", "tr", "ar", "he", "hi", "bn", "mr", "ta", "te", "kn", "th", "vi", "id", "ja", "ko", "zh", "zh-Hant"];

/** Nombre del idioma en el idioma de la interfaz y en su propio idioma, p. ej. ["Alemán", "Deutsch"]. */
function languageNames(code) {
  const cap = (s) => (s ? s.charAt(0).toLocaleUpperCase(I18N.locale) + s.slice(1) : code);
  let local = code;
  let native = code;
  try { local = new Intl.DisplayNames([I18N.locale], { type: "language" }).of(code); } catch {}
  try { native = new Intl.DisplayNames([code], { type: "language" }).of(code); } catch {}
  return [cap(local), cap(native)];
}
