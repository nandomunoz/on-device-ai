// Cliente mínimo de un servidor local compatible con la API de OpenAI
// (Ollama, LM Studio, llama.cpp server…). Solo usa fetch estándar, sin librerías.
//
// Estados de health(): available | no-model | offline | timeout | error
const LocalAI = (() => {
  const trim = (url) => String(url).trim().replace(/\/+$/, "");

  async function health(baseUrl, model, timeoutMs = 5000) {
    const url = `${trim(baseUrl)}/models`;
    try {
      new URL(url);
    } catch {
      return { state: "error", message: t("La URL «{url}» no es válida.", { url: baseUrl }), models: [] };
    }
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
      if (!res.ok) return { state: "error", message: t("El servidor respondió HTTP {status}.", { status: res.status }), models: [] };
      const json = await res.json();
      const models = (json.data ?? json.models ?? []).map((m) => m.id ?? m.name ?? m.model).filter(Boolean);
      if (!models.length) return { state: "no-model", message: t("El servidor responde, pero no tiene ningún modelo instalado."), models };
      if (model && !models.includes(model)) return { state: "no-model", message: t("El modelo «{model}» no está instalado en el servidor.", { model }), models };
      return { state: "available", models, model: model || models[0] };
    } catch (e) {
      if (e.name === "TimeoutError" || e.name === "AbortError") {
        return { state: "timeout", message: t("El servidor no respondió en {n} segundos.", { n: timeoutMs / 1000 }), models: [] };
      }
      if (e.name === "TypeError") {
        return { state: "offline", message: t("No se pudo conectar con {url}. El servidor está apagado, la URL es incorrecta o bloquea este origen (CORS).", { url: trim(baseUrl) }), models: [] };
      }
      return { state: "error", message: `${e.name}: ${e.message}`, models: [] };
    }
  }

  // Chat con streaming (SSE). Devuelve el texto completo y llama a onToken por cada fragmento.
  async function chat({ baseUrl, model, messages, temperature, topK, signal, onToken }) {
    const body = { model, messages, stream: true };
    if (temperature != null) body.temperature = temperature;
    if (topK != null) body.top_k = topK;
    const res = await fetch(`${trim(baseUrl)}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const token = JSON.parse(data).choices?.[0]?.delta?.content;
        if (token) {
          full += token;
          onToken?.(token);
        }
      }
    }
    return full;
  }

  // Extras opcionales de Ollama (tamaños y modelos cargados). Devuelven null si no es Ollama.
  async function ollama(baseUrl, path, timeoutMs = 4000) {
    try {
      const res = await fetch(`${trim(baseUrl).replace(/\/v1$/, "")}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  }
  const installedModels = (baseUrl) => ollama(baseUrl, "/api/tags").then((j) => j?.models ?? null);
  const runningModels = (baseUrl) => ollama(baseUrl, "/api/ps").then((j) => j?.models ?? null);

  /**
   * Ollama: carga el modelo en memoria antes de usarlo y lo mantiene 30 minutos, para que la primera
   * respuesta no espere a que cargue. En otros programas la petición falla sin más (no hace nada).
   */
  async function preload(baseUrl, model) {
    if (!model) return;
    try {
      await fetch(`${trim(baseUrl).replace(/\/v1$/, "")}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, keep_alive: "30m" }),
        signal: AbortSignal.timeout(60000),
      });
    } catch {}
  }

  return { trim, health, chat, preload, installedModels, runningModels };
})();
