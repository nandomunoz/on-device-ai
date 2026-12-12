const $ = (id) => document.getElementById(id);

const LANGS = [...TRANSLATION_LANGS].map((c) => [c, languageNames(c)[0]]).sort((a, b) => a[1].localeCompare(b[1], I18N.locale));

// Cada herramienta: campos del formulario, la sesión que necesita (session) y la acción (run).
// session(values) → [nombre de la API, opciones]: sirve para precalentarla (Sessions.warm) y para usarla.
// ctx.monitor muestra el progreso de descarga del modelo; ctx.append escribe en streaming.
const EXAMPLES = {
  prompt: {
    fields: [{ id: "text", label: t("Escribe tu pregunta"), type: "textarea", value: t("Explícame qué es un closure en JavaScript en 3 frases.") }],
    session: () => ["LanguageModel", {
      expectedInputs: [{ type: "text", languages: ["en", "es"] }],
      expectedOutputs: [{ type: "text", languages: [loadConfig().outputLanguage] }],
    }],
    run: ({ text }, ctx, session) => ctx.stream(session.promptStreaming(text, { signal: ctx.signal })),
  },
  summarizer: {
    fields: [
      { id: "text", label: t("Pega el texto que quieres resumir"), type: "textarea", value: t("Chrome incluye modelos de IA que se ejecutan en el propio dispositivo. Esto permite resumir, traducir o escribir texto sin enviar los datos a un servidor, reduce la latencia y funciona sin conexión una vez descargado el modelo. Para usarlos, la página llama a APIs como Summarizer, Translator o la Prompt API, que primero comprueban si el modelo está disponible y, si hace falta, lo descargan tras un gesto del usuario.") },
      { id: "type", label: t("Tipo de resumen"), type: "select", pref: "summaryType", options: [["key-points", t("Ideas principales")], ["tldr", t("En una frase")], ["teaser", t("Introducción breve")], ["headline", t("Titular")]] },
      { id: "length", label: t("¿Cómo de largo?"), type: "segmented", pref: "summaryLength", options: [["short", t("Corto"), t("Unas 3 líneas")], ["medium", t("Medio"), t("Un párrafo")], ["long", t("Largo"), t("Varios párrafos")]] },
    ],
    session: ({ type, length }) => ["Summarizer", { type, format: "plain-text", length, outputLanguage: loadConfig().outputLanguage }],
    // Con streaming el resumen se ve mientras se escribe (si el navegador no lo ofrece, llega de una vez).
    run: async ({ text }, ctx, session) =>
      session.summarizeStreaming ? ctx.stream(session.summarizeStreaming(text, { signal: ctx.signal })) : ctx.set(await session.summarize(text, { signal: ctx.signal })),
  },
  writer: {
    fields: [
      { id: "text", label: t("¿Qué quieres escribir?"), type: "textarea", value: t("Un correo corto pidiendo reprogramar una reunión para el jueves.") },
      { id: "tone", label: t("Tono"), type: "select", pref: "writerTone", options: [["neutral", t("Neutral")], ["formal", t("Formal")], ["casual", t("Casual")]] },
      { id: "length", label: t("¿Cómo de largo?"), type: "segmented", pref: "writerLength", options: [["short", t("Corto"), t("Unas pocas frases")], ["medium", t("Medio"), t("Un par de párrafos")], ["long", t("Largo"), t("Un texto completo")]] },
    ],
    session: ({ tone, length }) => ["Writer", { tone, format: "plain-text", length, outputLanguage: loadConfig().outputLanguage }],
    run: ({ text }, ctx, session) => ctx.stream(session.writeStreaming(text, { signal: ctx.signal })),
  },
  rewriter: {
    fields: [
      { id: "text", label: t("Pega tu texto"), type: "textarea", value: t("Oye, necesito que me mandes el informe ya, que lo necesito para hoy.") },
      { id: "tone", label: t("¿Cómo quieres que suene?"), type: "select", pref: "rewriterTone", options: [["more-formal", t("Más formal")], ["as-is", t("Igual, pero mejor escrito")], ["more-casual", t("Más cercano")]] },
    ],
    session: ({ tone }) => ["Rewriter", { tone, format: "plain-text", length: "as-is", outputLanguage: loadConfig().outputLanguage }],
    run: ({ text }, ctx, session) => ctx.stream(session.rewriteStreaming(text, { signal: ctx.signal })),
  },
  translator: {
    fields: [
      { id: "text", label: t("Texto a traducir"), type: "textarea", value: "Hello, how are you today?" },
      { id: "source", label: t("Del"), type: "select", pref: "translateFrom", options: LANGS, value: "en" },
      { id: "target", label: t("Al"), type: "select", pref: "translateTo", options: LANGS, value: "es" },
    ],
    session: ({ source, target }) => ["Translator", { sourceLanguage: source, targetLanguage: target }],
    run: async ({ text }, ctx, session) =>
      session.translateStreaming ? ctx.stream(session.translateStreaming(text, { signal: ctx.signal })) : ctx.set(await session.translate(text, { signal: ctx.signal })),
  },
  anonymizer: {
    fields: [
      { id: "text", label: t("Pega el texto que quieres proteger"), type: "textarea", value: t("Hola, soy Ana García y vivo en la calle Mayor 5 de Valladolid. Mi teléfono es 612 345 678 y mi correo ana.garcia@correo.es. Trabajo en Talleres López y mi DNI es 12345678Z.") },
      { id: "also", label: t("Tapar también"), type: "checks", options: [
        ["secrets", t("Claves, contraseñas y tokens"), t("API keys, password=…, archivos .env, cookies o claves SSH"), true],
        ["users", t("Usuarios de redes sociales"), t("Como @ana_garcia"), true],
        ["urls", t("Enlaces (URLs)"), t("Direcciones web completas"), false],
        ["paths", t("Rutas de archivos"), t("Como C:\\Users\\ana\\… o /home/ana/…"), false],
        ["devices", t("Datos de equipos y redes"), t("Direcciones MAC, identificadores, servidores internos o cuentas de la nube"), false],
        ["special", t("Salud y otros datos delicados"), t("Enfermedades, medicamentos, religión, ideas políticas… Solo con IA, y puede pasar alguno por alto"), false],
      ] },
    ],
    session: () => ["LanguageModel", {
      expectedInputs: [{ type: "text", languages: ["es", "en"] }],
      expectedOutputs: [{ type: "text", languages: ["es"] }],
    }],
    custom: true, // tiene su propio flujo (runAnonymizer): funciona con IA del navegador, programa local o sin IA
  },
  describer: {
    fields: [{ id: "image", label: t("Tu foto"), type: "image" }],
    session: () => ["LanguageModel", {
      expectedInputs: [{ type: "text", languages: ["es", "en"] }, { type: "image" }],
      expectedOutputs: [{ type: "text", languages: [loadConfig().outputLanguage] }],
    }],
    custom: true, // flujo propio (runDescriber): texto alternativo + descripción
  },
  transcriber: {
    fields: [{ id: "audio", label: t("Tu audio"), type: "audio" }],
    session: () => ["LanguageModel", {
      expectedInputs: [{ type: "text", languages: ["es", "en"] }, { type: "audio" }],
      expectedOutputs: [{ type: "text", languages: ["es", "en"] }],
    }],
    custom: true, // flujo propio (runTranscriber): solo con la IA del navegador, por trozos
  },
  detector: {
    fields: [{ id: "text", label: t("Pega un texto"), type: "textarea", value: "Bonjour tout le monde, comment allez-vous ?" }],
    session: () => ["LanguageDetector", {}],
    async run({ text }, ctx, session) {
      const results = await session.detect(text, { signal: ctx.signal });
      ctx.showLanguages(results.map((r) => ({ code: r.detectedLanguage, pct: r.confidence * 100 })));
    },
  },
};

