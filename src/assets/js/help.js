// Catálogo de problemas y cómo mostrarlos. Todos los errores de la app pasan por aquí
// para que siempre se expliquen igual: qué pasa, por qué y qué puede hacer la persona.
//
//   Help.forState(state, { tool, message })  problema por el estado de una herramienta
//   Help.forError(error, { tool })           problema por un error al usarla
//   Help.card(problem)                       tarjeta de problema (elemento DOM)
//   Help.open(problem)                       la muestra en un diálogo
//
// problem = { tone: "warn"|"bad", icon (nombre de Icons), title, text, steps: [paso], tech?, help? (id de faq.js) }
// paso    = "texto" | { text, code?, action?: { label, href } }
const Help = (() => {
  const SERVER_ACTION = { label: t("Usar un programa de mi equipo"), href: "settings.html#h-provider" };
  const SETTINGS_ACTION = { label: t("Abrir Configuración"), href: "settings.html" };

  // browserOnly: la herramienta solo funciona con la IA del navegador (Transcribir audio), así que no se
  // ofrece usar un programa del equipo como salida.
  function forState(state, { tool = t("esta herramienta"), message, browserOnly = false } = {}) {
    const p = stateProblem(state, { tool, message });
    if (browserOnly) p.steps = p.steps.filter((s) => s.action !== SERVER_ACTION);
    return p;
  }

  function stateProblem(state, { tool, message }) {
    const env = BrowserAI.detect();
    tool = t(tool); // por si llega el nombre en español (t() deja igual un texto ya traducido)
    const browser = t(env.browser); // "Navegador desconocido"… se traduce; los nombres propios se quedan igual
    switch (state) {
      case "missing":
        return {
          tone: "bad",
          icon: "puzzle",
          title: t("Tu navegador aún no tiene “{tool}”", { tool }),
          text: t("{browser} todavía no incluye esta herramienta. La IA dentro del navegador es nueva y no todos la tienen.", { browser }),
          steps: [
            t("Abre esta página en Chrome o Edge, en un ordenador, y actualízalo."),
            { text: t("O usa un programa gratuito en tu equipo (por ejemplo, Ollama). Funciona con cualquier navegador."), action: SERVER_ACTION },
          ],
          tech: message,
        };
      case "unavailable":
        return {
          tone: "bad",
          icon: "laptop",
          title: t("Tu equipo no puede usar “{tool}”", { tool }),
          text: t("El navegador tiene la herramienta, pero dice que este equipo no cumple los requisitos: espacio en disco, memoria o tarjeta gráfica."),
          steps: [
            t("Libera espacio en el disco: hacen falta unos 22 GB libres."),
            t("Cierra otros programas y recarga la página."),
            { text: t("O usa un programa en tu equipo, que pide menos."), action: SERVER_ACTION },
          ],
          tech: message,
        };
      case "timeout":
        return {
          tone: "bad",
          icon: "⏳",
          title: t("El navegador no responde"),
          text: t("Le pedimos la herramienta y no contestó a tiempo. Suele pasar en navegadores que van dentro de otras apps, como el de VS Code."),
          steps: [
            t("Abre la página en Chrome o Edge normal, no dentro de otra app."),
            t("Recarga la página."),
            { text: t("Si tu equipo va lento, dale más tiempo en Opciones avanzadas."), action: SETTINGS_ACTION },
          ],
          tech: message,
        };
      case "offline":
        return {
          tone: "bad",
          icon: "plug",
          title: t("No encontramos tu programa de IA"),
          text: t("La página no consigue hablar con el programa de tu equipo. Puede que esté cerrado o que la dirección no sea la correcta."),
          steps: [
            t("Abre Ollama (o LM Studio) en tu equipo y espera unos segundos."),
            { text: t("Comprueba qué programa usas en Configuración."), action: SETTINGS_ACTION },
            { text: t("Si abriste esta web desde internet, tu programa debe permitirlo. En Ollama, con Mac o Linux:"), code: `OLLAMA_ORIGINS=${location.origin} ollama serve` },
            { text: t("En Windows: crea la variable de entorno OLLAMA_ORIGINS con este valor y vuelve a abrir Ollama:"), code: location.origin },
          ],
          tech: message,
        };
      case "no-model":
        return {
          tone: "warn",
          icon: "package",
          title: t("A tu programa le falta un modelo"),
          text: t("El programa funciona, pero todavía no tiene ninguna IA instalada."),
          steps: [{ text: t("Instala una escribiendo esto en la terminal (ocupa unos 2 GB):"), code: "ollama pull llama3.2" }, t("Vuelve aquí y recarga la página.")],
          tech: message,
        };
      case "downloadable":
      case "downloading":
        return {
          tone: "warn",
          icon: "download",
          title: t("Falta descargar el modelo"),
          text: t("Se descarga una sola vez y puede tardar unos minutos. Después funciona sin internet."),
          steps: [t("Pulsa el botón de la herramienta para empezar."), t("Deja esta pestaña abierta hasta que termine.")],
          tech: message,
        };
      default:
        return {
          tone: "bad",
          icon: "alert",
          title: t("No pudimos comprobar “{tool}”", { tool }),
          text: t("Algo salió mal al preguntar al navegador por esta herramienta."),
          steps: [t("Recarga la página."), t("Si sigue igual, actualiza el navegador.")],
          tech: message,
        };
    }
  }

  function forError(err, { tool = t("esta herramienta") } = {}) {
    tool = t(tool);
    const tech = `${err?.name ?? "Error"}: ${err?.message ?? err}`;
    const msg = String(err?.message ?? "");
    switch (err?.name) {
      case "QuotaExceededError":
        return {
          tone: "warn",
          icon: "scissors",
          title: t("El texto es demasiado largo"),
          text: t("La IA de tu equipo solo puede leer una cantidad limitada de texto de una vez."),
          steps: [t("Divide el texto en partes más cortas y usa la herramienta con cada una.")],
          tech,
        };
      case "NotSupportedError":
        return {
          tone: "warn",
          icon: "globe",
          title: t("Esta opción no está disponible"),
          text: t("La IA de tu navegador no admite algo de lo que elegiste, normalmente el idioma."),
          steps: [t("Prueba con otro idioma u otra opción."), { text: t("Cambia el idioma de las respuestas a español o inglés."), action: SETTINGS_ACTION }],
          tech,
        };
      case "NotAllowedError":
        return {
          tone: "warn",
          icon: "lock",
          title: t("El navegador no dejó usar la IA"),
          text: t("Por seguridad, la primera vez hay que pulsar el botón. También puede estar bloqueada por tu empresa o colegio."),
          steps: [t("Pulsa el botón otra vez."), t("Si usas un equipo del trabajo o del colegio, puede que no esté permitido.")],
          tech,
        };
      case "AbortError":
        return { tone: "warn", icon: "ban", title: t("Se canceló"), text: t("La tarea se detuvo antes de terminar."), steps: [t("Vuelve a pulsar el botón.")], tech };
      case "NetworkError":
        return {
          tone: "bad",
          icon: "wifi",
          title: t("La descarga se cortó"),
          text: t("Para bajar el modelo hace falta internet, aunque luego funciona sin conexión."),
          steps: [t("Comprueba tu conexión y vuelve a intentarlo."), t("Mejor con wifi: el modelo pesa varios GB.")],
          tech,
        };
      default:
        // err.state lo pone el programa local (LocalAI.health): no depende del idioma del mensaje
        if (err?.name === "TypeError" || err?.state === "offline" || /fetch|conectar/i.test(msg)) return { ...forState("offline", { tool }), help: helpForState("offline"), tech };
        if (err?.state === "no-model" || /no está instalado|not found|model/i.test(msg)) return { ...forState("no-model", { tool }), help: helpForState("no-model"), tech };
        return {
          tone: "bad",
          icon: "alert",
          title: t("Algo salió mal"),
          text: t("No pudimos terminar “{tool}”. No es culpa tuya.", { tool }),
          steps: [t("Vuelve a intentarlo."), t("Si sigue fallando, recarga la página.")],
          tech,
        };
    }
  }

  const el = (tag, className, text) => {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  };

  // bare: dentro de la ventana, sin marco ni título (el título va en la cabecera de la ventana).
  function card(problem, level = 2, { bare = false } = {}) {
    const box = el("div", bare ? "problem problem-bare" : "problem");
    box.dataset.tone = problem.tone;
    box.append(Icons.el(problem.icon, "problem-icon"));
    if (!bare) box.append(el(`h${level}`, "problem-title", problem.title));
    box.append(el("p", "problem-text", problem.text));

    if (problem.steps?.length) {
      box.append(el("p", "problem-steps-title", t("Qué puedes hacer")));
      const ol = el("ol", "problem-steps");
      for (const step of problem.steps) {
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
        if (s.action) {
          const a = el("a", "btn btn-primary btn-sm", s.action.label);
          a.href = s.action.href;
          li.append(a);
        }
        ol.append(li);
      }
      box.append(ol);
    }

    if (problem.help) {
      const more = el("a", "problem-more", t("Ver más ayuda"));
      more.href = `ayuda.html#${problem.help}`;
      box.append(more);
    }

    if (problem.tech) {
      const d = el("details", "problem-tech");
      d.append(el("summary", "", t("Detalles técnicos")), el("code", "", problem.tech));
      box.append(d);
    }
    return box;
  }

  function open(problem) {
    Dialog.open({ tag: t("Cómo solucionarlo"), title: problem.title, body: card(problem, 3, { bare: true }) });
  }

  // Cada problema enlaza a su respuesta en la página de ayuda (ayuda.html#id, ids en faq.js).
  function helpForState(state) {
    if (state === "missing") {
      const env = BrowserAI.detect();
      if (env.mobile) return "no-funciona-en-mi-movil";
      return /Chrome|Edge/.test(env.browser) ? "tengo-chrome-y-no-funciona" : "no-funciona-en-mi-navegador";
    }
    return {
      unavailable: "tu-equipo-no-puede",
      timeout: "el-navegador-no-responde",
      offline: "no-encontramos-tu-programa",
      "no-model": "le-falta-un-modelo",
      downloadable: "falta-descargar-el-modelo",
      downloading: "falta-descargar-el-modelo",
    }[state] ?? "tengo-chrome-y-no-funciona";
  }
  const ERROR_HELP = {
    QuotaExceededError: "texto-demasiado-largo",
    NotSupportedError: "unas-si-otras-no",
    NotAllowedError: "tengo-chrome-y-no-funciona",
    NetworkError: "descarga-cortada",
  };

  return {
    forState: (state, opts) => ({ help: helpForState(state), ...forState(state, opts) }),
    forError: (err, opts) => {
      const p = forError(err, opts);
      if (err?.name === "AbortError") return p;
      return { help: ERROR_HELP[err?.name] ?? (p.help || "no-pasa-nada"), ...p };
    },
    card,
    open,
  };
})();
