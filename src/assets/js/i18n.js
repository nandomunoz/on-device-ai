// Idioma de la interfaz: inglés (por defecto), español y árabe (de derecha a izquierda).
// Se carga en <head>, justo después de theme.js, para poner lang y dir en <html> antes de pintar nada.
//
// Los textos del código y del HTML están escritos en español y son la clave de traducción:
//   t("Resumir")                         → "Summarize" en inglés, "تلخيص" en árabe, "Resumir" en español.
//   t("{n} idiomas descargados", { n })  → con variables entre llaves.
//   tc("botón", "Copiar")                → con contexto, si el mismo texto español se traduce distinto según dónde.
// Los diccionarios están en assets/js/i18n/en.js y ar.js (I18N.add). El español no necesita diccionario.
//
// En el HTML:
//   <h2 data-i18n>Quiénes somos</h2>              traduce el texto (el elemento solo debe tener texto)
//   <h1 data-i18n-html="hero-title">Tu <strong>…</strong></h1>   HTML propio con una clave (inglés y árabe la definen)
//   <input placeholder="Escribe…" data-i18n-attr="placeholder aria-label">   traduce esos atributos
// Se traduce todo al cargar (DOMContentLoaded). Cambiar de idioma es ir a la misma página con ?lang=xx
// (enlaces del selector <lang-switch>): la elección se guarda y la página se vuelve a pintar entera.
const I18N = (() => {
  const KEY = "on-device-ai-config"; // mismo almacén que config.js
  const SOURCE = "es"; // idioma en el que está escrito el código
  const DEFAULT = "en";
  const LANGS = {
    en: { name: "English", dir: "ltr" },
    es: { name: "Español", dir: "ltr" },
    ar: { name: "العربية", dir: "rtl" },
  };
  const has = (l) => typeof l === "string" && Object.hasOwn(LANGS, l);
  const dicts = {};

  const readCfg = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || "{}");
    } catch {
      return {};
    }
  };
  const store = (l) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ ...readCfg(), lang: l }));
    } catch {}
  };

  // ?lang=xx manda (lo ponen los enlaces del selector): se guarda y se quita de la dirección.
  let lang = has(readCfg().lang) ? readCfg().lang : DEFAULT;
  const url = new URL(location.href);
  const asked = url.searchParams.get("lang");
  if (has(asked)) {
    lang = asked;
    store(lang);
    url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }

  const root = document.documentElement;
  root.lang = lang;
  root.dir = LANGS[lang].dir;
  // Mientras se traduce el HTML, la página no se ve (evita ver el español un instante). Ver style.css.
  if (lang !== SOURCE) root.classList.add("i18n-pending");

  /** Añade traducciones a un idioma. */
  function add(l, dict) {
    Object.assign((dicts[l] ??= {}), dict);
  }

  const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : s);

  /** Traduce un texto español. Si falta la traducción, se queda el español. */
  function t(key, vars) {
    return fill((lang !== SOURCE && dicts[lang]?.[key]) || key, vars);
  }

  /** Igual que t(), con un contexto para distinguir textos españoles iguales: clave "contexto|texto". */
  function tc(context, key, vars) {
    return fill((lang !== SOURCE && dicts[lang]?.[context + "|" + key]) || key, vars);
  }

  const norm = (s) => s.replace(/\s+/g, " ").trim();

  /** Traduce los data-i18n* de una parte de la página (por defecto, toda). */
  function apply(scope = document) {
    if (lang === SOURCE) return;
    const d = dicts[lang] ?? {};
    for (const el of scope.querySelectorAll("[data-i18n]")) {
      const key = el.dataset.i18n || norm(el.textContent);
      if (d[key]) el.textContent = d[key];
    }
    for (const el of scope.querySelectorAll("[data-i18n-html]")) {
      const html = d[el.dataset.i18nHtml];
      if (html) el.innerHTML = html; // contenido propio de los diccionarios, nunca texto del usuario ni de la IA
    }
    for (const el of scope.querySelectorAll("[data-i18n-attr]")) {
      for (const a of el.dataset.i18nAttr.split(/\s+/)) {
        const v = el.getAttribute(a);
        if (v && d[norm(v)]) el.setAttribute(a, d[norm(v)]);
      }
    }
  }

  /** Dirección de la misma página en otro idioma. */
  function hrefFor(l) {
    const u = new URL(location.href);
    u.searchParams.set("lang", l);
    return u.pathname.split("/").pop() + u.search + u.hash;
  }

  document.addEventListener("DOMContentLoaded", () => {
    apply();
    root.classList.remove("i18n-pending");
  });

  return {
    get lang() {
      return lang;
    },
    get dir() {
      return LANGS[lang].dir;
    },
    /** Etiqueta BCP 47 para Intl y toLocaleString. */
    get locale() {
      return lang;
    },
    LANGS,
    add,
    t,
    tc,
    apply,
    hrefFor,
  };
})();
const t = I18N.t;
const tc = I18N.tc;