// ---------- Tapar datos personales ----------
// mode: "browser" (IA del navegador), "server" (programa local) o "basic" (solo reglas fijas).
async function runAnonymizer(example, { text, also = "" }, ctx, mode) {
  ctx.state(t("Buscando datos personales…"));
  const extras = Object.fromEntries(also.split(",").filter(Boolean).map((k) => [k, true]));
  let entities = Anonymizer.rules(text, extras);
  const aiOpts = { special: !!extras.special };
  // Lo que encuentran las reglas se ve al instante; la IA añade después nombres y lugares.
  if (mode !== "basic") showAnonymized(text, entities, ctx, "searching", aiOpts);
  const progress = (i, n) => ctx.state(n > 1 ? t("Buscando nombres: parte {i} de {n}…", { i: Math.min(i + 1, n), n }) : t("Buscando nombres…"));
  if (mode === "browser") {
    const [name, options] = example.session();
    const ai = await Sessions.run(name, options, ctx, (session) =>
      Anonymizer.detectWithAI(text, (prompt, schema) => Sessions.promptJSON(session, prompt, schema, ctx.signal), progress, aiOpts),
    );
    entities = entities.concat(ai);
  } else if (mode === "server") {
    const cfg = loadConfig();
    const h = await LocalAI.health(cfg.baseUrl, cfg.model, cfg.timeoutSec * 1000);
    if (h.state !== "available") throw Object.assign(new Error(h.message ?? t("El servidor local no está disponible.")), { state: h.state });
    const ask = async (prompt, schema) => {
      let out = "";
      const shape = `{${Object.keys(schema.properties).map((k) => `"${k}":[]`).join(",")}}`;
      await LocalAI.chat({ baseUrl: cfg.baseUrl, model: h.model, temperature: 0, signal: ctx.signal, onToken: (t) => (out += t),
        messages: [{ role: "system", content: `Responde solo con JSON: ${shape}` }, { role: "user", content: prompt }] });
      try {
        return JSON.parse(out.match(/\{[\s\S]*\}/)?.[0] ?? "{}");
      } catch {
        return {};
      }
    };
    entities = entities.concat(await Anonymizer.detectWithAI(text, ask, progress, aiOpts));
  }
  showAnonymized(text, entities, ctx, mode, aiOpts);
}

// Resultado: texto con etiquetas, lista de lo tapado (se puede destapar) y caja para volver a poner los datos.
function showAnonymized(text, entities, ctx, mode, aiOpts = {}) {
  const skip = new Set();
  const panel = document.createElement("div");
  panel.className = "anon-panel";

  const view = (masked) => {
    const div = document.createElement("div");
    div.className = "anon-text";
    for (const part of masked.split(/(\{\{[\p{Lu}\p{Lo}]+ \d+\}\})/u)) {
      if (/^\{\{[\p{Lu}\p{Lo}]+ \d+\}\}$/u.test(part)) div.append(Object.assign(document.createElement("mark"), { className: "anon-tag", textContent: part }));
      else if (part) div.append(part);
    }
    return div;
  };

  let items = [];
  const render = () => {
    const r = Anonymizer.mask(text, entities, skip);
    items = r.items;
    ctx.showCustom(view(r.masked), r.masked);
    return r;
  };
  const first = render();

  // Lista de datos encontrados
  const listCard = document.createElement("section");
  listCard.className = "card";
  const h = document.createElement("h3");
  h.textContent = first.items.length ? t("Datos tapados ({n})", { n: first.items.length }) : t("No hemos encontrado datos personales");
  const hint = document.createElement("p");
  hint.className = "muted small";
  hint.textContent = first.items.length ? t("Desmarca lo que no quieras tapar.") : t("Revisa el texto por si acaso antes de compartirlo.");
  listCard.append(h, hint);
  if (mode === "searching") {
    const note = document.createElement("p");
    note.className = "muted small";
    note.textContent = aiOpts.special
      ? t("Buscando también nombres, organizaciones, lugares y datos delicados con la IA…")
      : t("Buscando también nombres, organizaciones y lugares con la IA…");
    listCard.append(note);
  }
  if (mode === "basic") {
    const note = document.createElement("p");
    note.className = "notice";
    note.textContent = aiOpts.special
      ? t("Modo básico: tapamos correos, teléfonos, documentos, cuentas, tarjetas, matrículas, direcciones IP y más. Los nombres, lugares y datos de salud necesitan la IA (mira Configuración).")
      : t("Modo básico: tapamos correos, teléfonos, documentos, cuentas, tarjetas, matrículas, direcciones IP y más. Para tapar también nombres y lugares hace falta la IA (mira Configuración).");
    listCard.append(note);
  }
  if (first.items.length) {
    const ul = document.createElement("ul");
    ul.className = "anon-list";
    for (const item of first.items) {
      const li = document.createElement("li");
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = true;
      box.addEventListener("change", () => {
        if (box.checked) skip.delete(item.value);
        else skip.add(item.value);
        render();
      });
      const info = document.createElement("span");
      info.className = "anon-info";
      const meta = document.createElement("span");
      meta.className = "anon-meta";
      meta.append(Object.assign(document.createElement("mark"), { className: "anon-tag", textContent: item.label }), ` ${Anonymizer.TYPE_NAME[item.type]}`);
      info.append(Object.assign(document.createElement("span"), { className: "anon-value", textContent: item.value }), meta);
      label.append(box, info);
      li.append(label);
      ul.append(li);
    }
    listCard.append(ul);
  }

  // Volver a poner los datos en la respuesta de la otra IA (en memoria: nada se guarda)
  const back = document.createElement("section");
  back.className = "card anon-restore";
  const bh = document.createElement("h3");
  bh.textContent = t("¿Ya tienes la respuesta de la otra IA?");
  const bp = document.createElement("p");
  bp.className = "muted small";
  bp.textContent = t("Pégala aquí y volvemos a poner los datos reales. No se guarda nada: al cerrar la página desaparece.");
  const area = document.createElement("textarea");
  area.id = "restore-in";
  area.setAttribute("aria-label", t("Respuesta de la otra IA"));
  area.placeholder = t("Pega aquí la respuesta…");
  const out = document.createElement("div");
  out.className = "output anon-text";
  out.hidden = true;
  out.setAttribute("aria-live", "polite");
  const row = document.createElement("div");
  row.className = "btn-row";
  const go = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-primary btn-sm", textContent: t("Volver a poner los datos") });
  const copy = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-secondary btn-sm", textContent: t("Copiar"), hidden: true });
  copy.setAttribute("aria-live", "polite"); // aria-live: el lector anuncia "Copiado ✓" al cambiar el texto
  go.addEventListener("click", () => {
    out.textContent = Anonymizer.restore(area.value, items);
    out.hidden = copy.hidden = !area.value.trim();
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(out.textContent);
      copy.textContent = t("Copiado ✓");
    } catch {
      copy.textContent = t("No se pudo copiar");
    }
    setTimeout(() => (copy.textContent = t("Copiar")), 1800);
  });
  row.append(go, copy);
  back.append(bh, bp, area, row, out);

  panel.append(listCard, back);
  ctx.extra(panel);
}

