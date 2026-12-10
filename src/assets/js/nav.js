// Navegación (DESIGN.md → "Navegación"): marca la página actual, monta el desplegable
// "Herramientas" de la barra de arriba y la lista de herramientas del móvil (ventana que sube).
// Sin JavaScript, "Herramientas" es un enlace normal a la lista de la portada.
(() => {
  const here = location.pathname.split("/").pop() || "index.html";
  const apiNow = here === "example.html" ? new URLSearchParams(location.search).get("api") : null;
  const mark = (a) => a.setAttribute("aria-current", "page");

  for (const a of document.querySelectorAll(".tabbar a, .topnav a")) {
    if ("tools" in a.dataset) {
      if (here === "example.html") mark(a);
      continue;
    }
    const url = new URL(a.getAttribute("href"), location.href);
    if ((url.pathname.split("/").pop() || "index.html") === here && !url.hash) mark(a);
  }

  if (typeof APIS === "undefined") return;
  const el = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  };
  const SVG = "http://www.w3.org/2000/svg";

  /** Lista de las herramientas: icono, nombre y una frase. */
  function toolList() {
    const ul = el("ul", "tool-menu");
    for (const api of APIS) {
      const a = el("a", "tool-menu-item");
      a.href = `example.html?api=${api.id}`;
      if (api.id === apiNow) mark(a);
      const icon = el("span", "tool-icon");
      icon.style.setProperty("--tool-color", api.color);
      const svg = document.createElementNS(SVG, "svg");
      for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) svg.setAttribute(k, v);
      const path = document.createElementNS(SVG, "path");
      path.setAttribute("d", api.icon);
      svg.append(path);
      icon.append(svg);
      const text = el("span", "tool-menu-text");
      text.append(el("strong", "", api.label), el("small", "", api.desc));
      a.append(icon, text);
      const li = el("li");
      li.append(a);
      ul.append(li);
    }
    return ul;
  }

  // Ordenador: desplegable bajo "Herramientas".
  const trigger = document.querySelector(".topnav [data-tools]");
  if (trigger) {
    const panel = el("div", "nav-panel");
    panel.id = "nav-tools";
    panel.hidden = true;
    panel.append(toolList());
    trigger.after(panel);
    trigger.setAttribute("role", "button");
    trigger.setAttribute("aria-controls", panel.id);
    trigger.setAttribute("aria-expanded", "false");
    const set = (open) => {
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    };
    trigger.addEventListener("click", (e) => {
      e.preventDefault();
      set(panel.hidden);
    });
    trigger.addEventListener("keydown", (e) => {
      if (e.key === " ") {
        e.preventDefault();
        set(panel.hidden);
      }
    });
    const menu = trigger.parentElement;
    document.addEventListener("click", (e) => !menu.contains(e.target) && set(false));
    menu.addEventListener("focusout", (e) => e.relatedTarget && !menu.contains(e.relatedTarget) && set(false));
    menu.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) {
        set(false);
        trigger.focus();
      }
    });
  }

  // Móvil: la pestaña "Herramientas" abre la lista en la ventana.
  const tab = document.querySelector(".tabbar [data-tools]");
  if (tab && typeof Dialog !== "undefined") {
    tab.addEventListener("click", (e) => {
      e.preventDefault();
      Dialog.open({ title: t("Herramientas"), body: toolList() });
    });
  }
})();

// Grupos de opciones (role="radiogroup"): se entra con Tab a la marcada y se cambia con las flechas,
// como en un grupo de botones de radio nativo. Vale para todos los de la web, también los que se crean después.
(() => {
  const radios = (g) => [...g.querySelectorAll('[role="radio"]')].filter((r) => !r.disabled && r.closest('[role="radiogroup"]') === g);
  const rove = (g) => {
    const all = radios(g);
    const on = all.find((r) => r.getAttribute("aria-checked") === "true") ?? all[0];
    for (const r of all) r.tabIndex = r === on ? 0 : -1;
  };
  const roveAll = () => document.querySelectorAll('[role="radiogroup"]').forEach(rove);
  addEventListener("keydown", (e) => {
    const r = e.target.closest?.('[role="radio"]');
    const g = r?.closest('[role="radiogroup"]');
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!g || !step) return;
    e.preventDefault();
    const all = radios(g);
    const next = all[(all.indexOf(r) + step + all.length) % all.length];
    next.focus();
    next.click(); // como en los nativos: moverse es elegir
  });
  new MutationObserver(roveAll).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["aria-checked"] });
  roveAll();
})();

// Año actual en el pie de página.
for (const el of document.querySelectorAll("[data-year]")) el.textContent = new Date().getFullYear();
