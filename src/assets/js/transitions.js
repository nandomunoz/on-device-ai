// View Transitions: animaciones suaves entre pantallas con la API estándar del navegador.
// - Entre páginas: lo activa el CSS (@view-transition) y aquí solo se enlaza el icono de la herramienta
//   (la tarjeta de la portada "viaja" hasta la cabecera de la herramienta).
// - Dentro de una página: Transition.run(cambio, opciones) anima el cambio de DOM.
// Si el navegador no la incluye o la persona pidió menos movimiento, el cambio se aplica sin animación.
const Transition = (() => {
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const supported = typeof document.startViewTransition === "function";

  /**
   * Aplica `update` (cambio de DOM) con animación.
   * @param {() => void} update
   * @param {{ dir?: "forward" | "back", names?: Element[] }} [opts]
   *   dir: sentido del deslizamiento (html[data-dir]). names: elementos que mantienen su identidad
   *   (view-transition-name único) para que se muevan en vez de desvanecerse.
   * @returns {Promise<void>} termina cuando acaba la animación.
   */
  async function run(update, { dir, names = [] } = {}) {
    if (!supported || reduced()) {
      update();
      return;
    }
    const root = document.documentElement;
    if (dir) root.dataset.dir = dir;
    names.forEach((el, n) => (el.style.viewTransitionName = `vt-${n}`));
    try {
      const t = document.startViewTransition(update);
      await t.finished;
    } catch {
      // Si se cancela (p. ej. otra transición empieza), el cambio ya se aplicó.
    } finally {
      delete root.dataset.dir;
      for (const el of names) el.style.viewTransitionName = "";
    }
  }

  // Icono compartido entre portada y herramienta: solo ese icono lleva nombre, y solo en esta navegación.
  const apiOf = (url) => new URL(url).searchParams.get("api");
  const pageOf = (url) => new URL(url).pathname.split("/").pop() || "index.html";
  const iconOf = (page, api) =>
    page === "example.html"
      ? document.querySelector(".hero-tool .tool-icon")
      : api && document.querySelector(`.tool-card[href$="api=${CSS.escape(api)}"] .tool-icon`);
  const name = (el) => el && (el.style.viewTransitionName = "tool-icon");

  // Sale de una página: si va de portada a herramienta (o al revés), nombra el icono de salida.
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition || !e.activation?.entry) return;
    const here = pageOf(location.href);
    const there = pageOf(e.activation.entry.url);
    if (here === "index.html" && there === "example.html") name(iconOf("index.html", apiOf(e.activation.entry.url)));
    else if (here === "example.html" && there === "index.html") name(iconOf("example.html"));
  });

  // Entra a una página: nombra el icono de llegada.
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    const from = globalThis.navigation?.activation?.from; // Navigation API: no todos los navegadores la tienen
    if (!from) return;
    const here = pageOf(location.href);
    const there = pageOf(from.url);
    if (here === "example.html" && there === "index.html") name(iconOf("example.html"));
    else if (here === "index.html" && there === "example.html") name(iconOf("index.html", apiOf(from.url)));
  });

  return { run, supported };
})();