// ---------- Describir una foto ----------
// La foto se reduce en el navegador (máx. 1024 px) antes de dársela al modelo: va más rápido y nunca sale del equipo.
async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  return canvas;
}

// Campo de foto: elegir, arrastrar o pegar. La imagen preparada queda en input.prepared (un <canvas>).
function buildImageField(f) {
  const wrap = document.createElement("div");
  wrap.className = "field image-field";
  const title = document.createElement("span");
  title.className = "field-title";
  title.id = `${f.id}-label`;
  title.textContent = f.label;
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.id = f.id;
  input.className = "sr-only";
  input.setAttribute("aria-describedby", `${f.id}-error`);
  const drop = document.createElement("label");
  drop.className = "drop";
  drop.htmlFor = f.id;
  drop.append(Icons.el("download", "drop-icon"), Object.assign(document.createElement("strong"), { textContent: t("Elige una foto o arrástrala aquí") }),
    Object.assign(document.createElement("span"), { className: "muted small", textContent: t("También puedes pegarla con Ctrl+V. No sale de tu equipo.") }));
  const preview = document.createElement("img");
  preview.className = "drop-preview";
  preview.alt = t("Foto elegida");
  preview.hidden = true;
  const error = document.createElement("span");
  error.className = "field-error";
  error.id = `${f.id}-error`;
  error.setAttribute("aria-live", "polite");

  async function use(file) {
    if (!file || !file.type.startsWith("image/")) {
      error.textContent = t("Eso no parece una imagen. Prueba con una foto JPG o PNG.");
      return;
    }
    try {
      input.prepared = await prepareImage(file);
      preview.src = input.prepared.toDataURL("image/jpeg", 0.8);
      preview.hidden = false;
      drop.querySelector("strong").textContent = t("Cambiar foto");
      error.textContent = "";
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      error.textContent = t("No pudimos abrir esa imagen. Prueba con otra.");
    }
  }
  input.addEventListener("change", (e) => e.isTrusted && use(input.files[0]));
  for (const type of ["dragover", "dragenter"]) drop.addEventListener(type, (e) => (e.preventDefault(), drop.classList.add("is-over")));
  for (const type of ["dragleave", "drop"]) drop.addEventListener(type, () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => (e.preventDefault(), use(e.dataTransfer.files[0])));
  document.addEventListener("paste", (e) => {
    const file = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith("image/"));
    if (file) use(file);
  });
  wrap.append(title, input, drop, preview, error);
  return wrap;
}

async function runDescriber(example, ctx, mode) {
  const canvas = $("image").prepared;
  const lang = langLabel(loadConfig().outputLanguage);
  const ALT = `Escribe el texto alternativo de esta imagen para una web: una sola frase, de menos de 125 caracteres, en ${lang}. Sin comillas ni introducción.`;
  const DESC = `Ahora describe la imagen con detalle para alguien que no puede verla: qué aparece, colores, ambiente y cualquier texto visible. En ${lang}, en 3 a 6 frases.`;

  // Resultado propio: dos bloques que se rellenan según llega el texto
  const node = document.createElement("div");
  node.className = "describe";
  const block = (title) => {
    const sec = document.createElement("div");
    sec.className = "describe-block";
    const h = Object.assign(document.createElement("h3"), { textContent: title });
    const p = Object.assign(document.createElement("p"), { className: "describe-text" });
    const copy = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-secondary btn-sm", textContent: t("Copiar"), hidden: true });
  copy.setAttribute("aria-live", "polite"); // aria-live: el lector anuncia "Copiado ✓" al cambiar el texto
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(p.textContent);
        copy.textContent = t("Copiado ✓");
      } catch {
        copy.textContent = t("No se pudo copiar");
      }
      setTimeout(() => (copy.textContent = t("Copiar")), 1800);
    });
    const head = document.createElement("div");
    head.className = "describe-head";
    head.append(h, copy);
    sec.append(head, p);
    return { sec, p, copy };
  };
  const alt = block(t("Texto alternativo"));
  const desc = block(t("Descripción"));
  node.append(alt.sec, desc.sec);
  const update = () => ctx.showCustom(node, `**${t("Texto alternativo")}:** ${alt.p.textContent}\n\n**${t("Descripción")}:** ${desc.p.textContent}`);
  update();

  if (mode === "server") {
    const cfg = loadConfig();
    const h = await LocalAI.health(cfg.baseUrl, cfg.model, cfg.timeoutSec * 1000);
    if (h.state !== "available") throw Object.assign(new Error(h.message ?? t("El servidor local no está disponible.")), { state: h.state });
    const image = { type: "image_url", image_url: { url: canvas.toDataURL("image/jpeg", 0.85) } };
    const ask = (text, target) => LocalAI.chat({ baseUrl: cfg.baseUrl, model: h.model, signal: ctx.signal,
      messages: [{ role: "user", content: [{ type: "text", text }, image] }], onToken: (t) => ((target.p.textContent += t), update()) });
    ctx.state(t("Mirando la foto…"));
    await ask(ALT, alt);
    alt.copy.hidden = false;
    ctx.state(t("Describiendo…"));
    await ask(DESC.replace("Ahora d", "D"), desc);
    desc.copy.hidden = false;
    return;
  }

  const [name, options] = example.session();
  await Sessions.run(name, options, ctx, async (session) => {
    ctx.state(t("Mirando la foto…"));
    const t0 = performance.now();
    alt.p.textContent = (await session.prompt([{ role: "user", content: [{ type: "text", value: ALT }, { type: "image", value: canvas }] }], { signal: ctx.signal })).trim();
    console.info(`[IA] texto alternativo en ${Math.round(performance.now() - t0)} ms`);
    alt.copy.hidden = false;
    update();
    ctx.state(t("Describiendo…"));
    for await (const chunk of session.promptStreaming(DESC, { signal: ctx.signal })) {
      desc.p.textContent += chunk;
      update();
    }
    desc.copy.hidden = false;
  });
}

// ---------- Transcribir audio ----------
// El audio se prepara en el navegador: se pasa a un canal a 16 kHz (lo que necesita una voz) y se corta en
// trozos de 30 s, porque la IA del navegador solo escucha un rato de una vez. Nunca sale del equipo.
const AUDIO_RATE = 16000;
const AUDIO_PIECE_S = 30;
const AUDIO_MAX_MIN = 15;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

