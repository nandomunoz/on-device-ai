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
  const SERVER_ACTION = { label: "Usar un programa de mi equipo", href: "settings.html#h-provider" };
  const SETTINGS_ACTION = { label: "Abrir Configuración", href: "settings.html" };

  function forState(state, { tool = "esta herramienta", message } = {}) {
    const env = BrowserAI.detect();
    const t = `“${tool}”`;
    switch (state) {
      case "missing":
        return {
          tone: "bad",
          icon: "puzzle",
          title: `Tu navegador aún no tiene ${t}`,
          text: `${env.browser} todavía no incluye esta herramienta. La IA dentro del navegador es nueva y no todos la tienen.`,
          steps: [
            "Abre esta página en Chrome o Edge, en un ordenador, y actualízalo.",
            { text: "O usa un programa gratuito en tu equipo (por ejemplo, Ollama). Funciona con cualquier navegador.", action: SERVER_ACTION },
          ],
          tech: message,
        };
      case "unavailable":
        return {
          tone: "bad",
          icon: "laptop",
          title: `Tu equipo no puede usar ${t}`,
          text: "El navegador tiene la herramienta, pero dice que este equipo no cumple los requisitos: espacio en disco, memoria o tarjeta gráfica.",
          steps: [
            "Libera espacio en el disco: hacen falta unos 22 GB libres.",
            "Cierra otros programas y recarga la página.",
            { text: "O usa un programa en tu equipo, que pide menos.", action: SERVER_ACTION },
          ],
          tech: message,
        };
      case "timeout":
        return {
          tone: "bad",
          icon: "⏳",
          title: "El navegador no responde",
          text: "Le pedimos la herramienta y no contestó a tiempo. Suele pasar en navegadores que van dentro de otras apps, como el de VS Code.",
          steps: [
            "Abre la página en Chrome o Edge normal, no dentro de otra app.",
            "Recarga la página.",
            { text: "Si tu equipo va lento, dale más tiempo en Opciones avanzadas.", action: SETTINGS_ACTION },
          ],
          tech: message,
        };
      case "offline":
        return {
          tone: "bad",
          icon: "plug",
          title: "No encontramos tu programa de IA",
          text: "La página no consigue hablar con el programa de tu equipo. Puede que esté cerrado o que la dirección no sea la correcta.",
          steps: [
            "Abre Ollama (o LM Studio) en tu equipo y espera unos segundos.",
            { text: "Comprueba qué programa usas en Configuración.", action: SETTINGS_ACTION },
            { text: "Si abriste esta web desde internet, tu programa debe permitirlo. En Ollama, con Mac o Linux:", code: `OLLAMA_ORIGINS=${location.origin} ollama serve` },
            { text: "En Windows: crea la variable de entorno OLLAMA_ORIGINS con este valor y vuelve a abrir Ollama:", code: location.origin },
          ],
          tech: message,
        };
      case "no-model":
        return {
          tone: "warn",
          icon: "package",
          title: "A tu programa le falta un modelo",
          text: "El programa funciona, pero todavía no tiene ninguna IA instalada.",
          steps: [{ text: "Instala una escribiendo esto en la terminal (ocupa unos 2 GB):", code: "ollama pull llama3.2" }, "Vuelve aquí y recarga la página."],
          tech: message,
        };
      case "downloadable":
      case "downloading":
        return {
          tone: "warn",
          icon: "download",
          title: "Falta descargar el modelo",
          text: "Se descarga una sola vez y puede tardar unos minutos. Después funciona sin internet.",
          steps: ["Pulsa el botón de la herramienta para empezar.", "Deja esta pestaña abierta hasta que termine."],
          tech: message,
        };
      default:
        return {
          tone: "bad",
          icon: "alert",
          title: `No pudimos comprobar ${t}`,
          text: "Algo salió mal al preguntar al navegador por esta herramienta.",
          steps: ["Recarga la página.", "Si sigue igual, actualiza el navegador."],
          tech: message,
        };
    }
  }

  function forError(err, { tool = "esta herramienta" } = {}) {
    const tech = `${err?.name ?? "Error"}: ${err?.message ?? err}`;
    const msg = String(err?.message ?? "");
    switch (err?.name) {
      case "QuotaExceededError":
        return {
          tone: "warn",
          icon: "scissors",
          title: "El texto es demasiado largo",
          text: "La IA de tu equipo solo puede leer una cantidad limitada de texto de una vez.",
          steps: ["Divide el texto en partes más cortas y usa la herramienta con cada una."],
          tech,
        };
      case "NotSupportedError":
        return {
          tone: "warn",
          icon: "globe",
          title: "Esta opción no está disponible",
          text: "La IA de tu navegador no admite algo de lo que elegiste, normalmente el idioma.",
          steps: ["Prueba con otro idioma u otra opción.", { text: "Cambia el idioma de las respuestas a español o inglés.", action: SETTINGS_ACTION }],
          tech,
        };
      case "NotAllowedError":
        return {
          tone: "warn",
          icon: "lock",
          title: "El navegador no dejó usar la IA",
          text: "Por seguridad, la primera vez hay que pulsar el botón. También puede estar bloqueada por tu empresa o colegio.",
          steps: ["Pulsa el botón otra vez.", "Si usas un equipo del trabajo o del colegio, puede que no esté permitido."],
          tech,
        };
      case "AbortError":
        return { tone: "warn", icon: "ban", title: "Se canceló", text: "La tarea se detuvo antes de terminar.", steps: ["Vuelve a pulsar el botón."], tech };
      case "NetworkError":
        return {
          tone: "bad",
          icon: "wifi",
          title: "La descarga se cortó",
          text: "Para bajar el modelo hace falta internet, aunque luego funciona sin conexión.",
          steps: ["Comprueba tu conexión y vuelve a intentarlo.", "Mejor con wifi: el modelo pesa varios GB."],
          tech,
        };
      default:
        if (err?.name === "TypeError" || /fetch|conectar/i.test(msg)) return { ...forState("offline", { tool }), help: helpForState("offline"), tech };
        if (/no está instalado|not found|model/i.test(msg)) return { ...forState("no-model", { tool }), help: helpForState("no-model"), tech };
        return {
          tone: "bad",
          icon: "alert",
          title: "Algo salió mal",
          text: `No pudimos terminar “${tool}”. No es culpa tuya.`,
          steps: ["Vuelve a intentarlo.", "Si sigue fallando, recarga la página."],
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
      box.append(el("p", "problem-steps-title", "Qué puedes hacer"));
      const ol = el("ol", "problem-steps");
      for (const step of problem.steps) {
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
      const more = el("a", "problem-more", "Ver más ayuda");
      more.href = `ayuda.html#${problem.help}`;
      box.append(more);
    }

    if (problem.tech) {
      const d = el("details", "problem-tech");
      d.append(el("summary", "", "Detalles técnicos"), el("code", "", problem.tech));
      box.append(d);
    }
    return box;
  }

  function open(problem) {
    Dialog.open({ tag: "Cómo solucionarlo", title: problem.title, body: card(problem, 3, { bare: true }) });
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
