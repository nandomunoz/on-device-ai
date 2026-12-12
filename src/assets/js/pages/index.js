// Portada: rejilla de herramientas. Cada tarjeta muestra si se puede usar; si no,
// se ve apagada y al pulsarla explica cómo activarla (Help.open).
const LABELS = {
  available: t("Lista"),
  downloadable: t("Falta descargar"),
  downloading: t("Descargando…"),
  unavailable: t("No disponible"),
  missing: t("No incluida"),
  error: t("Error"),
  timeout: t("Sin respuesta"),
  offline: t("Sin conexión"),
  "no-model": t("Sin modelo"),
  pending: t("Comprobando…"),
  basic: t("Modo básico"),
};

// Se puede abrir la herramienta: lista, o lista tras descargar el modelo dentro de ella.
const USABLE = new Set(["available", "downloadable", "downloading", "basic"]);

const TIMEOUT_MS = loadConfig().timeoutSec * 1000;

function renderFilters() {
  const box = document.getElementById("filters");
  const buttons = CATEGORIES.map(([id, text]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pill";
    b.textContent = text;
    b.setAttribute("aria-pressed", String(id === "all"));
    b.addEventListener("click", () => {
      const cards = [...document.querySelectorAll("#tools > li")];
      Transition.run(
        () => {
          for (const other of buttons) other.setAttribute("aria-pressed", String(other === b));
          for (const card of cards) card.hidden = id !== "all" && !card.dataset.cats.split(" ").includes(id);
        },
        { names: cards }, // cada tarjeta se mueve a su nuevo sitio en vez de saltar
      );
    });
    return b;
  });
  box.replaceChildren(...buttons); // sustituye al esqueleto del HTML
}

function toolCard(api) {
  const li = document.createElement("li");
  li.dataset.cats = api.cats.join(" ");
  const a = document.createElement("a");
  a.className = "tool-card";
  a.href = `example.html?api=${api.id}`;
  const title = document.createElement("h2");
  title.textContent = displayName(api);
  const desc = document.createElement("p");
  desc.textContent = api.desc;
  const badge = document.createElement("span");
  badge.className = "badge pending";
  badge.textContent = LABELS.pending;
  // Fila de estado con altura fija: la etiqueta y "Cómo activarla" aparecen aquí sin mover la tarjeta.
  const status = document.createElement("div");
  status.className = "card-status";
  status.append(badge);
  a.append(toolIcon(api), title, desc, status);
  li.append(a);
  return { li, a, badge };
}

// La tarjeta se ve apagada y, en lugar de abrir la herramienta, explica cómo activarla.
function disableCard(a, api, result) {
  a.classList.add("is-disabled");
  const fix = document.createElement("span");
  fix.className = "fix-link";
  const arrow = document.createElement("span");
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = I18N.dir === "rtl" ? " ←" : " →";
  fix.append(t("Cómo activarla"), arrow);
  a.querySelector(".card-status").append(fix);
  a.addEventListener("click", (e) => {
    e.preventDefault();
    Help.open(Help.forState(result.state, { tool: displayName(api), message: result.message, browserOnly: api.browserOnly }));
  });
}

function showBanner(level, text, problem) {
  const box = document.getElementById("summary");
  box.hidden = false;
  box.className = `summary ${level}`;
  const p = document.createElement("span");
  p.textContent = text;
  box.replaceChildren(p);
  if (problem) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn btn-secondary btn-sm";
    b.textContent = t("Cómo arreglarlo");
    b.addEventListener("click", () => Help.open(problem));
    box.append(b);
  }
}

async function main() {
  renderFilters();

  const list = document.getElementById("tools");
  list.replaceChildren(); // fuera el esqueleto del HTML
  const cards = APIS.map((api) => {
    const c = toolCard(api);
    list.append(c.li);
    return c;
  });

  const results = await Promise.all(
    APIS.map(async (api, i) => {
      const result = await checkTask(api, TIMEOUT_MS);
      const { a, badge } = cards[i];
      if (result.state === "available") badge.remove();
      else {
        badge.className = `badge ${result.state}`;
        badge.textContent = LABELS[result.state] ?? result.state;
      }
      if (!USABLE.has(result.state)) disableCard(a, api, result);
      return result;
    }),
  );

  // El aviso siempre ocupa su sitio (así nada salta al terminar la comprobación) y dice el estado.
  const states = results.map((r) => r.state);
  const ready = states.filter((s) => s === "available").length;
  if (ready === states.length) {
    showBanner("ok", t("Todo listo: puedes usar las {n} herramientas.", { n: states.length }), null);
    return;
  }

  if (usesServer()) {
    // El aviso habla del programa: las herramientas que solo van con el navegador (browserOnly) no cuentan.
    const i = results.findIndex((r, k) => !APIS[k].browserOnly);
    if (results[i].state === "available") {
      // El programa va bien: lo que falte es de las herramientas de solo navegador, y su tarjeta lo explica.
      showBanner("partial", t("Todo listo: puedes usar las {n} herramientas.", { n: ready }), null);
      return;
    }
    const problem = Help.forState(states[i], { message: results[i].message });
    showBanner(states[i] === "no-model" ? "partial" : "fail", problem.title, problem);
    return;
  }
  const fixable = states.filter((s) => s === "downloadable" || s === "downloading").length;
  const firstBlocked = results.findIndex((r) => !USABLE.has(r.state));
  const blockedProblem = firstBlocked >= 0 ? Help.forState(results[firstBlocked].state, { tool: displayName(APIS[firstBlocked]), message: results[firstBlocked].message }) : null;

  if (ready > 0 || fixable > 0) {
    const parts = [];
    if (ready) parts.push(ready === 1 ? t("1 lista") : t("{n} listas", { n: ready }));
    if (fixable) parts.push(fixable === 1 ? t("1 solo necesita descargar su modelo") : t("{n} solo necesitan descargar su modelo", { n: fixable }));
    const joined = parts.length === 2 ? t("{a} y {b}", { a: parts[0], b: parts[1] }) : parts[0];
    showBanner("partial", t("De {total} herramientas: {parts}. Toca las apagadas para ver cómo activarlas.", { total: states.length, parts: joined }), null);
  } else {
    showBanner("fail", t("Tu navegador todavía no incluye IA integrada."), blockedProblem);
  }
}

main();
