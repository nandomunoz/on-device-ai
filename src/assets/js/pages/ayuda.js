// Página de ayuda: buscador grande al instante (sin IA), filtros por tema, preguntas en tarjetas
// que abren la respuesta en una ventana, y un recuadro "tu caso" que mira el navegador y el
// estado de la IA para responder antes de que pregunten. Cada respuesta tiene su enlace (#id).
const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
};

// ---------- Búsqueda ----------
// Sin tildes y en minúscula: "Móvil" y "movil" son lo mismo.
// En árabe: sin signos vocálicos (se van con \p{M}, también la hamza de أ إ آ ؤ ئ), sin tatweel (ـ),
// y ة → ه, ى → ي, para que "مشكلة" y "مشكله" sean lo mismo. Las letras árabes se conservan.
const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ـ/g, "").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
// Palabras que no ayudan a buscar ("por qué no funciona en mi móvil" → "funciona", "movil"), por idioma.
const STOP_WORDS = {
  es: "a al algo como con de del el en es esta este esto hay la las le lo los me mi mis no o para pero por porque puedo que se si su sus te tengo tu un una y ya yo quiero hacer dice pasa",
  en: "a an and are am be but by can do does for from have how i im in is it its me my no not of on or so the this to want what when where which why will with you your says isn don doesn won",
  ar: "في من على عن الى إلى او أو و ما ماذا لماذا كيف هل لا لم لن هذا هذه ذلك تلك انا أنا انت أنت هو هي مع عند كان يكون اريد أريد ان أن قد كل بعض اي أي لي عندي يقول",
};
const STOP = new Set(norm(STOP_WORDS[I18N.lang] ?? STOP_WORDS.es).split(" "));
// Árabe: el artículo y las letras pegadas delante ("الجوال", "بالمتصفح") se quitan de lo que se busca;
// como se compara por trozos de texto, "جوال" sigue encontrando "الجوال".
const AR_PREFIX = /^(?:وال|بال|فال|كال|لل|ال)(?=\p{L}{2,})/u;

const SYN = new Map();
for (const raw of FAQ_SYNONYMS) {
  const group = raw.map(norm);
  for (const w of group) SYN.set(w, [...new Set([...(SYN.get(w) ?? []), ...group])]);
}

