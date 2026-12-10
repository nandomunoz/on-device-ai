# On-Device AI

> Guía de diseño y normas para contribuir: [AGENTS.md](AGENTS.md).

Herramientas de IA que funcionan **dentro del navegador**: preguntar, resumir, escribir, mejorar textos, traducir y detectar idioma. La interfaz está en inglés (por defecto), español y árabe (de derecha a izquierda); cómo traducir textos nuevos, en [AGENTS.md](AGENTS.md). Es una PWA en HTML, CSS y JavaScript puros, una sola librería copiada en el proyecto (markdown-it, para dar formato a las respuestas) y sin paso de build, lista para publicarse en GitHub Pages.

## Proveedores

- **IA integrada en el navegador (por defecto).** `providers/browser.js` detecta qué API ofrece el navegador y la adapta a una interfaz común: la API estándar (`LanguageModel`, `Summarizer`, `Translator`…; hoy Chrome y Edge de escritorio) o la antigua `window.ai` de Chrome. Para soportar otro navegador basta con añadir un adaptador.
- **Servidor local (alternativa).** Cualquier servidor compatible con la API de OpenAI (`/v1/models` y `/v1/chat/completions`): Ollama (`http://localhost:11434/v1`), LM Studio (`http://localhost:1234/v1`) o llama.cpp (`http://localhost:8080/v1`). Funciona en cualquier navegador.
  - Inicio rápido con Ollama: `ollama pull llama3.2` y abre la app.
  - Si publicas la app fuera de localhost (por ejemplo en GitHub Pages), permite ese origen en tu servidor: en Ollama, `OLLAMA_ORIGINS=https://<usuario>.github.io ollama serve`.

## Uso

```sh
pnpm start   # sirve src/ en http://localhost:8000
pnpm check   # comprueba la sintaxis de todos los .js
```

La IA integrada necesita un navegador que la incluya (hoy Chrome o Edge de escritorio; [requisitos de Chrome](https://developer.chrome.com/docs/ai/prompt-api)). Con el servidor local sirve cualquier navegador moderno.

## Publicar en GitHub Pages

1. Sube el repositorio a GitHub.
2. En **Settings → Pages**, elige **Source: GitHub Actions**.
3. Cada push a `main` publica `src/` con el workflow `.github/workflows/pages.yml` (usa solo las acciones oficiales de GitHub). La app queda en `https://<usuario>.github.io/<repositorio>/`.

Todas las rutas son relativas, así que funciona tanto en la raíz de un dominio como en el subdirectorio `/<repositorio>/`. `src/404.html` es la página de error.

## Estructura

```
src/                           raíz web (la publica GitHub Pages)
├── index.html                 portada: las herramientas y si puedes usarlas
├── example.html               una herramienta (?api=summarizer…)
├── settings.html              configuración, modelos y almacenamiento
├── ayuda.html                 ayuda: preguntas frecuentes con buscador
├── 404.html                   página de error de GitHub Pages
├── manifest.webmanifest       manifiesto PWA
├── sw.js                      service worker (network-first + caché offline)
├── robots.txt
├── .nojekyll
└── assets/
    ├── css/style.css          estilos
    ├── icons/                 iconos de la app
    └── js/
        ├── i18n.js            idioma de la interfaz (inglés, español, árabe): t(), data-i18n
        ├── i18n/              traducciones: en.js y ar.js (la clave es el texto español)
        ├── components.js      web components: cabecera, barra inferior, pie, idioma, apariencia, instalar
        ├── apis.js            lista de tareas, checkTask() y checkAvailability()
        ├── config.js          preferencias en localStorage
        ├── help.js            catálogo de problemas y cómo mostrarlos
        ├── faq.js             preguntas de la página de ayuda
        ├── nav.js             marca la pestaña activa
        ├── tasks.js           prompts de cada tarea para el servidor local
        ├── providers/
        │   ├── browser.js     adaptador de la IA integrada del navegador
        │   └── local.js       cliente OpenAI-compatible (fetch + streaming SSE)
        └── pages/             un script por página (index, example, settings, ayuda)
```

## Notas

- `sw.js` y `manifest.webmanifest` deben estar en la raíz de `src/` para que el service worker controle todo el sitio.
- Si añades archivos, agrégalos a `SHELL` en `sw.js` y sube la versión de `CACHE`.
- Los scripts son clásicos (no módulos) y comparten globales. En `<head>` van `theme.js`, `i18n.js`, `i18n/*.js` y `components.js`; al final del `<body>`, `apis.js`, `config.js`, `providers/*.js` y `tasks.js` antes que los demás.
