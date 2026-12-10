// Modo claro / oscuro. Se carga en <head> y es lo primero que corre, para que la página no parpadee.
// Preferencia guardada en la configuración: theme = "auto" (sigue al sistema) | "light" | "dark" | "high-contrast".
// "auto" no pone nada en <html>: el CSS decide con prefers-color-scheme. Si el equipo pide más contraste,
// "auto" pone data-theme="high-contrast". Claro, oscuro y contraste alto fijan data-theme.
const Theme = (() => {
  const KEY = "on-device-ai-config"; // mismo almacén que config.js (aquí no está cargado todavía)
  const root = document.documentElement;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const contrast = matchMedia("(prefers-contrast: more)");
  const FIXED = new Set(["light", "dark", "high-contrast"]);
  const BAR = { light: "#0f2f6b", dark: "#0a1a3d", "high-contrast": "#000d4e" };

  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}").theme || "auto";
    } catch {
      return "auto";
    }
  };

  /** Pone el tema en la página (no lo guarda). */
  function apply(mode) {
    if (!FIXED.has(mode) && contrast.matches) mode = "high-contrast";
    if (FIXED.has(mode)) root.dataset.theme = mode;
    else delete root.dataset.theme;
    // Barra del sistema (theme-color): con elección manual, las dos metas toman el color del tema elegido.
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
      m.dataset.media ??= m.media;
      m.media = FIXED.has(mode) ? "all" : m.dataset.media;
      m.content = BAR[mode] ?? (m.dataset.media.includes("dark") ? BAR.dark : BAR.light);
    }
    dispatchEvent(new Event("themechange"));
  }

  /** ¿Se está viendo oscuro ahora mismo? (por elección o porque el sistema lo pide) */
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : dark.matches);

  /** Aplica y guarda la elección. */
  function set(mode) {
    try {
      const cfg = JSON.parse(localStorage.getItem(KEY) || "{}");
      localStorage.setItem(KEY, JSON.stringify({ ...cfg, theme: mode }));
    } catch {}
    apply(mode);
  }

  apply(read());
  dark.addEventListener("change", () => dispatchEvent(new Event("themechange")));
  contrast.addEventListener("change", () => apply(read())); // el equipo pide (o deja de pedir) más contraste

  // Botón sol/luna de la cabecera: cambia al contrario de lo que se ve.
  addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    const label = () => {
      const text = isDark() ? "Activar el modo claro" : "Activar el modo oscuro";
      btn.setAttribute("aria-label", text);
      btn.title = text;
    };
    btn.addEventListener("click", () => set(isDark() ? "light" : "dark"));
    addEventListener("themechange", label);
    label();
  });

  // Botón de contraste alto de la cabecera: lo activa o lo quita, y se guarda como la Apariencia de Configuración.
  addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("contrast-toggle");
    if (!btn) return;
    const on = () => root.dataset.theme === "high-contrast";
    const label = () => {
      const text = on() ? "Quitar el contraste alto" : "Activar el contraste alto";
      btn.setAttribute("aria-pressed", String(on()));
      btn.setAttribute("aria-label", text);
      btn.title = text;
    };
    btn.addEventListener("click", () => {
      if (!on()) return set("high-contrast");
      // Al quitarlo: "auto" salvo que el equipo pida más contraste (entonces auto volvería a ponerlo).
      set(contrast.matches ? (dark.matches ? "dark" : "light") : "auto");
    });
    addEventListener("themechange", label);
    label();
  });

  return { apply, set, isDark, read };
})();