// Distancia de edición limitada: tolera una o dos letras cambiadas ("mivil" → "movil").
function near(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

function tokens(query) {
  return norm(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map((w) => w.replace(AR_PREFIX, ""))
    .filter((w) => w.length > 1 && !STOP.has(w));
}

// Puntuación de una pregunta: cada palabra buscada tiene que aparecer (ella, un sinónimo o algo
// casi igual). Lo que sale en la pregunta cuenta más que lo que sale en la respuesta.
function score(entry, words) {
  let total = 0;
  for (const w of words) {
    const options = SYN.get(w) ?? [w];
    let best = 0;
    for (const o of options) {
      if (entry.qn.includes(o)) best = Math.max(best, 3);
      else if (entry.hay.includes(o)) best = Math.max(best, 1);
    }
    if (!best && w.length >= 4) {
      const max = w.length >= 7 ? 2 : 1;
      const typo = (list) => list.some((x) => near(w, x.slice(0, w.length + max), max) || near(w, x, max));
      if (typo(entry.qWords)) best = 2;
      else if (typo(entry.words)) best = 1;
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

// ---------- Preguntas ----------
function answer(item) {
  const body = el("div", "faq-answer");
  for (const p of item.a.split("\n\n")) body.append(el("p", "", p));
  if (item.steps?.length) {
    const ol = el("ol", "faq-steps");
    for (const step of item.steps) {
      const s = typeof step === "string" ? { text: step } : step;
      const li = el("li");
      li.append(el("span", "", s.text));
      if (s.code) {
        const code = el("div", "cmd");
        const copy = el("button", "btn btn-secondary btn-sm", t("Copiar"));
        copy.setAttribute("aria-live", "polite"); // aria-live: el lector anuncia "Copiado ✓" al cambiar el texto
        copy.type = "button";
        copy.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(s.code);
            copy.textContent = t("Copiado ✓");
          } catch {
            copy.textContent = t("Selecciónalo");
          }
        });
        code.append(el("code", "", s.code), copy);
        li.append(code);
      }
      ol.append(li);
    }
    body.append(ol);
  }
  if (item.actions?.length) {
    const row = el("div", "btn-row");
    item.actions.forEach((act, i) => {
      const a = el("a", i === 0 ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm", act.label);
      a.href = act.href;
      if (/^https?:/.test(act.href)) {
        a.target = "_blank";
        a.rel = "noopener";
        a.append(el("span", "sr-only", " " + t("(se abre en otra pestaña)")));
      }
      row.append(a);
    });
    body.append(row);
  }
  return body;
}

// ---------- Buscar ----------
const entries = FAQ.map((item) => {
  const qn = norm(item.q);
  const hay = norm(`${item.q} ${item.a} ${(item.steps ?? []).map((s) => s.text ?? s).join(" ")} ${item.keys ?? ""}`);
  return { item, qn, hay, qWords: qn.split(/[^\p{L}\p{N}]+/u), words: hay.split(/[^\p{L}\p{N}]+/u) };
});
function search(query) {
  const words = tokens(query);
  if (!words.length) return null;
  const scored = entries.map((e) => ({ e, s: score(e, words) }));
  const top = Math.max(0, ...scored.map((x) => x.s));
  return scored.filter((x) => x.s > 0 && x.s >= top / 2).sort((a, b) => b.s - a.s).map((x) => x.e.item);
}
const topicName = Object.fromEntries(FAQ_TOPICS);
const byId = (id) => FAQ.find((f) => f.id === id);
const firstLine = (item) => item.a.split("\n\n")[0];
const current = () => decodeURIComponent(location.hash.slice(1));
const countText = (n, q) => (n === 1 ? t("1 respuesta para «{q}»", { q }) : t("{n} respuestas para «{q}»", { n, q }));
function questionLink(id) {
  const a = el("a", "", byId(id).q);
  a.href = `#${id}`;
  return a;
}
function onSearch(input, fn) {
  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(fn, 80); });
  input.addEventListener("search", fn);
  input.addEventListener("keydown", (e) => { if (e.key === "Escape" && input.value) { input.value = ""; fn(); } });
}
// ---------- Tarjetas y ventana de respuesta ----------
let topic = "all";
function card(item, showTopic) {
  const a = el("a", "faq-card");
  a.href = `#${item.id}`;
  if (showTopic) a.append(el("span", "tag", topicName[item.topic]));
  a.append(el("strong", "", item.q), el("p", "", firstLine(item)), el("span", "faq-more", t("Leer respuesta →")));
  return a;
}
function block(title, items, showTopic) {
  const s = el("section", "faq-section");
  if (title) s.append(el("h2", "", title));
  const g = el("div", "faq-grid");
  items.forEach((item, i) => {
    const c = card(item, showTopic);
    c.style.setProperty("--i", i);
    g.append(c);
  });
  s.append(g);
  return s;
}
let lastView = "";
function show() {
  const q = $("faq-search").value.trim();
  const found = search(q);
  const out = [];
  $("faq-empty").hidden = true;
  $("faq-status").textContent = "";
  if (found) {
    setTopic("all", false);
    if (found.length) {
      $("faq-status").textContent = countText(found.length, q);
      out.push(block("", found, true));
    } else {
      $("faq-empty").hidden = false;
      $("faq-status").textContent = t("Sin respuestas para «{q}»", { q });
      $("faq-empty-query").textContent = t("«{q}»", { q });
    }
  } else if (topic === "all") {
    out.push(block(t("Lo más preguntado"), FAQ_COMMON.map(byId), true));
    for (const [id, name] of FAQ_TOPICS) out.push(block(name, FAQ.filter((f) => f.topic === id), false));
  } else {
    out.push(block(topicName[topic], FAQ.filter((f) => f.topic === topic), false));
  }
  // Las tarjetas entran animadas al cambiar de vista, no con cada letra que se escribe.
  const view = found ? "search" : topic;
  $("faq-results").classList.toggle("enter", !found && view !== lastView);
  lastView = view;
  $("faq-results").replaceChildren(...out);
}
function setTopic(id, render = true) {
  topic = id;
  for (const b of document.querySelectorAll(".faq-chip")) b.setAttribute("aria-pressed", String(b.dataset.topic === id));
  if (render) {
    $("faq-search").value = "";
    show();
  }
}
function openQuestion(id) {
  const item = byId(id);
  if (!item) return Dialog.close();
  const rel = el("div", "faq-related");
  rel.append(el("h3", "", t("También te puede servir")));
  const ul = el("ul");
  for (const r of FAQ.filter((f) => f.topic === item.topic && f.id !== id).slice(0, 3)) {
    const li = el("li");
    li.append(questionLink(r.id));
    ul.append(li);
  }
  rel.append(ul);
  Dialog.open({
    tag: topicName[item.topic],
    title: item.q,
    body: answer(item),
    foot: rel,
    // Al cerrar, el enlace de la pregunta sale de la barra de direcciones.
    onClose: () => location.hash && history.replaceState(null, "", location.pathname + location.search),
  });
}
function main() {
  const chips = $("faq-chips");
  chips.replaceChildren(); // fuera el esqueleto del HTML
  // El tercer valor de FAQ_TOPICS, si lo hay, es el nombre corto para el botón.
  for (const [id, name, short] of [["all", t("Todas")], ...FAQ_TOPICS]) {
    const b = el("button", "faq-chip", short ?? name);
    b.type = "button";
    b.dataset.topic = id;
    b.addEventListener("click", () => setTopic(id));
    chips.append(b);
  }
  setTopic("all", false);
  for (const id of FAQ_COMMON) {
    const li = el("li");
    li.append(questionLink(id));
    $("faq-common").append(li);
  }
  onSearch($("faq-search"), show);
  addEventListener("hashchange", () => openQuestion(current()));
  show();
  if (location.hash.length > 1) openQuestion(current());
  yourCase();
}

// ---------- Tu caso ----------
const BROWSER_NAMES = { "Google Chrome": "Chrome", "Microsoft Edge": "Edge" };

function showCase(tone, text, id) {
  const box = $("your-case");
  box.className = `your-case ${tone}`;
  const p = el("p", "", text);
  box.replaceChildren(p);
  if (id) {
    const link = questionLink(id);
    link.textContent = t("Ver qué hacer");
    link.className = "your-case-link";
    box.append(link);
  }
  box.hidden = false;
}

async function yourCase() {
  const env = BrowserAI.detect();
  const name = BROWSER_NAMES[env.browser];
  const server = usesServer();
  if (!server && env.mobile) {
    return showCase("warn", t("Estás en un móvil o una tablet. La IA del navegador todavía no funciona en ellos: necesitas un ordenador con Chrome o Edge."), "no-funciona-en-mi-movil");
  }
  if (!server && !name) {
    const what = env.browser === "Navegador desconocido" ? t("un navegador sin IA") : t(env.browser);
    return showCase("warn", t("Estás usando {what}. Para usar la IA necesitas Chrome o Edge en un ordenador.", { what }), "no-funciona-en-mi-navegador");
  }
  // Chrome o Edge de escritorio (o programa local): miramos si la IA está lista, como la portada.
  showCase("checking", server ? t("Comprobando tu programa de IA…") : t("Estás usando {name}. Comprobando si su IA está lista…", { name }));
  const timeout = loadConfig().timeoutSec * 1000;
  const states = (await Promise.all(APIS.map((api) => checkTask(api, timeout, { raw: true }).catch(() => ({ state: "error" }))))).map((r) => r.state);
  const has = (s) => states.includes(s);
  const ready = states.filter((s) => s === "available").length;
  if (ready === states.length) {
    return showCase("ok", server ? t("Todo listo: tu programa de IA puede usar las {ready} herramientas.", { ready }) : t("Todo listo: {name} puede usar las {ready} herramientas.", { name, ready }));
  }
  if (server) {
    if (has("no-model")) return showCase("warn", t("Tu programa de IA está abierto, pero le falta un modelo."), "le-falta-un-modelo");
    if (ready) return showCase("ok", t("Tu programa de IA está listo."));
    return showCase("warn", t("No encontramos tu programa de IA. ¿Está abierto?"), "no-encontramos-tu-programa");
  }
  if (has("downloadable") || has("downloading")) return showCase("warn", t("{name} tiene la IA, pero falta descargar el modelo.", { name }), "falta-descargar-el-modelo");
  if (has("unavailable")) return showCase("warn", t("{name} tiene la IA, pero dice que este ordenador no cumple los requisitos.", { name }), "tu-equipo-no-puede");
  if (has("timeout")) return showCase("warn", t("{name} no responde cuando le preguntamos por la IA.", { name }), "el-navegador-no-responde");
  if (ready) return showCase("ok", t("{name} puede usar {ready} de las {total} herramientas. Las demás llegarán en próximas versiones.", { name, ready, total: states.length }), "unas-si-otras-no");
  return showCase("warn", t("Tu {name} todavía no trae la IA. Prueba a actualizarlo.", { name }), "tengo-chrome-y-no-funciona");
}

main();
