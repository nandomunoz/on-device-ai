// Preferencias del usuario, compartidas por todas las páginas (localStorage).
const CONFIG_KEY = "on-device-ai-config";
const OLD_CONFIG_KEY = "ai-local-config"; // nombre anterior del proyecto

const DEFAULT_CONFIG = {
  v: 2, // versión del formato guardado
  provider: "browser", // browser = IA integrada en el navegador | server = servidor local OpenAI-compatible
  baseUrl: "http://localhost:11434/v1", // Ollama por defecto (LM Studio: :1234/v1, llama.cpp: :8080/v1)
  model: "", // vacío = el primero que ofrezca el servidor
  // Idioma de las respuestas (Preguntar, Resumir, Escribir y Mejorar). Por defecto, el del navegador si se admite.
  outputLanguage: ["es", "en", "ja"].find((l) => (navigator.language || "").toLowerCase().startsWith(l)) ?? "es",
  customSampling: false, // si es true se usan temperature y topK
  temperature: 1,
  topK: 3,
  // Valores por defecto de cada herramienta (Configuración → Preferencias). En la herramienta se pueden
  // cambiar para una vez sin tocar estos valores.
  summaryType: "key-points", // Resumir: key-points | tldr | teaser | headline
  summaryLength: "medium", // Resumir: short | medium | long
  writerTone: "neutral", // Escribir: neutral | formal | casual
  writerLength: "medium", // Escribir: short | medium | long
  rewriterTone: "as-is", // Mejorar: more-formal | as-is | more-casual
  translateFrom: "en", // Traducir: idioma de origen
  translateTo: "es", // Traducir: idioma de destino
  theme: "auto", // apariencia: auto (como el sistema) | light | dark | high-contrast
  saveHistory: true, // guardar las respuestas en este dispositivo (Configuración → Opciones avanzadas)
  timeoutSec: 5, // espera máxima de availability() antes de marcar "Sin respuesta"
};

function loadConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || localStorage.getItem(OLD_CONFIG_KEY) || "{}");
    // Formato antiguo (sin v): el proveedor por defecto pasa a ser la IA del navegador.
    if (saved.v !== DEFAULT_CONFIG.v) Object.assign(saved, { v: DEFAULT_CONFIG.v, provider: "browser" });
    return { ...DEFAULT_CONFIG, ...saved };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

function saveConfig(config) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

function resetConfig() {
  localStorage.removeItem(CONFIG_KEY);
  return { ...DEFAULT_CONFIG };
}

/** true si la IA se ejecuta en un servidor local en lugar de en el navegador. */
const usesServer = () => loadConfig().provider === "server";
