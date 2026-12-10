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
const norm = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
// Palabras que no ayudan a buscar ("por qué no funciona en mi móvil" → "funciona", "movil").
const STOP = new Set("a al algo como con de del el en es esta este esto hay la las le lo los me mi mis no o para pero por porque puedo que se si su sus te tengo tu un una y ya yo quiero hacer dice pasa".split(" "));

const SYN = new Map();
for (const group of FAQ_SYNONYMS) for (const w of group) SYN.set(w, [...new Set([...(SYN.get(w) ?? []), ...group])]);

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
  return norm(query).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w));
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
        const copy = el("button", "btn btn-secondary btn-sm", "Copiar");
        copy.setAttribute("aria-live", "polite"); // aria-live: el lector anuncia "Copiado ✓" al cambiar el texto
        copy.type = "button";
        copy.addEventListener("click", async () => {
          try {
            await navigator.clipboard.writeText(s.code);
            copy.textContent = "Copiado ✓";
          } catch {
            copy.textContent = "Selecciónalo";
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
        a.append(el("span", "sr-only", " (se abre en otra pestaña)"));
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
const countText = (n) => (n === 1 ? "1 respuesta" : `${n} respuestas`);
function questionLink(id) {
  const a = el("a", "", byId(id).q);
  a.href = `#${id}`;
  return a;
}
function onSearch(input, fn) {
  let t;
  input.addEventListener("input", () => { clearTimeout(t); t = setTimeout(fn, 80); });
  input.addEventListener("search", fn);
  input.addEventListener("keydown", (e) => { if (e.key === "Escape" && input.value) { input.value = ""; fn(); } });
}
// ---------- Tarjetas y ventana de respuesta ----------
let topic = "all";
function card(item, showTopic) {
  const a = el("a", "faq-card");
  a.href = `#${item.id}`;
  if (showTopic) a.append(el("span", "tag", topicName[item.topic]));
  a.append(el("strong", "", item.q), el("p", "", firstLine(item)), el("span", "faq-more", "Leer respuesta →"));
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
      $("faq-status").textContent = `${countText(found.length)} para «${q}»`;
      out.push(block("", found, true));
    } else {
      $("faq-empty").hidden = false;
      $("faq-status").textContent = `Sin respuestas para «${q}»`;
      $("faq-empty-query").textContent = `«${q}»`;
    }
  } else if (topic === "all") {
    out.push(block("Lo más preguntado", FAQ_COMMON.map(byId), true));
    for (const [t, name] of FAQ_TOPICS) out.push(block(name, FAQ.filter((f) => f.topic === t), false));
  } else {
    out.push(block(topicName[topic], FAQ.filter((f) => f.topic === topic), false));
  }
  // Las tarjetas entran animadas al cambiar de vista, no con cada letra que se escribe.
  const view = found ? "search" : topic;
  $("faq-results").classList.toggle("enter", !found && view !== lastView);
  lastView = view;
  $("faq-results").replaceChildren(...out);
}
function setTopic(t, render = true) {
  topic = t;
  for (const b of document.querySelectorAll(".faq-chip")) b.setAttribute("aria-pressed", String(b.dataset.topic === t));
  if (render) {
    $("faq-search").value = "";
    show();
  }
}
function openQuestion(id) {
  const item = byId(id);
  if (!item) return Dialog.close();
  const rel = el("div", "faq-related");
  rel.append(el("h3", "", "También te puede servir"));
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
  for (const [t, name] of [["all", "Todas"], ...FAQ_TOPICS]) {
    const b = el("button", "faq-chip", name.replace(" (avanzado)", ""));
    b.type = "button";
    b.dataset.topic = t;
    b.addEventListener("click", () => setTopic(t));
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
    link.textContent = "Ver qué hacer";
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
    return showCase("warn", `Estás en un móvil o una tablet. La IA del navegador todavía no funciona en ellos: necesitas un ordenador con Chrome o Edge.`, "no-funciona-en-mi-movil");
  }
  if (!server && !name) {
    const what = env.browser === "Navegador desconocido" ? "un navegador sin IA" : env.browser;
    return showCase("warn", `Estás usando ${what}. Para usar la IA necesitas Chrome o Edge en un ordenador.`, "no-funciona-en-mi-navegador");
  }
  // Chrome o Edge de escritorio (o programa local): miramos si la IA está lista, como la portada.
  showCase("checking", server ? "Comprobando tu programa de IA…" : `Estás usando ${name}. Comprobando si su IA está lista…`);
  const timeout = loadConfig().timeoutSec * 1000;
  const states = (await Promise.all(APIS.map((api) => checkTask(api, timeout, { raw: true }).catch(() => ({ state: "error" }))))).map((r) => r.state);
  const has = (s) => states.includes(s);
  const ready = states.filter((s) => s === "available").length;
  const where = server ? "tu programa de IA" : name;
  if (ready === states.length) return showCase("ok", `Todo listo: ${where} puede usar las ${ready} herramientas.`);
  if (server) {
    if (has("no-model")) return showCase("warn", "Tu programa de IA está abierto, pero le falta un modelo.", "le-falta-un-modelo");
    if (ready) return showCase("ok", `Tu programa de IA está listo.`);
    return showCase("warn", "No encontramos tu programa de IA. ¿Está abierto?", "no-encontramos-tu-programa");
  }
  if (has("downloadable") || has("downloading")) return showCase("warn", `${name} tiene la IA, pero falta descargar el modelo.`, "falta-descargar-el-modelo");
  if (has("unavailable")) return showCase("warn", `${name} tiene la IA, pero dice que este ordenador no cumple los requisitos.`, "tu-equipo-no-puede");
  if (has("timeout")) return showCase("warn", `${name} no responde cuando le preguntamos por la IA.`, "el-navegador-no-responde");
  if (ready) return showCase("ok", `${name} puede usar ${ready} de las ${states.length} herramientas. Las demás llegarán en próximas versiones.`, "unas-si-otras-no");
  return showCase("warn", `Tu ${name} todavía no trae la IA. Prueba a actualizarlo.`, "tengo-chrome-y-no-funciona");
}

main();
