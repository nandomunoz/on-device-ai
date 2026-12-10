// Plantillas de prompt para ejecutar cada tarea con un modelo de chat local.
const LANG_NAMES = { es: "español", en: "inglés", ar: "árabe", ja: "japonés", fr: "francés", de: "alemán" };
const langLabel = (code) => LANG_NAMES[code] ?? code;

const TASKS = {
  prompt: {
    build: (v, cfg) => [
      { role: "system", content: `Responde siempre en ${langLabel(cfg.outputLanguage)}.` },
      { role: "user", content: v.text },
    ],
  },
  summarizer: {
    temperature: 0.3,
    build: (v, cfg) => {
      const form = { "key-points": "una lista de puntos clave con viñetas", tldr: "un TL;DR de una o dos frases", teaser: "un teaser que despierte la curiosidad sin revelarlo todo", headline: "un titular de una sola línea" }[v.type];
      const length = { short: "muy breve", medium: "de longitud media", long: "detallado" }[v.length ?? cfg.summaryLength];
      return [
        { role: "system", content: `Resumes textos. Entrega ${form}, ${length}, en ${langLabel(cfg.outputLanguage)}. Responde solo con el resumen.` },
        { role: "user", content: v.text },
      ];
    },
  },
  writer: {
    build: (v, cfg) => {
      const tone = { neutral: "neutral", formal: "formal", casual: "casual" }[v.tone];
      const length = { short: "corto", medium: "de longitud media", long: "extenso" }[v.length ?? cfg.writerLength];
      return [
        { role: "system", content: `Eres un redactor. Escribe un texto ${length} con tono ${tone} en ${langLabel(cfg.outputLanguage)}. Responde solo con el texto.` },
        { role: "user", content: v.text },
      ];
    },
  },
  rewriter: {
    build: (v, cfg) => {
      const tone = { "more-formal": "más formal", "as-is": "con el mismo tono", "more-casual": "más casual" }[v.tone];
      return [
        { role: "system", content: `Reescribes textos ${tone}, conservando el significado, en ${langLabel(cfg.outputLanguage)}. Responde solo con el texto reescrito.` },
        { role: "user", content: v.text },
      ];
    },
  },
  translator: {
    temperature: 0.2,
    build: (v) => [
      { role: "system", content: `Traduces del ${langLabel(v.source)} al ${langLabel(v.target)}. Responde solo con la traducción, sin comentarios.` },
      { role: "user", content: v.text },
    ],
  },
  detector: {
    temperature: 0.1,
    build: (v) => [
      { role: "system", content: "Detectas el idioma de un texto. Responde con hasta 5 líneas con el formato `código ISO 639-1 (nombre del idioma): confianza %`, por ejemplo `it (italiano): 91.9%`, de mayor a menor confianza. Nada más." },
      { role: "user", content: v.text },
    ],
  },
};

// Ejecuta una tarea contra el servidor local. ctx: { state, append } (ver example.js).
async function runLocalTask(id, values, ctx, signal) {
  const cfg = loadConfig();
  const task = TASKS[id];
  ctx.state(t("Conectando con el servidor local…"));
  const h = await LocalAI.health(cfg.baseUrl, cfg.model, cfg.timeoutSec * 1000);
  if (h.state !== "available") throw Object.assign(new Error(h.message ?? t("El servidor local no está disponible.")), { state: h.state });
  ctx.state(t("Generando con {model}…", { model: h.model }));
  await LocalAI.chat({
    baseUrl: cfg.baseUrl,
    model: h.model,
    messages: task.build(values, cfg),
    temperature: task.temperature ?? (cfg.customSampling ? cfg.temperature : undefined),
    topK: cfg.customSampling ? cfg.topK : undefined,
    signal,
    onToken: ctx.append,
  });
}