async function prepareAudio(blob) {
  const data = await blob.arrayBuffer();
  // decodeAudioData convierte al ritmo del contexto (16 kHz); después se mezclan los canales en uno.
  const decoded = await new OfflineAudioContext(1, 1, AUDIO_RATE).decodeAudioData(data);
  const mono = new Float32Array(decoded.length);
  for (let c = 0; c < decoded.numberOfChannels; c++) {
    const ch = decoded.getChannelData(c);
    for (let i = 0; i < ch.length; i++) mono[i] += ch[i] / decoded.numberOfChannels;
  }
  return { samples: mono, seconds: decoded.length / AUDIO_RATE };
}

/** Trozos de AUDIO_PIECE_S segundos, como AudioBuffer (lo que admite la Prompt API). */
function audioPieces({ samples }) {
  const size = AUDIO_PIECE_S * AUDIO_RATE;
  const pieces = [];
  for (let start = 0; start < samples.length; start += size) {
    const part = samples.subarray(start, Math.min(start + size, samples.length));
    if (part.length < AUDIO_RATE / 2 && pieces.length) break; // menos de medio segundo al final: nada que oír
    const buffer = new AudioBuffer({ length: part.length, numberOfChannels: 1, sampleRate: AUDIO_RATE });
    buffer.copyToChannel(part, 0);
    pieces.push(buffer);
  }
  return pieces;
}

// Campo de audio: grabar con el micrófono, elegir un archivo o arrastrarlo. El audio preparado queda en
// input.prepared ({ samples, seconds }). El valor del campo se queda vacío: en el historial se ve la transcripción.
function buildAudioField(f) {
  const wrap = document.createElement("div");
  wrap.className = "field image-field audio-field";
  const title = document.createElement("span");
  title.className = "field-title";
  title.id = `${f.id}-label`;
  title.textContent = f.label;
  const holder = Object.assign(document.createElement("input"), { type: "hidden", id: f.id });

  const rec = Object.assign(document.createElement("button"), { type: "button", className: "btn btn-secondary rec-btn" });
  const recLabel = document.createElement("span");
  const setRecLabel = (text) => (recLabel.textContent = text);
  rec.append(Icons.el("mic", "rec-icon"), recLabel);
  setRecLabel(t("Grabar con el micrófono"));

  const input = Object.assign(document.createElement("input"), { type: "file", accept: "audio/*", id: `${f.id}-file`, className: "sr-only" });
  input.setAttribute("aria-describedby", `${f.id}-error`);
  const drop = document.createElement("label");
  drop.className = "drop";
  drop.htmlFor = input.id;
  drop.append(Icons.el("download", "drop-icon"), Object.assign(document.createElement("strong"), { textContent: t("Elige un audio o arrástralo aquí") }),
    Object.assign(document.createElement("span"), { className: "muted small", textContent: t("Hasta {n} minutos. No sale de tu equipo.", { n: AUDIO_MAX_MIN }) }));

  const player = Object.assign(document.createElement("audio"), { controls: true, hidden: true, className: "audio-preview" });
  player.setAttribute("aria-label", f.label);
  const status = Object.assign(document.createElement("span"), { className: "muted small" });
  status.setAttribute("aria-live", "polite");
  const error = Object.assign(document.createElement("span"), { className: "field-error", id: `${f.id}-error` });
  error.setAttribute("aria-live", "polite");

  let url = null;
  async function use(blob) {
    if (!blob || !(blob.type.startsWith("audio/") || blob.type.startsWith("video/"))) {
      error.textContent = t("Eso no parece un audio. Prueba con un archivo MP3, WAV, M4A u OGG.");
      return;
    }
    try {
      const audio = await prepareAudio(blob);
      if (audio.seconds > AUDIO_MAX_MIN * 60) {
        error.textContent = t("El audio dura más de {n} minutos. Córtalo o elige uno más corto.", { n: AUDIO_MAX_MIN });
        return;
      }
      holder.prepared = audio;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      player.src = url;
      player.hidden = false;
      drop.querySelector("strong").textContent = t("Cambiar audio");
      error.textContent = "";
      status.textContent = t("Audio listo: {time}.", { time: clock(audio.seconds) });
      holder.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {
      error.textContent = t("No pudimos abrir ese audio. Prueba con otro.");
    }
  }
  input.addEventListener("change", () => use(input.files[0]));
  for (const type of ["dragover", "dragenter"]) drop.addEventListener(type, (e) => (e.preventDefault(), drop.classList.add("is-over")));
  for (const type of ["dragleave", "drop"]) drop.addEventListener(type, () => drop.classList.remove("is-over"));
  drop.addEventListener("drop", (e) => (e.preventDefault(), use(e.dataTransfer.files[0])));

  // Grabar: el micrófono solo se abre al pulsar y se cierra al parar. La grabación se queda en memoria.
  let recorder = null;
  let timer = 0;
  rec.addEventListener("click", async () => {
    if (recorder) return recorder.stop();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      error.textContent = t("Tu navegador no deja grabar aquí. Sube un archivo de audio.");
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      error.textContent = err?.name === "NotFoundError"
        ? t("No encontramos ningún micrófono. Conecta uno o sube un archivo.")
        : t("No nos dejaste usar el micrófono. Permítelo en el candado de la barra de direcciones o sube un archivo.");
      return;
    }
    const parts = [];
    const started = Date.now();
    recorder = new MediaRecorder(stream);
    recorder.addEventListener("dataavailable", (e) => e.data.size && parts.push(e.data));
    recorder.addEventListener("stop", () => {
      clearInterval(timer);
      stream.getTracks().forEach((tr) => tr.stop());
      const type = recorder.mimeType || "audio/webm";
      recorder = null;
      rec.classList.remove("is-recording");
      rec.setAttribute("aria-pressed", "false");
      setRecLabel(t("Grabar con el micrófono"));
      use(new Blob(parts, { type }));
    });
    recorder.start();
    error.textContent = "";
    rec.classList.add("is-recording");
    rec.setAttribute("aria-pressed", "true");
    status.textContent = t("Grabando…");
    const tick = () => {
      const s = (Date.now() - started) / 1000;
      setRecLabel(t("Parar la grabación ({time})", { time: clock(s) }));
      if (s >= AUDIO_MAX_MIN * 60) recorder?.stop();
    };
    tick();
    timer = setInterval(tick, 1000);
  });
  addEventListener("pagehide", () => recorder?.stop());

  const or = Object.assign(document.createElement("span"), { className: "muted small audio-or", textContent: t("o") });
  wrap.append(title, rec, or, input, drop, player, status, error, holder);
  return wrap;
}

