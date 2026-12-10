// Página de configuración. Objetivo: que se entienda de un vistazo si la IA funciona
// y cuál es el siguiente paso, con una sola acción principal cada vez.
(() => {
  const $ = (id) => document.getElementById(id);

  const STATE_LABEL = {
    available: "Lista",
    downloadable: "Falta descargar",
    downloading: "Descargando…",
    unavailable: "No disponible",
    missing: "No incluida",
    error: "Error",
    timeout: "Sin respuesta",
    offline: "Sin conexión",
    "no-model": "Sin modelo",
    pending: "Comprobando…",
  };

  // Motivo en palabras sencillas, mostrado bajo cada herramienta.
  const REASON = {
    available: "Lista para usar.",
    downloadable: "Hay que descargar su modelo una vez.",
    downloading: "Descargando su modelo…",
    unavailable: "Tu equipo no cumple los requisitos.",
    missing: "Tu navegador todavía no la incluye.",
    timeout: "El navegador no responde.",
    error: "Hubo un error al comprobarla.",
    offline: "No hay conexión con tu programa.",
    "no-model": "Tu programa no tiene ningún modelo.",
    pending: "Comprobando…",
  };

  const READY = (s) => s === "available";
  const FIXABLE = (s) => s === "downloadable" || s === "downloading";

  const LANGS = ["en", "es", "ja", "fr", "de"];
  const langName = (code) => new Intl.DisplayNames(["es"], { type: "language" }).of(code) ?? code;

  // Crea elementos sin innerHTML.
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (v === true) el.setAttribute(k, "");
      else if (v !== false && v != null) el.setAttribute(k, v);
    }
    el.append(...children.flat().filter((c) => c != null));
    return el;
  }

  const fmtBytes = (n) => {
    if (n == null) return "—";
    const u = ["B", "KB", "MB", "GB", "TB"];
    let i = 0;
    while (n >= 1024 && i < u.length - 1) (n /= 1024), i++;
    return `${n.toFixed(i ? 1 : 0)} ${u[i]}`;
  };

  const badge = (state) => h("span", { class: `badge ${state}` }, STATE_LABEL[state] ?? state);
  const timeoutMs = () => loadConfig().timeoutSec * 1000;

  // Aviso breve "Guardado ✓" al cambiar una preferencia.
  let toastTimer;
  function toast(text = "Guardado ✓") {
    // El aviso está siempre en la página (vacío = invisible): así los lectores de pantalla lo anuncian.
    // Si no, al pasar de oculto a visible algunos no lo leen.
    const t = $("toast");
    t.textContent = "";
    requestAnimationFrame(() => (t.textContent = text));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.textContent = ""), 1600);
  }

  function save(patch, message) {
    saveConfig({ ...loadConfig(), ...patch });
    clearHealthCache();
    toast(message);
  }

  // ---------- Descarga de modelos del navegador ----------
  function createOptions(api) {
    const cfg = loadConfig();
    if (api.id === "describer") return { ...api.args[0] };
    switch (api.global) {
      case "LanguageModel":
        return { expectedInputs: [{ type: "text", languages: ["en", "es"] }], expectedOutputs: [{ type: "text", languages: [cfg.outputLanguage] }] };
      case "Summarizer":
      case "Writer":
      case "Rewriter":
        return { outputLanguage: cfg.outputLanguage };
      case "Translator":
        return { ...api.args[0] };
      default:
        return {};
    }
  }

  // Inicia todas las descargas a la vez dentro del mismo clic (el navegador exige un gesto
  // del usuario) y muestra un único progreso combinado.
  async function downloadAll(apis, onProgress) {
    const progress = Object.fromEntries(apis.map((a) => [a.id, 0]));
    const report = () => onProgress(Object.values(progress).reduce((x, y) => x + y, 0) / apis.length);
    const jobs = apis.map((api) =>
      BrowserAI.get(api.global)
        .create({
          ...createOptions(api),
          monitor: (m) => m.addEventListener("downloadprogress", (e) => ((progress[api.id] = e.loaded), report())),
        })
        .then((instance) => {
          progress[api.id] = 1;
          report();
          instance.destroy?.();
        }),
    );
    const results = await Promise.allSettled(jobs);
    return results.filter((r) => r.status === "rejected").map((r) => r.reason);
  }

  function progressBar() {
    const bar = h("progress", { max: "1", value: "0", class: "dl-progress" });
    const label = h("span", { class: "dl-label" }, "Preparando descarga…");
    return {
      el: h("div", { class: "dl" }, bar, label),
      set(v) {
        bar.value = v;
        label.textContent = `Descargando: ${Math.round(v * 100)}%`;
      },
    };
  }

  // ---------- 1. Estado y herramientas ----------
  let results = [];

  async function refresh() {
    clearHealthCache();
    results = APIS.map(() => ({ state: "pending" }));
    render();
    results = await Promise.all(APIS.map((api) => checkTask(api, timeoutMs(), { raw: true })));
    render();
  }

  function render() {
    renderRows();
    renderStatus();
  }

  function renderRows() {
    const ul = $("tool-rows");
    ul.replaceChildren(
      ...APIS.map((api, i) => {
        const { state } = results[i];
        let action = badge(state);
        if (!READY(state) && !FIXABLE(state) && state !== "pending") {
          action = h("button", { type: "button", class: "btn btn-secondary btn-sm why" }, "¿Por qué?");
          action.addEventListener("click", () => Help.open(Help.forState(state, { tool: displayName(api), message: results[i].message })));
        }
        if (READY(state)) action = h("a", { class: "btn btn-secondary btn-sm", href: `example.html?api=${api.id}` }, "Abrir");
        else if (FIXABLE(state) && !usesServer()) {
          action = h("button", { type: "button", class: "btn btn-primary btn-sm" }, "Descargar");
          action.addEventListener("click", () => downloadFromRow(api, action));
        }
        return h(
          "li",
          { class: `tool-row${READY(state) || FIXABLE(state) || state === "pending" ? "" : " is-blocked"}` },
          toolIcon(api, 36),
          h("span", { class: "tool-row-text" }, h("strong", {}, displayName(api)), h("span", { class: "muted small" }, REASON[state] ?? results[i].message ?? "")),
          action,
        );
      }),
    );
  }

  async function downloadFromRow(api, btn) {
    btn.disabled = true;
    btn.textContent = "0%";
    const errors = await downloadAll([api], (v) => (btn.textContent = `${Math.round(v * 100)}%`));
    if (errors.length) toast(`No se pudo descargar: ${errors[0].message}`);
    refresh();
  }

  function setStatus(level, title, text) {
    $("status-icon").className = `status-icon ${level}`;
    $("status-card").dataset.level = level;
    $("status-title").textContent = title;
    $("status-text").textContent = text;
  }

  function renderStatus() {
    const box = $("status-action");
    box.replaceChildren();
    const states = results.map((r) => r.state);
    if (states.includes("pending")) {
      setStatus("checking", "Comprobando tu IA…", "Un momento, estamos revisando qué herramientas puedes usar.");
      return;
    }
    const toolsLink = () => h("a", { class: "btn btn-primary btn-lg", href: "./" }, "Ir a las herramientas");
    const useServer = () => {
      const b = h("button", { type: "button", class: "btn btn-primary btn-lg" }, "Usar un programa de mi equipo");
      b.addEventListener("click", () => {
        setProvider("server");
        $("h-provider").scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return b;
    };
    const retry = () => {
      const b = h("button", { type: "button", class: "btn btn-primary btn-lg" }, "Comprobar otra vez");
      b.addEventListener("click", () => testServer());
      return b;
    };

    if (usesServer()) {
      const r = results[0];
      const cfg = loadConfig();
      if (r.state === "available") {
        setStatus("ok", "Todo listo", `Tu programa responde y tiene un modelo. Puedes usar las ${APIS.length} herramientas.`);
        box.append(toolsLink());
      } else if (r.state === "no-model") {
        setStatus("warn", "Falta un paso", "Tu programa funciona, pero no tiene ningún modelo. Instala uno; con Ollama, copia este comando en la terminal:");
        box.append(command("ollama pull llama3.2"), retry());
      } else {
        setStatus("bad", "No encontramos tu programa", `Ábrelo en tu equipo y pulsa "Comprobar otra vez". Estamos buscando en ${LocalAI.trim(cfg.baseUrl)}.`);
        box.append(retry());
      }
      return;
    }

    const total = states.length;
    const ready = states.filter(READY).length;
    const fixable = APIS.filter((_, i) => FIXABLE(states[i]));
    const blocked = total - ready - fixable.length;

    if (ready === total) {
      setStatus("ok", "Todo listo", `Puedes usar las ${total} herramientas sin conexión y sin enviar nada a internet.`);
      box.append(toolsLink());
    } else if (fixable.length) {
      const extra = blocked ? ` ${blocked} no ${blocked === 1 ? "está disponible" : "están disponibles"} en este navegador.` : "";
      setStatus("warn", "Falta un paso", `Descarga los modelos para activar ${fixable.length} herramienta${fixable.length === 1 ? "" : "s"}. Se hace una sola vez; después funcionan sin conexión.${extra}`);
      const btn = h("button", { type: "button", class: "btn btn-primary btn-lg" }, "Descargar modelos");
      const bar = progressBar();
      btn.addEventListener("click", async () => {
        btn.replaceWith(bar.el);
        const errors = await downloadAll(fixable, bar.set);
        if (errors.length) toast(`Algunas descargas fallaron: ${errors[0].message}`);
        refresh();
      });
      box.append(btn);
    } else if (ready) {
      setStatus("warn", "Casi todo listo", `Puedes usar ${ready} de ${total} herramientas. Las demás no están en este navegador; con un programa de tu equipo tendrías todas.`);
      box.append(toolsLink());
    } else {
      setStatus("bad", "Tu IA aún no funciona", "Este navegador no incluye IA integrada o no responde. Puedes usar un programa gratuito en tu equipo y funcionará en cualquier navegador.");
      box.append(useServer());
    }
  }

  function command(text) {
    const copy = h("button", { type: "button", class: "btn btn-secondary btn-sm" }, "Copiar");
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Copiado ✓";
      } catch {
        copy.textContent = "Selecciónalo y cópialo";
      }
    });
    return h("div", { class: "cmd" }, h("code", {}, text), copy);
  }

  // ---------- 2. Dónde funciona la IA ----------
  function setProvider(value) {
    for (const r of document.querySelectorAll('input[name="provider"]')) r.checked = r.value === value;
    if (loadConfig().provider !== value) save({ provider: value });
    $("server-fields").hidden = value !== "server";
    setupLanguages.restart?.();
    renderEnv();
    if (value === "server") testServer();
    else refresh();
  }

  function setupProvider() {
    const env = BrowserAI.detect();
    $("browser-detected").textContent = env.adapter
      ? `Detectado: ${env.browser} con ${env.model}.`
      : `${env.browser} todavía no la incluye.`;

    for (const r of document.querySelectorAll('input[name="provider"]')) {
      r.addEventListener("change", () => r.checked && setProvider(r.value));
    }

    const presets = [...document.querySelectorAll("#presets [data-url]")];
    const syncPresets = () => {
      const url = loadConfig().baseUrl;
      const match = presets.find((b) => b.dataset.url && b.dataset.url === url);
      for (const b of presets) b.setAttribute("aria-checked", String(match ? b === match : !b.dataset.url));
      $("url-field").hidden = !!match;
      $("base-url").value = url;
    };
    for (const b of presets) {
      b.addEventListener("click", () => {
        if (b.dataset.url) {
          save({ baseUrl: b.dataset.url, model: "" });
          syncPresets();
          testServer();
        } else {
          for (const o of presets) o.setAttribute("aria-checked", String(o === b));
          $("url-field").hidden = false;
          $("base-url").focus();
        }
      });
    }
    $("base-url").addEventListener("change", () => {
      save({ baseUrl: LocalAI.trim($("base-url").value) || DEFAULT_CONFIG.baseUrl, model: "" });
      testServer();
    });
    $("model").addEventListener("change", () => {
      save({ model: $("model").value });
      refresh();
    });

    syncPresets();
    setProvider(loadConfig().provider);
  }

  async function testServer() {
    const cfg = loadConfig();
    const msg = $("server-msg");
    msg.className = "server-msg";
    msg.textContent = "Buscando tu programa…";
    const r = await LocalAI.health(cfg.baseUrl, "", timeoutMs());
    const select = $("model");
    select.replaceChildren(h("option", { value: "" }, "El primero disponible"), ...r.models.map((m) => h("option", { value: m }, m)));
    select.value = r.models.includes(cfg.model) ? cfg.model : "";
    select.disabled = !r.models.length;
    if (r.state === "available" || r.state === "no-model") {
      msg.className = "server-msg ok";
      msg.textContent = `✓ Conectado. ${r.models.length} modelo${r.models.length === 1 ? "" : "s"} instalado${r.models.length === 1 ? "" : "s"}.`;
    } else {
      msg.className = "server-msg bad";
      msg.textContent = `✕ ${r.message}`;
    }
    renderLocalModels(r);
    refresh();
  }

  async function renderLocalModels(health) {
    const ul = $("local-models");
    ul.replaceChildren();
    const cfg = loadConfig();
    const [installed, running] = await Promise.all([LocalAI.installedModels(cfg.baseUrl), LocalAI.runningModels(cfg.baseUrl)]);
    const loaded = new Map((running ?? []).map((m) => [m.name, m]));
    const items = installed?.length
      ? installed.map((m) => {
          const d = m.details ?? {};
          const run = loaded.get(m.name);
          return h(
            "li",
            { class: "model-item" },
            h("strong", {}, m.name),
            h("span", { class: "muted small" }, [fmtBytes(m.size), d.parameter_size && `${d.parameter_size} parámetros`, d.quantization_level].filter(Boolean).join(" · ")),
            run ? h("span", { class: "badge available" }, `En uso · ${fmtBytes(run.size_vram || run.size)} de memoria`) : null,
          );
        })
      : health.models.map((name) => h("li", { class: "model-item" }, h("strong", {}, name)));
    ul.append(...items);
  }

  // ---------- 3. Preferencias ----------
  // Valores por defecto: botones segmentados y desplegables con data-pref. Se guardan al cambiar.
  function setupPrefs() {
    // Cabecera de cada bloque: icono y nombre de la herramienta (deja claro a qué afecta).
    for (const head of document.querySelectorAll("[data-tool-head]")) {
      const api = APIS.find((x) => x.id === head.dataset.toolHead);
      head.replaceChildren(toolIcon(api, 28), displayName(api));
    }
    const general = document.querySelector(".pref-general-icon");
    if (general) general.replaceWith(Icons.el("check-circle", "pref-general"));

    // Desplegables de idioma del traductor
    const langOptions = () =>
      [...TRANSLATION_LANGS].sort((x, y) => languageNames(x)[0].localeCompare(languageNames(y)[0], "es")).map((c) => h("option", { value: c }, languageNames(c)[0]));
    for (const sel of document.querySelectorAll("select[data-lang-select]")) sel.append(...langOptions());

    for (const group of document.querySelectorAll("div[data-pref]")) {
      const key = group.dataset.pref;
      const buttons = [...group.querySelectorAll("[data-value]")];
      const sync = () => {
        for (const b of buttons) b.setAttribute("aria-checked", String(b.dataset.value === loadConfig()[key]));
      };
      for (const b of buttons) {
        b.addEventListener("click", () => {
          save({ [key]: b.dataset.value });
          sync();
          if (key === "outputLanguage") setupLanguages.restart?.();
          if (key === "theme") Theme.apply(b.dataset.value);
        });
      }
      if (key === "theme") addEventListener("themechange", sync); // el botón sol/luna de la cabecera también cambia esto
      sync();
    }

    for (const sel of document.querySelectorAll("select[data-pref]")) {
      const key = sel.dataset.pref;
      sel.value = loadConfig()[key];
      sel.addEventListener("change", () => save({ [key]: sel.value }));
    }
  }

  // Idiomas del traductor: los descargados como fichas y el resto en una lista con casillas
  // para elegir varios y descargarlos de una vez.
  function setupLanguages() {
    const installedBox = $("lang-installed");
    const list = $("lang-list");
    const search = $("lang-search");
    const button = $("lang-download");
    const bar = $("lang-progress");
    const rows = new Map();
    const selected = new Set();

    const pairFor = (code) => {
      const base = loadConfig().outputLanguage;
      const source = code === base ? (base === "en" ? "es" : "en") : base;
      return { sourceLanguage: source, targetLanguage: code };
    };

    function renderInstalled() {
      const done = [...rows.entries()].filter(([, r]) => r.state === "available").map(([c]) => c);
      installedBox.replaceChildren(
        ...(done.length
          ? done.map((c) => h("li", { class: "lang-chip", title: languageNames(c)[1] }, h("span", { "aria-hidden": "true" }, "✓"), languageNames(c)[0]))
          : [h("li", { class: "muted small" }, "Todavía no hay idiomas descargados.")]),
      );
    }

    function renderButton() {
      const n = selected.size;
      button.disabled = n === 0;
      button.textContent = n === 0 ? "Elige uno o más idiomas" : `Descargar ${n} idioma${n === 1 ? "" : "s"}`;
    }

    const matches = (li) => {
      const q = search.value.trim().toLowerCase();
      return !q || li.dataset.search.includes(q);
    };

    function renderRow(code) {
      const r = rows.get(code);
      const [local, native] = languageNames(code);
      const id = `lang-${code}`;
      let end;
      if (r.state === "available") end = h("span", { class: "badge available" }, "Descargado ✓");
      else if (r.state === "pending") end = h("span", { class: "badge pending" }, "Comprobando…");
      else if (!FIXABLE(r.state)) end = h("span", { class: "badge unavailable" }, "No disponible");
      const box = FIXABLE(r.state) ? h("input", { type: "checkbox", id, class: "lang-check" }) : null;
      if (box) {
        box.checked = selected.has(code);
        box.addEventListener("change", () => {
          box.checked ? selected.add(code) : selected.delete(code);
          renderButton();
        });
      }
      const li = h(
        "li",
        { class: `lang-row${box ? " is-selectable" : ""}`, "data-search": `${local} ${native} ${code}`.toLowerCase() },
        box,
        h(box ? "label" : "span", { class: "lang-name", ...(box ? { for: id } : {}) }, h("strong", {}, local), native.toLowerCase() !== local.toLowerCase() ? h("span", { class: "muted small", lang: code }, native) : null),
        end,
      );
      r.el ? r.el.replaceWith(li) : list.append(li);
      r.el = li;
      li.hidden = !matches(li);
    }

    async function check(code) {
      const r = rows.get(code);
      r.state = (await checkAvailability({ global: "Translator", args: [pairFor(code)] }, timeoutMs())).state;
      if (!FIXABLE(r.state)) selected.delete(code);
      renderRow(code);
      renderInstalled();
      renderButton();
    }

    button.addEventListener("click", async () => {
      const codes = [...selected];
      button.disabled = true;
      bar.hidden = false;
      bar.value = 0;
      button.textContent = "Descargando…";
      const errors = await downloadAll(codes.map((c) => ({ id: c, global: "Translator", args: [pairFor(c)] })), (v) => {
        bar.value = v;
        button.textContent = `Descargando: ${Math.round(v * 100)}%`;
      });
      bar.hidden = true;
      selected.clear();
      await Promise.all(codes.map(check));
      const ok = codes.filter((c) => rows.get(c).state === "available").length;
      toast(errors.length ? `${ok} de ${codes.length} idiomas descargados` : `${ok} idioma${ok === 1 ? "" : "s"} descargado${ok === 1 ? "" : "s"} ✓`);
    });

    search.addEventListener("input", () => {
      let visible = 0;
      for (const r of rows.values()) visible += (r.el.hidden = !matches(r.el)) ? 0 : 1;
      $("lang-empty").hidden = visible > 0;
    });

    const start = () => {
      list.replaceChildren();
      rows.clear();
      selected.clear();
      renderButton();
      const packs = document.querySelector(".lang-packs");
      if (usesServer()) {
        $("lang-note").textContent = "Con tu programa de IA puedes traducir a cualquier idioma: no hace falta descargar nada.";
        installedBox.hidden = true;
        $("lang-more").closest(".pref-item").hidden = true;
        return;
      }
      packs.hidden = false;
      $("lang-more").closest(".pref-item").hidden = false;
      $("lang-note").textContent = "Cada idioma se descarga una vez, ocupa poco y después funciona sin internet.";
      installedBox.hidden = $("lang-more").hidden = false;
      if (!BrowserAI.get("Translator")) {
        installedBox.replaceChildren(h("li", { class: "muted small" }, "Tu navegador todavía no incluye el traductor."));
        $("lang-more").closest(".pref-item").hidden = true;
        return;
      }
      const sorted = [...TRANSLATION_LANGS].sort((x, y) => languageNames(x)[0].localeCompare(languageNames(y)[0], "es"));
      for (const code of sorted) {
        rows.set(code, { state: "pending", el: null });
        renderRow(code);
      }
      renderInstalled();
      sorted.forEach((code) => check(code));
    };
    setupLanguages.restart = start;
    start();
  }

  async function setupSampling() {
    const cfg = loadConfig();
    const custom = $("pref-custom");
    const temp = $("pref-temp");
    const topk = $("pref-topk");
    const lm = BrowserAI.get("LanguageModel");
    const params = lm?.params ? await Promise.race([lm.params().catch(() => null), new Promise((r) => setTimeout(() => r(null), 3000))]) : null;
    if (params) {
      temp.max = String(params.maxTemperature);
      topk.max = String(params.maxTopK);
    }
    custom.checked = cfg.customSampling;
    temp.value = String(cfg.temperature);
    topk.value = String(cfg.topK);
    const sync = () => {
      temp.disabled = topk.disabled = !custom.checked;
      $("temp-val").textContent = custom.checked ? temp.value : "automática";
      $("topk-val").textContent = custom.checked ? topk.value : "automática";
    };
    custom.addEventListener("change", () => (sync(), save({ customSampling: custom.checked })));
    temp.addEventListener("change", () => save({ temperature: Number(temp.value) }));
    topk.addEventListener("change", () => save({ topK: Number(topk.value) }));
    temp.addEventListener("input", sync);
    topk.addEventListener("input", sync);
    sync();

    const timeout = $("pref-timeout");
    timeout.value = String(cfg.timeoutSec);
    timeout.addEventListener("change", () => {
      const v = Math.min(60, Math.max(1, Number(timeout.value) || DEFAULT_CONFIG.timeoutSec));
      timeout.value = String(v);
      save({ timeoutSec: v });
    });
  }

  async function cacheBytes() {
    if (!("caches" in globalThis)) return null;
    let total = 0;
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const req of await cache.keys()) total += (await (await cache.match(req)).clone().blob()).size;
    }
    return total;
  }

  async function renderStorage() {
    const dl = $("storage");
    dl.replaceChildren();
    const row = (k, v) => dl.append(h("dt", {}, k), h("dd", {}, v));
    try {
      const { usage } = await navigator.storage.estimate();
      row("Datos de esta web", fmtBytes(usage));
    } catch {
      row("Datos de esta web", "No disponible");
    }
    row("Copia para usar sin conexión", fmtBytes(await cacheBytes()));
    try {
      row("Protegidos contra borrado", (await navigator.storage.persisted()) ? "Sí" : "No");
    } catch {}
    row("App instalada", matchMedia("(display-mode: standalone)").matches ? "Sí" : "No, se usa en una pestaña");
    row("Modelos de IA", "Los guarda el navegador; esta web no puede ver cuánto ocupan.");
  }

  // "Tu equipo": cada dato con lo que necesita la IA. ✓ cumple, ✕ no cumple,
  // ⓘ el navegador no puede medirlo y la persona lo comprueba.
  async function renderEnv() {
    const ul = $("env-info");
    const env = BrowserAI.detect();
    const server = usesServer();
    const rows = [];
    const add = (state, label, value, need) => rows.push({ state, label, value, need });

    $("env-note").textContent = server
      ? "Lo que necesita tu programa de IA para ir con soltura."
      : "Lo que pide la IA del navegador. Lo que el navegador no puede medir lo marcamos con ⓘ para que lo compruebes tú.";

    if (server) add("ok", "Navegador", env.browser, "Cualquier navegador moderno sirve.");
    else if (env.adapter) add("ok", "Navegador", `${env.browser} con ${env.model}`, `${env.available.length} de 6 herramientas incluidas.`);
    else add("bad", "Navegador", env.browser, "Hace falta Chrome o Edge en un ordenador.");

    const platform = navigator.userAgentData?.platform ?? navigator.platform ?? "";
    if (/Android|iPhone|iPad|iOS/i.test(platform) || env.mobile) add(server ? "info" : "bad", "Sistema", platform || "Móvil", server ? "Tu programa debe estar en un ordenador de tu red." : "En el móvil todavía no hay IA integrada.");
    else add(/Mac/i.test(platform) && !server ? "info" : "ok", "Sistema", platform || "Desconocido", server ? "Windows, macOS o Linux." : /Mac/i.test(platform) ? "Necesitas macOS 13 o más reciente." : "Windows 10/11, macOS 13+ o Linux.");

    const cores = navigator.hardwareConcurrency;
    add(cores >= 4 ? "ok" : "info", "Procesador", cores ? `${cores} núcleos` : "Desconocido", "Mejor con 4 núcleos o más.");

    const mem = navigator.deviceMemory;
    add("info", "Memoria", mem ? `${mem} GB o más` : "El navegador no lo dice", server ? "Unos 4 GB libres para un modelo pequeño, 8 GB para uno mediano." : "16 GB si no tienes tarjeta gráfica potente.");

    let gpu = "El navegador no lo dice";
    try {
      const adapter = await navigator.gpu?.requestAdapter();
      const info = adapter?.info ?? (await adapter?.requestAdapterInfo?.());
      gpu = [info?.vendor, info?.description || info?.architecture].filter(Boolean).join(" ") || (adapter ? "Detectada" : "No detectada");
    } catch {}
    add("info", "Tarjeta gráfica", gpu, "Más de 4 GB de memoria gráfica (si no, usa la memoria normal).");

    if (!server) add("info", "Espacio libre", "El navegador no lo dice", "Unos 22 GB libres en el disco.");
    add(navigator.onLine ? "ok" : "info", "Internet", navigator.onLine ? "Conectado" : "Sin conexión", "Solo para descargar los modelos la primera vez.");

    const ICON = { ok: "check-circle", bad: "x-circle", info: "info" };
    const STATE = { ok: "Cumple", bad: "No cumple", info: "Compruébalo tú" };
    ul.replaceChildren(
      ...rows.map((r) =>
        h("li", { class: `req req-${r.state}` },
          Icons.el(ICON[r.state], "req-icon"),
          h("span", { class: "req-text" },
            h("span", { class: "req-head" }, h("strong", {}, r.label), h("span", { class: "sr-only" }, `: ${STATE[r.state]}.`), h("span", { class: "req-value" }, r.value)),
            h("span", { class: "req-need muted small" }, r.need),
          ),
        ),
      ),
    );
  }

  function setupButtons() {
    const msg = $("storage-msg");
    $("clear-cache").addEventListener("click", async () => {
      for (const k of await caches.keys()) await caches.delete(k);
      msg.textContent = "Caché borrada. Se volverá a crear al navegar.";
      renderStorage();
    });
    $("persist").addEventListener("click", async () => {
      try {
        msg.textContent = (await navigator.storage.persist()) ? "Listo: el navegador no borrará estos datos." : "El navegador no lo permitió (suele concederlo al instalar la app).";
      } catch {
        msg.textContent = "No se pudo solicitar.";
      }
      renderStorage();
    });
    $("reset").addEventListener("click", () => {
      resetConfig();
      toast("Preferencias restablecidas ✓");
      setTimeout(() => location.reload(), 600);
    });
  }

  // Historial de respuestas: activar/desactivar y borrar (con una confirmación en el propio botón).
  async function setupHistory() {
    const check = $("pref-history");
    const note = $("history-note");
    const btn = $("clear-history");
    const msg = $("history-msg");
    const label = "Borrar historial";
    let timer;
    const render = async () => {
      const n = await AnswerHistory.count();
      note.textContent = n
        ? `Tienes ${n} respuesta${n === 1 ? "" : "s"} guardada${n === 1 ? "" : "s"}. Se ven al final de cada herramienta y nunca salen de tu equipo.`
        : "Todavía no hay respuestas guardadas. Se verán al final de cada herramienta y nunca saldrán de tu equipo.";
      btn.disabled = n === 0;
    };
    check.checked = AnswerHistory.enabled();
    check.addEventListener("change", () => save({ saveHistory: check.checked }));
    btn.addEventListener("click", async () => {
      if (btn.dataset.confirm !== "1") {
        btn.dataset.confirm = "1";
        btn.textContent = "¿Seguro? Pulsa otra vez";
        msg.textContent = "Se borrarán todas las respuestas guardadas. No se puede deshacer.";
        timer = setTimeout(reset, 4000);
        return;
      }
      clearTimeout(timer);
      await AnswerHistory.clear();
      reset();
      msg.textContent = "Historial borrado.";
      toast("Historial borrado ✓");
      render();
      renderStorage();
    });
    function reset() {
      btn.dataset.confirm = "";
      btn.textContent = label;
      if (msg.textContent.startsWith("Se borrarán")) msg.textContent = "";
    }
    render();
  }

  setupPrefs();
  setupLanguages();
  setupHistory();
  setupSampling();
  setupButtons();
  renderStorage();
  renderEnv();
  setupProvider(); // al final: lanza la primera comprobación
})();
