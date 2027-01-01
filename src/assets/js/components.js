// Piezas que se repiten en todas las páginas, como web components (light DOM, sin Shadow DOM, para que
// valga el CSS de style.css). Se cargan en <head> después de theme.js e i18n.js: así se definen antes de que
// el navegador lea el <body>, y cada pieza se pinta al aparecer, sin parpadeo.
//
//   <site-header>   cabecera: logo, menú, Configuración, idioma y apariencia
//   <site-tabbar>   barra inferior del móvil
//   <site-footer>   pie de página
//   <lang-switch>   selector de idioma (patrón luz-lang-switch de LUZ: un botón que abre una lista de enlaces)
//   <install-app>   botón "Instalar" de la PWA (solo cuando el navegador dice que se puede instalar)
//   <theme-mode>    un solo botón para la apariencia (patrón luz-theme-mode de LUZ): clara (sol) → oscura (luna)
//                   → contraste alto. Guarda la elección como Configuración → Apariencia.
//
// Las piezas no tienen caja propia (display: contents en style.css): por dentro son el mismo HTML de antes.
(() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const svg = (d, cls = "") => `<svg${cls ? ` class="${cls}"` : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const path = (d) => `<path d="${d}"/>`;
  const LOGO = '<a class="logo" href="./" dir="ltr">On-Device <span class="logo-mark">AI</span></a>';
  const define = (name, cls) => customElements.get(name) || customElements.define(name, cls);

  // ---------- Selector de idioma ----------
  // Cambiar de idioma es ir a la misma página con ?lang=xx: son enlaces, como pide LUZ. Cada idioma se nombra
  // en su propio idioma, con lang y hreflang. La lista es un popover nativo (cierra con Escape o al tocar fuera).
  let langMenus = 0;
  define(
    "lang-switch",
    class extends HTMLElement {
      connectedCallback() {
        if (this.firstChild) return;
        const id = `lang-menu-${++langMenus}`;
        const items = Object.entries(I18N.LANGS)
          .map(
            ([code, { name }]) =>
              `<li><a class="lang-switch__link" href="${esc(I18N.hrefFor(code))}" hreflang="${code}" lang="${code}"${code === I18N.lang ? ' aria-current="true"' : ""}>${esc(name)}</a></li>`,
          )
          .join("");
        const globe = '<svg class="lang-switch__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5Z"/></svg>';
        this.innerHTML =
          `<button class="lang-switch__button" type="button" popovertarget="${id}">${globe}<span class="sr-only">${esc(t("Idioma"))}: ${esc(I18N.LANGS[I18N.lang].name)}</span><span class="lang-switch__name" aria-hidden="true">${I18N.lang.toUpperCase()}</span></button>` +
          `<nav class="lang-switch__menu" id="${id}" popover aria-labelledby="${id}-title"><p class="lang-switch__title" id="${id}-title">${esc(t("Idioma"))}</p><ul class="lang-switch__list">${items}</ul></nav>`;
      }
    },
  );

  // ---------- Instalar la app (PWA) ----------
  // Chrome y Edge avisan con "beforeinstallprompt" cuando la web se puede instalar: guardamos el aviso y
  // mostramos nuestro botón. Sin ese aviso (ya instalada, Safari, Firefox) el botón no aparece: no hay
  // callejón sin salida. Se escucha aquí, en <head>, para no perder el aviso si llega pronto.
  let installEvent = null;
  const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // sin la barra propia del navegador: usamos nuestro botón
    installEvent = e;
    dispatchEvent(new Event("installchange"));
  });
  addEventListener("appinstalled", () => {
    installEvent = null;
    dispatchEvent(new Event("installchange"));
  });
  define(
    "install-app",
    class extends HTMLElement {
      connectedCallback() {
        if (this.btn) return this.render();
        this.btn = document.createElement("button");
        this.btn.type = "button";
        this.btn.className = "install-app__button";
        this.btn.innerHTML = svg(path("M12 3v12 M7 10l5 5 5-5 M5 21h14")) + `<span class="install-app__label">${esc(t("Instalar"))}</span>`;
        this.btn.setAttribute("aria-label", t("Instalar la app"));
        this.btn.title = t("Instalar la app");
        this.btn.addEventListener("click", async () => {
          if (!installEvent) return;
          const e = installEvent;
          installEvent = null; // el aviso solo se puede usar una vez
          this.render();
          await e.prompt();
          await e.userChoice.catch(() => null);
        });
        addEventListener("installchange", () => this.render());
        this.append(this.btn);
        this.render();
      }

      render() {
        this.hidden = !installEvent || installed();
      }
    },
  );

  // ---------- Apariencia: un solo botón ----------
  // Tres modos con su icono: clara (sol), oscura (luna) y contraste alto (círculo mitad relleno). Cada pulsación
  // pasa al siguiente. "Automática" (seguir al equipo) se elige en Configuración → Apariencia; mientras está
  // puesta, el botón enseña el icono del modo que se ve en ese momento.
  const MODES = ["light", "dark", "high-contrast"];
  const MODE_LABEL = { light: "Clara", dark: "Oscura", "high-contrast": "Contraste alto" };
  const MODE_ICON = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    dark: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    "high-contrast": '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/>',
  };
  /** El modo que se ve ahora: el elegido o, en automática, el que pide el equipo. */
  const shown = () => document.documentElement.dataset.theme || (Theme.isDark() ? "dark" : "light");
  define(
    "theme-mode",
    class extends HTMLElement {
      connectedCallback() {
        if (this.btn) return this.render();
        this.btn = document.createElement("button");
        this.btn.type = "button";
        this.btn.className = "theme-toggle theme-mode__button";
        this.status = document.createElement("span");
        this.status.className = "sr-only";
        this.status.setAttribute("role", "status");
        this.btn.addEventListener("click", () => {
          const now = MODES.includes(shown()) ? shown() : "light";
          this.said = true;
          Theme.set(MODES[(MODES.indexOf(now) + 1) % MODES.length]);
        });
        addEventListener("themechange", () => this.render());
        this.append(this.btn, this.status);
        this.render();
      }

      render() {
        const mode = MODES.includes(shown()) ? shown() : "light";
        const auto = !MODES.includes(Theme.read());
        const name = `${t("Apariencia")}: ${t(MODE_LABEL[mode])}${auto ? ` (${t("Automática").toLowerCase()})` : ""}`;
        this.btn.innerHTML = svg(MODE_ICON[mode]);
        this.btn.setAttribute("aria-label", name);
        this.btn.title = name;
        if (this.said) {
          // Se anuncia una vez tras pulsar; si se queda escrito, el lector lo volvería a leer.
          this.said = false;
          this.status.textContent = name;
          clearTimeout(this.timer);
          this.timer = setTimeout(() => (this.status.textContent = ""), 3000);
        }
      }
    },
  );

  // ---------- Cabecera ----------
  define(
    "site-header",
    class extends HTMLElement {
      connectedCallback() {
        if (this.firstChild) return;
        this.innerHTML = `<header class="topbar"><div class="topbar-inner">${LOGO}
<nav class="topnav" aria-label="${esc(t("Principal"))}"><div class="nav-menu"><a class="nav-link" href="./#tools" data-tools>${esc(t("Herramientas"))} ${svg(path("m6 9 6 6 6-6"), "nav-chevron")}</a></div><a class="nav-link" href="ayuda.html">${esc(t("Ayuda"))}</a><a class="nav-link" href="settings.html">${esc(t("Configuración"))}</a></nav>
<div class="topbar-tools"><install-app hidden></install-app><lang-switch></lang-switch><theme-mode></theme-mode></div></div></header>`;
      }
    },
  );

  // ---------- Barra inferior (móvil) ----------
  const TABS = [
    ["./", "Inicio", "M3 11l9-8 9 8 M5 10v10h14V10 M10 20v-6h4v6"],
    ["./#tools", "Herramientas", "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z", true],
    ["ayuda.html", "Ayuda", "M12 3a9 9 0 1 0 0.01 0z M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8 M12 17h.01"],
    ["settings.html", "Ajustes", "M12 9a3 3 0 1 0 0.01 0z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"],
  ];
  define(
    "site-tabbar",
    class extends HTMLElement {
      connectedCallback() {
        if (this.firstChild) return;
        const links = TABS.map(([href, label, d, tools]) => `<a href="${href}"${tools ? " data-tools" : ""}>${svg(path(d))}<span>${esc(t(label))}</span></a>`).join("");
        this.innerHTML = `<nav class="tabbar" aria-label="${esc(t("Navegación principal"))}">${links}</nav>`;
      }
    },
  );

  // ---------- Pie de página ----------
  const PRIVACY = { es: "https://nandomunoz.com/privacidad/", en: "https://nandomunoz.com/en/privacy/", ar: "https://nandomunoz.com/ar/privacy/" };
  const col = (title, links) =>
    `<nav class="footer-col" aria-label="${esc(t(title))}"><h2>${esc(t(title))}</h2><ul>${links.map(([href, text]) => `<li><a href="${href}">${esc(t(text))}</a></li>`).join("")}</ul></nav>`;
  define(
    "site-footer",
    class extends HTMLElement {
      connectedCallback() {
        if (this.firstChild) return;
        this.innerHTML = `<footer class="footer"><div class="footer-inner">
<div class="footer-brand">${LOGO}<p>${esc(t("Herramientas de IA que funcionan dentro de tu navegador. Tus textos no salen de tu equipo."))}</p></div>
${col("Herramientas", [
  ["example.html?api=prompt", "Preguntar a la IA"],
  ["example.html?api=summarizer", "Resumir texto"],
  ["example.html?api=writer", "Escribir texto"],
  ["example.html?api=translator", "Traducir texto"],
])}
${col("Ayuda", [
  ["ayuda.html", "Preguntas frecuentes"],
  ["settings.html", "Configuración"],
  ["./#quienes-somos", "Quiénes somos"],
  ["./#tools", "Todas las herramientas"],
])}
</div><p class="footer-bottom">© <span data-year>${new Date().getFullYear()}</span> <bdi><a title="${esc(t("Web del autor"))}" href="https://nandomunoz.com/">Nando Muñoz</a></bdi> · <bdi><a title="${esc(t("Sistema de diseño LUZ"))}" href="https://luzds.com/">${esc(t("Sigue las reglas de LUZ"))}</a></bdi> · <bdi><a title="${esc(t("Licencia MIT"))}" href="https://opensource.org/licenses/MIT">MIT</a></bdi> · <bdi><a href="${PRIVACY[document.documentElement.lang.slice(0, 2)] ?? PRIVACY.es}">${esc(t("Privacidad"))}</a></bdi></p></footer>`;
      }
    },
  );
})();