async function runTranscriber(example, ctx) {
  const pieces = audioPieces($("audio").prepared);
  const PROMPT = "Transcribe este audio palabra por palabra, en el idioma en que se habla. Escribe solo lo que se dice, con puntuación, sin comentarios ni introducción. Si no se oye a nadie hablar, no escribas nada.";
  const [name, options] = example.session();
  let wrote = false;
  for (let i = 0; i < pieces.length; i++) {
    // Cada trozo va en una copia limpia de la sesión: así la conversación no crece y no se llena la memoria.
    await Sessions.run(name, options, ctx, async (session) => {
      ctx.state(pieces.length > 1 ? t("Escuchando: parte {i} de {n}…", { i: i + 1, n: pieces.length }) : t("Escuchando…"));
      let first = true;
      const content = [{ type: "text", value: PROMPT }, { type: "audio", value: pieces[i] }];
      for await (const chunk of session.promptStreaming([{ role: "user", content }], { signal: ctx.signal })) {
        const text = first ? chunk.trimStart() : chunk;
        if (!text) continue;
        if (first && wrote) ctx.append(" "); // los trozos se unen con un espacio: el corte puede caer a mitad de frase
        first = false;
        wrote = true;
        ctx.append(text);
      }
    });
  }
  if (!wrote) ctx.set(t("No hemos oído a nadie hablar en este audio."));
}

/** Ejecuta la herramienta con la IA del navegador, usando la sesión precalentada si la hay. */
function runBrowserTool(example, values, ctx) {
  const [name, options] = example.session(values);
  const BUSY = { LanguageModel: t("Generando…"), Summarizer: t("Resumiendo…"), Writer: t("Escribiendo…"), Rewriter: t("Reescribiendo…"), Translator: t("Traduciendo…"), LanguageDetector: t("Detectando…") };
  return Sessions.run(name, options, ctx, (session) => {
    ctx.state(BUSY[name] ?? t("Generando…"));
    return example.run(values, ctx, session);
  });
}

const formatPct = (n) => `${n.toLocaleString(I18N.locale, { maximumFractionDigits: 1 })} %`;
// Los nombres de idioma van en minúscula dentro de una frase solo en español ("está en francés").
const inSentence = (s) => (I18N.lang === "es" ? s.toLocaleLowerCase("es") : s);

// Líneas que devuelve el programa local → [{ code, pct }]. Admite "it (italiano): 91.9%",
// "italiano (it): 91,9 %" o "Italiano: 91.9%" (en ese caso busca el idioma por su nombre).
function parseLanguageLines(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    const pct = line.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (!pct) continue;
    const CODE = "[a-z]{2,3}(?:-[a-z]{2,4})?";
    let code = line.match(new RegExp(`\\(\\s*(${CODE})\\s*\\)`, "i"))?.[1] ?? line.match(new RegExp(`^\\W*(${CODE})\\b(?!\\w)`, "i"))?.[1];
    if (!code) {
      const word = line.match(/^\W*([^\s:(]+)/)?.[1]?.toLocaleLowerCase(I18N.locale);
      code = TRANSLATION_LANGS.find((c) => languageNames(c)[0].toLocaleLowerCase(I18N.locale) === word);
    }
    if (code) rows.push({ code: code.toLowerCase(), pct: Number(pct[1].replace(",", ".")) });
  }
  return rows.sort((x, y) => y.pct - x.pct);
}

// Barras de porcentaje: el idioma más probable arriba y destacado.
function languageBars(rows) {
  const wrap = document.createElement("div");
  wrap.className = "lang-bars";
  const top = document.createElement("p");
  top.className = "lang-bars-top";
  top.append(t("Parece que está en "), Object.assign(document.createElement("strong"), { textContent: inSentence(languageNames(rows[0].code)[0]) }));
  const ul = document.createElement("ul");
  ul.className = "lang-bars-list";
  rows.forEach((r, i) => {
    const [name, native] = languageNames(r.code);
    const li = document.createElement("li");
    li.className = i === 0 ? "lang-bar is-top" : "lang-bar";
    const head = document.createElement("div");
    head.className = "lang-bar-head";
    const label = document.createElement("span");
    label.className = "lang-bar-name";
    label.append(Object.assign(document.createElement("strong"), { textContent: name }));
    if (native.toLowerCase() !== name.toLowerCase()) label.append(Object.assign(document.createElement("span"), { className: "muted small", textContent: native, lang: code }));
    const pct = document.createElement("span");
    pct.className = "lang-bar-pct";
    pct.textContent = formatPct(r.pct);
    head.append(label, pct);
    const track = document.createElement("div");
    track.className = "lang-bar-track";
    track.setAttribute("role", "img");
    track.setAttribute("aria-label", `${name}: ${formatPct(r.pct)}`);
    const fill = document.createElement("div");
    fill.className = "lang-bar-fill";
    fill.style.width = `${Math.max(2, Math.min(100, r.pct))}%`;
    track.append(fill);
    li.append(head, track);
    ul.append(li);
  });
  wrap.append(top, ul);
  return wrap;
}

// Botones segmentados (p. ej. Corto / Medio / Largo). La elección va en un <input hidden> con el id
// del campo. Empieza con el valor por defecto de Preferencias (f.pref) y el cambio vale solo para esta vez.
function buildSegmented(f) {
  const wrap = document.createElement("div");
  wrap.className = "field";
  const label = document.createElement("span");
  label.className = "field-title";
  label.id = `${f.id}-label`;
  label.textContent = f.label;
  const input = document.createElement("input");
  input.type = "hidden";
  input.id = f.id;
  input.value = loadConfig()[f.pref] ?? f.options[1][0];
  const group = document.createElement("div");
  group.className = "segmented segmented-full";
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-labelledby", label.id);
  const help = document.createElement("span");
  help.className = "field-help";
  const sync = () => {
    for (const b of group.children) b.setAttribute("aria-checked", String(b.dataset.value === input.value));
    help.textContent = f.options.find(([v]) => v === input.value)?.[2] ?? "";
  };
  for (const [value, text] of f.options) {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.dataset.value = value;
    b.textContent = text;
    b.addEventListener("click", () => {
      input.value = value;
      sync();
    });
    group.append(b);
  }
  input.addEventListener("change", sync); // al restaurar una respuesta guardada
  sync();
  wrap.append(label, group, help, input);
  return wrap;
}

