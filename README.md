<div align="center">

# On-Device AI

**Nueve herramientas de IA que funcionan dentro de tu navegador, con el modelo que ya trae Chrome o con Ollama en tu equipo. Ningún texto sale de tu ordenador.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/cover-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="assets/cover-light.png">
  <img alt="Portada de On-Device AI: el titular «Tu IA 100% local: algo lenta, de momento, pero segura», el aviso «De 8 herramientas: 4 solo necesitan descargar su modelo», los filtros Todas, Escribir, Entender e Idiomas, y las tarjetas Preguntar a la IA, Resumir texto y Escribir texto con su estado." src="assets/cover-light.png" width="900">
</picture>

[Abrir la app](https://nandomunoz.com/on-device-ai/) · [Qué es](#qué-es) · [Uso](#uso) · [Instalación](#instalación) · [Cómo funciona](#cómo-funciona) · [Límites](#límites) · [Créditos](#créditos) · [Licencia](#licencia)

[![Publicar en GitHub Pages](https://github.com/nandomunoz/on-device-ai/actions/workflows/pages.yml/badge.svg)](https://github.com/nandomunoz/on-device-ai/actions/workflows/pages.yml)
[![Licencia](https://img.shields.io/github/license/nandomunoz/on-device-ai)](LICENSE)
[![Último commit](https://img.shields.io/github/last-commit/nandomunoz/on-device-ai)](https://github.com/nandomunoz/on-device-ai/commits)
[![Issues](https://img.shields.io/github/issues/nandomunoz/on-device-ai)](https://github.com/nandomunoz/on-device-ai/issues)

</div>

## Qué es

On-Device AI reúne nueve herramientas: preguntar, resumir, escribir, mejorar un texto, traducir, detectar el idioma, tapar datos personales antes de pegarlos en otra IA, describir una foto y pasar un audio a texto. Usan la IA que Chrome y Edge de escritorio ya llevan dentro, a través de las APIs `LanguageModel`, `Summarizer`, `Writer`, `Translator` y compañía. Si tu navegador no la tiene, usan un programa de IA en tu ordenador: Ollama, LM Studio o llama.cpp.

Está pensada para alguien que no sabe qué es un modelo ni una API. Por eso los errores dicen qué hacer en lugar de mostrar el nombre de una excepción, y lo técnico va plegado. Es más lenta que una IA en la nube, y la portada lo dice tal cual: es el precio de que tus textos no viajen a ningún servidor.

La interfaz está en inglés (por defecto), español y árabe, de derecha a izquierda.

## Uso

Abre <https://nandomunoz.com/on-device-ai/> en Chrome o Edge de escritorio. La portada comprueba qué herramientas puedes usar y marca cada una: lista, «Falta descargar» o «No incluida», con un enlace a cómo activarla. La primera descarga del modelo tarda unos minutos, y Chrome solo la hace si tienes unos 22 GB libres en el disco. Después funciona sin conexión.

Con Firefox, Safari o cualquier navegador sin IA integrada, usa Ollama. Como la app publicada vive en otro origen, Ollama tiene que permitirlo:

```bash
ollama pull llama3.2
OLLAMA_ORIGINS=https://nandomunoz.com ollama serve
```

Luego, en Configuración → «¿Dónde funciona tu IA?», elige «En un programa de tu equipo». En Chrome y Edge, el botón de descarga de la cabecera la instala como app.

Las dudas y los errores van a [Issues](https://github.com/nandomunoz/on-device-ai/issues).

## Instalación

No hay dependencias que instalar ni paso de build. Basta un servidor estático apuntando a `src/`:

```bash
git clone https://github.com/nandomunoz/on-device-ai.git
cd on-device-ai
pnpm start    # python3 -m http.server 8000 --directory src
pnpm check    # node --check sobre cada .js de src/
```

`pnpm start` solo envuelve el servidor de Python 3, así que `python3 -m http.server 8000 --directory src` hace lo mismo sin pnpm. `pnpm install` solo hace falta para `pnpm vendor`, que vuelve a copiar markdown-it desde `node_modules`.

Cada push a `main` publica `src/` en GitHub Pages con [`.github/workflows/pages.yml`](.github/workflows/pages.yml). Antes hay que elegir Settings → Pages → Source: GitHub Actions. Todas las rutas son relativas, así que funciona en la raíz de un dominio y en `/<repositorio>/`.

## Cómo funciona

HTML, CSS y JavaScript estándar, con scripts clásicos que comparten globales. Lo único de terceros es markdown-it, copiado en `src/assets/vendor/` para dar formato a las respuestas, con `html: false` para que el texto de la IA no pueda meter código en la página.

- `providers/browser.js` adapta la API estándar o la antigua `window.ai` de Chrome a una interfaz común. Soportar otro navegador es añadir un adaptador.
- `providers/local.js` habla con cualquier servidor compatible con OpenAI (`/v1/models` y `/v1/chat/completions`, con streaming).
- La única petición de red que hace la app, aparte de sus propios archivos, es a ese programa local, y solo si lo configuras.
- El historial de respuestas se guarda en IndexedDB, hasta 50 por herramienta, y nunca sale del dispositivo.
- La cabecera, el pie, el selector de idioma, el botón de apariencia y el de instalar son web components sin Shadow DOM, en `components.js`.
- Los textos se escriben en español en el código y ese texto es la clave de traducción: `t("Resumir")` devuelve «Summarize» o «لخّص». Las traducciones están en `src/assets/js/i18n/`.
- El service worker sirve primero la copia guardada en la web publicada, y siempre la red en `localhost`.

Las normas de lenguaje, accesibilidad y código están en [AGENTS.md](AGENTS.md); el aspecto visual, en [DESIGN.md](DESIGN.md).

## Límites

- La IA integrada solo existe hoy en Chrome y Edge de escritorio. En el móvil no hay, ni en Android ni en iPhone.
- No todas las herramientas vienen en todas las versiones de Chrome. La portada lo marca, pero no lo puede arreglar.
- «Transcribir audio» solo funciona con la IA del navegador: Ollama y los demás programas no entienden audio. Graba o sube hasta 15 minutos, que se transcriben en trozos de 30 segundos; una palabra que caiga justo en el corte puede salir mal.
- Con la IA del navegador, responder en árabe puede no estar disponible todavía. Con Ollama, sí.
- Las traducciones al árabe las hizo una IA y las revisó otra. Ninguna persona que hable árabe las ha leído aún.

## Créditos

Hecho por [Nando Muñoz](https://nandomunoz.com/). El diseño sigue las reglas del sistema de diseño [LUZ](https://luzds.com/) (un botón principal por pantalla, radios de 4 px, colores por variables), con CSS propio. [markdown-it](https://github.com/markdown-it/markdown-it) 15.0.3 es de Vitaly Puzrin y Alex Kocharin.

## Licencia

MIT. Ver [LICENSE](LICENSE). markdown-it, en `src/assets/vendor/`, también es MIT: ver [`markdown-it.LICENSE.txt`](src/assets/vendor/markdown-it.LICENSE.txt).

Este README lo redactó un asistente de IA (luz-readme).
