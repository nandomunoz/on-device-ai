// Formatea el Markdown que devuelve la IA. Usa markdown-it (assets/vendor, copiado en el proyecto:
// no se carga de internet). Con html:false el HTML crudo del texto se escapa y los enlaces
// peligrosos (javascript:) se bloquean, así que la respuesta de la IA no puede inyectar código.
// La librería (~100 KB) se carga bajo demanda con Markdown.load(), fuera de la carga inicial de la página.
const Markdown = (() => {
  let md = null;
  let loading = null;

  function setup() {
    md = window.markdownit({ html: false, linkify: true, breaks: true, typographer: false });
    // Los enlaces se abren en pestaña nueva y sin dar acceso a esta página.
    const defaultLink = md.renderer.rules.link_open || ((tokens, i, options, env, self) => self.renderToken(tokens, i, options));
    md.renderer.rules.link_open = (tokens, i, options, env, self) => {
      tokens[i].attrSet("target", "_blank");
      tokens[i].attrSet("rel", "noopener noreferrer");
      return defaultLink(tokens, i, options, env, self);
    };
  }

  /** Carga markdown-it una sola vez. */
  function load() {
    if (window.markdownit && !md) setup();
    if (md) return Promise.resolve();
    return (loading ??= new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "assets/vendor/markdown-it.min.js";
      s.onload = () => {
        setup();
        resolve();
      };
      s.onerror = () => resolve(); // sin la librería se sigue viendo el texto, sin formato
      document.head.append(s);
    }));
  }

  const escape = (t) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /** Convierte Markdown en HTML seguro. Si la librería aún no está, devuelve el texto escapado. */
  const render = (text) => (md ? md.render(text) : `<p>${escape(text).replace(/\n/g, "<br>")}</p>`);
  return { render, load };
})();