// Traductor: si el idioma elegido no está descargado, lo ofrece en el momento.
function setupPairNote(form) {
  if (usesServer()) return;
  const note = document.createElement("div");
  note.className = "pair-note";
  note.setAttribute("aria-live", "polite");
  form.querySelector(".lang-pair").after(note);
  const name = (code) => inSentence(languageNames(code)[0]);

  const check = async () => {
    const pair = { sourceLanguage: $("source").value, targetLanguage: $("target").value };
    note.replaceChildren();
    note.hidden = true;
    if (pair.sourceLanguage === pair.targetLanguage) {
      note.hidden = false;
      note.textContent = t("Elige dos idiomas distintos.");
      return;
    }
    const { state } = await checkAvailability({ global: "Translator", args: [pair] }, loadConfig().timeoutSec * 1000);
    if (state === "available") return;
    note.hidden = false;
    if (state !== "downloadable" && state !== "downloading") {
      note.textContent = t("Tu navegador no puede traducir del {from} al {to}. Prueba con otro idioma.", { from: name(pair.sourceLanguage), to: name(pair.targetLanguage) });
      return;
    }
    const text = document.createElement("p");
    text.textContent = t("Para traducir del {from} al {to} hay que descargar este idioma una vez. Ocupa poco y luego funciona sin internet.", { from: name(pair.sourceLanguage), to: name(pair.targetLanguage) });
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary btn-sm";
    btn.textContent = t("Descargar ahora");
    const bar = document.createElement("progress");
    bar.max = 1;
    bar.value = 0;
    bar.hidden = true;
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      bar.hidden = false;
      try {
        const tr = await BrowserAI.get("Translator").create({
          ...pair,
          monitor: (m) => m.addEventListener("downloadprogress", (e) => {
            bar.value = e.loaded;
            btn.textContent = t("Descargando: {n}%", { n: Math.round(e.loaded * 100) });
          }),
        });
        tr.destroy?.();
        note.replaceChildren(Object.assign(document.createElement("p"), { className: "ok-text", textContent: t("✓ Listo: ya puedes traducir al {to}.", { to: name(pair.targetLanguage) }) }));
      } catch (err) {
        note.replaceChildren(Help.card(Help.forError(err, { tool: t("Traducir texto") }), 3));
      }
    });
    note.append(text, btn, bar);
  };
  $("source").addEventListener("change", check);
  $("target").addEventListener("change", check);
  form.querySelector(".swap")?.addEventListener("click", check);
  check();
}

// Campo del formulario. Las áreas de texto llevan contador y botón para vaciarlas.
// Casillas de opciones (p. ej. "Tapar también"). La elección va en un <input hidden> con el id del campo,
// como lista separada por comas ("secrets,urls").
function buildChecks(f) {
  const set = document.createElement("fieldset");
  set.className = "field check-group";
  const legend = document.createElement("legend");
  legend.className = "field-title";
  legend.textContent = f.label;
  const input = document.createElement("input");
  input.type = "hidden";
  input.id = f.id;
  const boxes = [];
  const sync = () => (input.value = boxes.filter((b) => b.checked).map((b) => b.value).join(","));
  set.append(legend);
  for (const [value, text, help, checked] of f.options) {
    const label = document.createElement("label");
    label.className = "check-option";
    const box = Object.assign(document.createElement("input"), { type: "checkbox", value, checked });
    box.addEventListener("change", sync);
    boxes.push(box);
    const words = document.createElement("span");
    words.append(Object.assign(document.createElement("span"), { className: "check-text", textContent: text }),
      Object.assign(document.createElement("span"), { className: "field-help", textContent: help }));
    label.append(box, words);
    set.append(label);
  }
  // Al restaurar desde el historial (no aplica aquí, pero por coherencia)
  input.addEventListener("change", () => boxes.forEach((b) => (b.checked = input.value.split(",").includes(b.value))));
  sync();
  set.append(input);
  return set;
}

function buildField(f) {
  if (f.type === "segmented") return buildSegmented(f);
  if (f.type === "checks") return buildChecks(f);
  if (f.type === "image") return buildImageField(f);
  if (f.type === "audio") return buildAudioField(f);
  const label = document.createElement("label");
  label.className = "field";
  label.append(f.label);
  let input;
  if (f.type === "select") {
    input = document.createElement("select");
    for (const [value, text] of f.options) {
      const o = document.createElement("option");
      o.value = value;
      o.textContent = text;
      input.append(o);
    }
    const preferred = f.pref ? loadConfig()[f.pref] : undefined;
    input.value = preferred ?? f.value ?? f.options[0][0];
    if (!input.value) input.value = f.options[0][0];
    input.id = f.id;
    label.append(input);
    return label;
  }

  input = document.createElement("textarea");
  input.value = f.value ?? "";
  input.id = f.id;
  input.placeholder = t("Escribe o pega aquí tu texto…");
  const count = document.createElement("span");
  count.className = "field-count";
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "btn btn-link btn-sm";
  clear.textContent = t("Vaciar");
  const hint = document.createElement("span");
  hint.className = "field-error";
  hint.id = `${f.id}-error`;
  hint.setAttribute("aria-live", "polite");
  const update = () => {
    const words = input.value.trim() ? input.value.trim().split(/\s+/).length : 0;
    count.textContent = words === 1 ? t("1 palabra") : t("{n} palabras", { n: words });
    clear.hidden = !input.value;
    if (input.value.trim()) {
      hint.textContent = "";
      input.removeAttribute("aria-invalid");
    }
  };
  clear.addEventListener("click", () => {
    input.value = "";
    update();
    input.focus();
  });
  input.addEventListener("input", update);
  input.setAttribute("aria-describedby", hint.id);
  update();
  const meta = document.createElement("span");
  meta.className = "field-meta";
  meta.append(count, clear);
  // El contador, "Vaciar" y el error van fuera de la etiqueta: si no, el lector de pantalla los lee como
  // parte del nombre del campo y lo repite al escribir.
  const wrap = document.createElement("div");
  wrap.className = "field";
  label.className = "";
  label.htmlFor = f.id;
  wrap.append(label, input, meta, hint);
  return wrap;
}

// Historial de la herramienta: lista discreta con "Ver más" (de 5 en 5, sin paginación).
function setupHistory(tool, onOpen) {
  const STEP = 5;
  const section = document.createElement("section");
  section.className = "history";
  section.hidden = true;
  section.setAttribute("aria-labelledby", "history-title");
  const title = document.createElement("h2");
  title.id = "history-title";
  title.className = "history-title";
  title.append(Icons.el("clock", "history-icon"), t("Tus respuestas anteriores"));
  const list = document.createElement("ul");
  list.className = "history-list";
  const more = document.createElement("button");
  more.type = "button";
  more.className = "history-more";
  section.append(title, list, more);
  document.getElementById("run-error").after(section);

  let entries = [];
  let shown = STEP;

  const preview = (entry) => {
    const first = Object.values(entry.values).find((v) => typeof v === "string" && v.trim() && !/^C:\\fakepath/.test(v)) ?? entry.output;
    const line = first.replace(/[*_#`>]+/g, "").replace(/\s+/g, " ").trim(); // sin marcas de Markdown
    return line.length > 90 ? `${line.slice(0, 90)}…` : line;
  };

  function item(entry, i) {
    const li = document.createElement("li");
    li.className = "history-item";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "history-open";
    const text = document.createElement("span");
    text.className = "history-text";
    text.textContent = preview(entry);
    const when = document.createElement("span");
    when.className = "history-when";
    when.textContent = AnswerHistory.ago(entry.createdAt);
    open.append(text, when);
    open.addEventListener("click", () => onOpen(entry));
    const del = document.createElement("button");
    del.type = "button";
    del.className = "history-remove";
    del.setAttribute("aria-label", t("Quitar de la lista: {text}", { text: preview(entry) }));
    del.title = t("Quitar de la lista");
    del.append(Icons.el("x"));
    del.addEventListener("click", async () => {
      await AnswerHistory.remove(entry.id);
      refresh();
    });
    li.append(open, del);
    return li;
  }

  function render() {
    section.hidden = !entries.length;
    list.replaceChildren(...entries.slice(0, shown).map(item));
    const rest = entries.length - shown;
    more.hidden = rest <= 0;
    more.textContent = t("Ver más ({n})", { n: rest });
  }

  more.addEventListener("click", () => {
    const from = shown;
    shown += STEP;
    render();
    list.children[from]?.querySelector(".history-open").focus({ preventScroll: true }); // el teclado sigue donde estaba
  });

  async function refresh() {
    entries = await AnswerHistory.list(tool);
    shown = Math.max(STEP, Math.min(shown, entries.length));
    render();
  }
  refresh();
  return { refresh };
}

// En el traductor: botón para intercambiar los idiomas.
function swapButton() {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "swap";
  b.append(Icons.el("swap"));
  b.title = t("Intercambiar idiomas");
  b.setAttribute("aria-label", t("Intercambiar idiomas"));
  b.addEventListener("click", () => {
    const s = $("source");
    const tg = $("target");
    [s.value, tg.value] = [tg.value, s.value];
  });
  return b;
}

const STATES_USABLE = new Set(["available", "downloadable", "downloading", "basic"]);

async function init() {
  const id = new URLSearchParams(location.search).get("api");
  const api = APIS.find((a) => a.id === id);
  const example = EXAMPLES[id];
  const output = $("output");
  const state = $("state");
  const result = $("result");
  const runError = $("run-error");

  if (!api || !example) {
    $("title").textContent = t("Herramienta no encontrada");
    $("desc").textContent = t("Vuelve al inicio y elige una herramienta.");
    $("form").hidden = true;
    return;
  }

  document.title = `${displayName(api)} · On-Device AI`;
  $("title").textContent = displayName(api);
  $("desc").textContent = api.desc;
  $("tool-icon").replaceWith(toolIcon(api, 64));

  // Formulario
  const form = $("form");
  const fields = example.fields.map((f) => buildField(f));
  if (id === "translator") {
    const row = document.createElement("div");
    row.className = "lang-pair";
    row.append(fields[1], swapButton(), fields[2]);
    form.append(fields[0], row);
  } else form.append(...fields);
  const button = document.createElement("button");
  button.type = "submit";
  button.className = "btn btn-primary btn-lg";
  button.textContent = api.action;
  form.append(button);

  // ¿Se puede usar? Mientras se comprueba, un hueco con "Comprobando…" en lugar del formulario: así no
  // aparece un formulario que luego se sustituye por la explicación (salto de la página).
  form.hidden = true;
  const checking = document.createElement("div");
  checking.className = "card skeleton";
  checking.setAttribute("role", "status");
  checking.setAttribute("aria-busy", "true");
  const sr = document.createElement("span");
  sr.className = "sr-only";
  sr.textContent = t("Comprobando si la herramienta está lista…");
  checking.append(sr);
  for (const kind of ["label", "box", "short", "button"]) {
    const line = document.createElement("span");
    line.className = `skeleton-line ${kind}`;
    line.setAttribute("aria-hidden", "true");
    checking.append(line);
  }
  $("problem").append(checking);
  const check = await checkTask(api, loadConfig().timeoutSec * 1000);
  checking.remove();
  if (!STATES_USABLE.has(check.state)) {
    $("problem").append(Help.card(Help.forState(check.state, { tool: displayName(api), message: check.message, browserOnly: api.browserOnly })));
    return;
  }
  form.hidden = false;
  if ("requestIdleCallback" in window) requestIdleCallback(() => Markdown.load());
  else setTimeout(() => Markdown.load(), 1500);
  // Precalentar: con el modelo ya descargado, la sesión se prepara mientras la persona escribe.
  // Si cambia una opción (tono, longitud, idiomas…), se prepara la sesión con las nuevas opciones.
  // Las herramientas browserOnly (Transcribir) siempre usan la IA del navegador, aunque se haya elegido un programa.
  const onServer = usesServer() && !api.browserOnly;
  if (!onServer && check.state === "available") {
    const current = () => Object.fromEntries(example.fields.map((f) => [f.id, $(f.id).value]));
    const warm = () => Sessions.warm(...example.session(current()));
    (window.requestIdleCallback ?? setTimeout)(warm);
    let timer;
    form.addEventListener("change", () => {
      clearTimeout(timer);
      timer = setTimeout(warm, 400);
    });
    form.addEventListener("click", (e) => e.target.closest(".segmented, .swap") && (clearTimeout(timer), (timer = setTimeout(warm, 400))));
  }
  // Programa del equipo (Ollama): el modelo se carga en memoria mientras la persona escribe.
  if (onServer && check.state === "available") LocalAI.preload(loadConfig().baseUrl, check.model);
  if (id === "translator") setupPairNote(form); // en Traducir, el aviso del par de idiomas sustituye al genérico
  else if (check.state === "basic") {
    const note = $("first-time");
    note.hidden = false;
    note.textContent = t("Funciona en modo básico: tapa correos, teléfonos, DNI, cuentas y tarjetas. Para los nombres hace falta la IA.");
  } else if (check.state !== "available") {
    const note = $("first-time");
    note.hidden = false;
    note.textContent = t("La primera vez se descargará el modelo de IA (unos minutos). Después funciona sin internet.");
  }

  // Enlace "Cancelar": va justo debajo del resultado y se queda pegado al borde inferior de la pantalla
  // mientras el texto crece, para poder pararlo sin hacer scroll. También se cancela con Escape.
  const stopBtn = document.createElement("button");
  stopBtn.type = "button";
  stopBtn.className = "btn btn-link btn-cancel";
  stopBtn.textContent = t("Cancelar");
  const stopBar = document.createElement("div");
  stopBar.className = "stop-bar";
  stopBar.hidden = true;
  stopBar.append(stopBtn);
  result.after(stopBar);
  const extra = document.createElement("div"); // contenido propio de algunas herramientas, bajo el resultado
  stopBar.after(extra);
  let controller = null;
  const stop = () => controller?.abort();
  stopBtn.addEventListener("click", stop);
  document.addEventListener("keydown", (e) => e.key === "Escape" && controller && stop());

  // El progreso ("Pensando…", "Descargando el modelo: 40%") vive dentro del botón, con un spinner y
  // puntos animados. La zona #state queda solo para lectores de pantalla.
  state.classList.add("sr-only");
  let busyLabel = null;
  const setBusy = (on) => {
    stopBar.hidden = !on;
    button.disabled = on;
    button.classList.toggle("is-loading", on);
    if (on) {
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      busyLabel = document.createElement("span");
      busyLabel.className = "btn-dots";
      busyLabel.textContent = t("Pensando");
      button.setAttribute("aria-busy", "true");
      button.replaceChildren(spinner, busyLabel);
    } else {
      busyLabel = null;
      button.removeAttribute("aria-busy");
      button.textContent = api.action;
    }
  };

  // El texto en bruto (Markdown) se guarda aparte: se pinta con formato y "Copiar" copia el original.
  let raw = "";
  let frame = 0;
  let custom = false; // true cuando el resultado es un componente propio (barras de porcentaje) y no Markdown
  const paint = () => {
    frame = 0;
    if (custom) return;
    output.innerHTML = Markdown.render(raw); // seguro: markdown-it con html:false (ver markdown.js)
  };
  const schedule = () => frame || (frame = requestAnimationFrame(paint));
  Markdown.load().then(() => raw && paint()); // si el texto llegó antes que la librería, se repinta con formato

  const ctx = {
    get signal() {
      return controller?.signal;
    },
    state: (msg) => {
      state.textContent = msg;
      if (busyLabel && msg) {
        busyLabel.textContent = msg.replace(/…$/, "");
        busyLabel.classList.toggle("btn-dots", !msg.includes("%")); // con porcentaje no hacen falta los puntos
      }
    },
    set: (t) => {
      raw = t;
      paint();
    },
    // Muestra los idiomas detectados como barras de porcentaje. "Copiar" copia el texto plano.
    showLanguages: (rows) => {
      const shown = rows.filter((r) => r.pct >= 0.5).slice(0, 5);
      const list = shown.length ? shown : rows.slice(0, 1);
      raw = list.map((r) => `${languageNames(r.code)[0]}: ${formatPct(r.pct)}`).join("\n");
      custom = true;
      lastRows = list;
      result.hidden = false;
      output.replaceChildren(languageBars(list));
    },
    // Escribe en streaming y anota cuánto tardó la primera palabra (para medir la mejora).
    async stream(chunks) {
      const t0 = performance.now();
      let first = true;
      for await (const chunk of chunks) {
        if (first) {
          console.info(`[IA] primera palabra en ${Math.round(performance.now() - t0)} ms`);
          first = false;
        }
        ctx.append(chunk);
      }
    },
    // Resultado propio (no Markdown): node se muestra tal cual y "Copiar" copia text.
    showCustom: (node, text) => {
      raw = text;
      custom = true;
      result.hidden = false;
      output.replaceChildren(node);
    },
    extra: (node) => extra.replaceChildren(node),
    append: (t) => {
      result.hidden = false;
      raw += t;
      schedule();
    },
    monitor: (m) =>
      m.addEventListener("downloadprogress", (e) => ctx.state(t("Descargando el modelo: {n}%", { n: Math.round(e.loaded * 100) }))),
  };
  const origSet = ctx.set;
  ctx.set = (t) => {
    result.hidden = false;
    origSet(t);
  };
  let lastRows = null; // filas de la última detección de idioma (para el historial)
  const resetResult = () => {
    lastRows = null;
    custom = false;
    raw = "";
    cancelAnimationFrame(frame);
    frame = 0;
    output.replaceChildren();
    extra.replaceChildren();
    result.hidden = true;
  };

  if (id === "describer") $("copy").hidden = true; // cada bloque (texto alternativo y descripción) tiene su "Copiar"
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(raw);
      $("copy").textContent = t("Copiado ✓");
    } catch {
      $("copy").textContent = t("No se pudo copiar");
    }
    setTimeout(() => ($("copy").textContent = t("Copiar")), 1800);
  });

  const stoppedNote = (hasText) => {
    const p = document.createElement("p");
    p.className = "stopped-note";
    p.append(Icons.el("stop", "stop-icon"), hasText ? t("Lo detuviste. Te dejamos el texto que se alcanzó a escribir.") : t("Lo detuviste antes de que hubiera respuesta."));
    return p;
  };

  // Respuestas anteriores: segundo plano, debajo de todo. Al pulsar una, vuelve a su formulario y resultado.
  const history = api.noHistory ? { refresh() {} } : setupHistory(id, (entry) => {
    if (controller) return; // no se cambia nada mientras la IA trabaja
    for (const [fid, value] of Object.entries(entry.values)) {
      const el = $(fid);
      if (!el) continue;
      el.value = value;
      el.dispatchEvent(new Event("input"));
      el.dispatchEvent(new Event("change"));
    }
    resetResult();
    runError.replaceChildren();
    if (entry.rows) ctx.showLanguages(entry.rows);
    else ctx.set(entry.output);
    const note = document.createElement("p");
    note.className = "stopped-note";
    note.append(Icons.el("clock", "stop-icon"), t("Respuesta guardada. {when}.", { when: AnswerHistory.ago(entry.createdAt) }));
    runError.append(note);
    result.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    // Validación amable: el campo principal no puede estar vacío.
    if (example.fields[0].type === "image") {
      if (!$("image").prepared) {
        $("image-error").textContent = t("Elige una foto primero.");
        $("image").focus();
        return;
      }
    } else if (example.fields[0].type === "audio") {
      if (!$("audio").prepared) {
        $("audio-error").textContent = t("Graba o elige un audio primero.");
        form.querySelector(".rec-btn").focus();
        return;
      }
    } else if (!$("text").value.trim()) {
      const text = $("text");
      text.setAttribute("aria-invalid", "true");
      $("text-error").textContent = t("Escribe algo primero.");
      text.focus();
      return;
    }
    resetResult();
    runError.replaceChildren();
    const values = Object.fromEntries(example.fields.map((f) => [f.id, $(f.id).value]));
    controller = new AbortController();
    setBusy(true);
    stopBtn.focus({ preventScroll: true }); // el botón principal queda desactivado: el foco pasa a "Cancelar"
    ctx.state(t("Pensando…"));
    try {
      if (id === "transcriber") await runTranscriber(example, ctx);
      else if (id === "describer") await runDescriber(example, ctx, usesServer() ? "server" : "browser");
      else if (example.custom) await runAnonymizer(example, values, ctx, check.state === "basic" ? "basic" : usesServer() ? "server" : "browser");
      else if (usesServer()) {
        await runLocalTask(id, values, ctx, ctx.signal);
        if (id === "detector") {
          // El programa local contesta con texto: si se entiende, se muestra con barras.
          const rows = parseLanguageLines(raw);
          if (rows.length) ctx.showLanguages(rows);
        }
      }
      else await runBrowserTool(example, values, ctx);
      ctx.state(raw ? t("Respuesta lista ✓") : ""); // se anuncia al terminar (el texto en streaming no se lee a trozos)
      paint(); // pinta el texto completo al terminar
      result.hidden = !raw;
      result.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
      if (raw && !api.noHistory && (await AnswerHistory.add({ tool: id, values, output: raw, rows: lastRows }))) history.refresh();
    } catch (err) {
      ctx.state("");
      if (err?.name === "AbortError" || controller?.signal.aborted) {
        // Detenido a propósito: no es un error. Se conserva lo que ya estaba escrito.
        paint();
        result.hidden = !raw;
        runError.append(stoppedNote(Boolean(raw)));
      } else {
        console.error(err);
        runError.append(Help.card(Help.forError(err, { tool: displayName(api) })));
      }
    } finally {
      controller = null;
      setBusy(false);
      button.focus({ preventScroll: true });
    }
  });
}

init();
