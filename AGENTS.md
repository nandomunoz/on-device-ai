# AGENTS.md · Guía para trabajar en On-Device AI

Este archivo es para cualquier persona o agente de IA que modifique el proyecto. Léelo antes de tocar la interfaz.

El aspecto visual (colores, letra, botones, ventanas, navegación, movimiento) está en [DESIGN.md](DESIGN.md). Léelo antes de tocar el CSS.

## El objetivo

**Una persona de 15 a 65 años tiene que poder usar y entender la app sin ayuda.** Sin saber qué es un modelo, una API o un servidor.

Si dudas entre dos opciones, elige la que entendería tu abuela o tu sobrino a la primera.

## Qué es la app

Herramientas de IA (preguntar, resumir, escribir, mejorar, traducir, detectar idioma, tapar datos personales, describir fotos y transcribir audio) que funcionan **dentro del navegador**, en el propio dispositivo. Nada sale a internet.

- Proveedor por defecto: la IA integrada del navegador. `src/assets/js/providers/browser.js` detecta qué API ofrece el navegador y la adapta. Hoy la ofrecen Chrome y Edge de escritorio; si otro navegador añade la suya, se suma un adaptador.
- Alternativa: un programa de IA en el equipo (Ollama, LM Studio, llama.cpp) con la API compatible con OpenAI (`providers/local.js`).

## Principios de experiencia de usuario

1. **Una acción principal por pantalla.** Un solo botón azul grande con un verbo concreto: "Resumir", "Traducir", "Descargar modelos". Nunca "Ejecutar", "Enviar" o "Aceptar".
2. **Lenguaje de la calle.** Frases cortas (menos de 20 palabras), tú, voz activa. Nada de jerga en la interfaz principal:

   | No escribas | Escribe |
   |---|---|
   | API no presente | Tu navegador todavía no la incluye |
   | Modelo descargable | Falta descargar el modelo |
   | Timeout / sin respuesta | El navegador no responde |
   | Proveedor / endpoint | Dónde funciona tu IA / dirección del programa |
   | Error: NotSupportedError | Esta opción no está disponible (y los detalles, plegados) |

   La jerga técnica solo vive en "Opciones avanzadas" o en "Detalles técnicos", siempre plegados.
3. **Mostrar el estado sin que lo pidan.** El usuario debe saber en todo momento si la herramienta está lista, cargando o bloqueada. Siempre con icono **y** texto, nunca solo color.
4. **Nada de callejones sin salida.** Si algo no se puede usar, se ve desactivado **y** ofrece "Cómo activarla". Cada problema termina en algo que el usuario puede hacer.
5. **Guardar solo.** Las preferencias se guardan al cambiarlas y se confirma con un aviso breve ("Guardado ✓"). No hay botón "Guardar".
6. **Cada opción vive donde se usa.** Si una opción solo afecta a una herramienta (longitud del resumen, idiomas del traductor), va dentro de esa herramienta, no en Configuración. Si necesitas explicar "esto se usa en…", está en el sitio equivocado. Configuración solo guarda lo que afecta a todo (dónde funciona la IA, idioma de las respuestas).
7. **Lo avanzado, plegado.** Lo que el 90 % no necesita va dentro de `<details>` ("Opciones avanzadas").

## Cómo mostrar los errores

Todos los problemas usan el mismo patrón (`src/assets/js/help.js`, `Help.card()` y `Help.open()`):

1. **Icono amable** que da contexto (🔌 sin conexión, 📦 falta un modelo…).
2. **Título que dice qué pasa**, desde el punto de vista de la persona: "Tu navegador aún no tiene esta herramienta".
3. **Una frase de por qué**, sin culpar al usuario.
4. **"Qué puedes hacer"**: pasos numerados, de lo más fácil a lo más difícil, con botón cuando el paso se puede hacer desde la app.
5. **"Detalles técnicos"** plegado, con el mensaje original, para quien quiera reportarlo.

Para añadir un problema nuevo, amplía `Help.forState()` (estado de una herramienta) o `Help.forError()` (error al ejecutarla). No escribas mensajes de error sueltos en otras partes.

Cada problema enlaza con "Ver más ayuda" a su respuesta en la página de ayuda (`ayuda.html#id`). Si añades un problema, añade también su pregunta en `src/assets/js/faq.js` y su id en `helpForState()`/`ERROR_HELP` de `help.js`.

## Página de ayuda

`ayuda.html` reúne las dudas de un usuario básico ("¿qué es Chrome?", "¿por qué no va en mi móvil?"). Arriba, un buscador grande y filtros por tema; debajo, las preguntas en tarjetas (primero las más comunes, `FAQ_COMMON`), y la respuesta se abre en una ventana (`<dialog>`) con preguntas relacionadas. Las preguntas viven en `faq.js` (tema, pregunta, respuesta corta, pasos, botones y palabras extra para el buscador). El buscador es instantáneo y sin IA: ignora tildes, entiende sinónimos (`FAQ_SYNONYMS`) y tolera faltas de una o dos letras. No cambies los `id` de las preguntas: los usan los avisos de error y los enlaces compartidos.

## Mobile first

- Diseña primero para 360 px de ancho y luego amplía con `@media (min-width: …)`.
- Objetivos táctiles de **44 px** mínimo. Texto base de 16 px; nunca menos de 13 px.
- En móvil, la navegación principal es la **barra inferior** (Inicio · Herramientas · Ayuda · Ajustes, al alcance del pulgar) y la acción principal ocupa todo el ancho y se queda a la vista mientras se escribe.
- Comprueba en 360 px, 768 px y 1280 px.

## Accesibilidad (mínimos)

- Contraste AA (4,5:1 en texto normal).
- Todo usable con teclado; foco visible.
- `aria-live` en mensajes que cambian solos (estado, resultados, avisos).
- Respeta `prefers-reduced-motion`.
- Ventanas siempre con `Dialog.open()` (`dialog.js`, `<dialog>` nativo: cierra con Escape y devuelve el foco). No crees otras.

## Normas técnicas

- **Sin paso de build y sin cargar nada de internet.** HTML, CSS y JavaScript estándar. Sin CDNs de terceros: si hace falta una librería, se copia dentro de `src/assets/vendor/` con su licencia (hoy solo **markdown-it**, para dar formato a las respuestas de la IA, con `html:false` para que el texto de la IA no pueda inyectar código). `pnpm vendor` vuelve a copiarla desde `node_modules`.
- Scripts clásicos (no módulos) que comparten globales. Orden de carga: en `<head>`, `theme.js` → `i18n.js` → `i18n/en.js` → `i18n/ar.js` → `components.js`; al final del `<body>`, `apis.js` → `config.js` → `dialog.js` → `providers/*.js` → `tasks.js` → `icons.js` → `transitions.js` → `history.js` → `sessions.js` → `help.js` → script de la página (en la ayuda: `faq.js` → `pages/ayuda.js`). `main()` y equivalentes se llaman al final del archivo.
- **Transiciones con la View Transitions API** (`transitions.js`). Entre páginas las activa el CSS (`@view-transition`); dentro de una página, envuelve el cambio de DOM en `Transition.run(() => …)`. Sin soporte o con `prefers-reduced-motion`, el cambio se aplica sin animación, así que nunca dependas de ella para que algo funcione. No pongas `view-transition-name` fijo a elementos repetidos: los nombres deben ser únicos.
- **Historial de respuestas** (`history.js`, objeto `AnswerHistory`): IndexedDB, solo en el dispositivo, hasta 50 por herramienta. Se muestra al final de cada herramienta en segundo plano (5 a la vez, "Ver más") y se activa o borra desde Configuración → Opciones avanzadas. Nunca se envía a ningún sitio. Si falla el guardado, la app sigue igual.
- **Modo claro, oscuro y contraste alto** (`theme.js`, preferencia `theme` en la configuración: automática, clara, oscura o contraste alto; en automática, si el equipo pide más contraste se usa el contraste alto). Los colores van siempre en variables CSS (`--card`, `--text`, `--surface-2`…); no escribas colores fijos en el CSS, o se verán mal en oscuro. Si cambias una variable, cambia todos sus valores (claro, oscuro —hay dos bloques oscuros que deben coincidir— y contraste alto). Para color de texto con el acento usa `--accent-text`, no `--accent`.
- **Sesiones de la IA del navegador** (`sessions.js`): no llames a `create()` directamente en las herramientas. Usa `Sessions.run()` (reutiliza y, con `LanguageModel`, trabaja sobre `clone()`) y `Sessions.warm()` para precalentar solo si el modelo está `available`. En web no existen `temperature`/`topK` (solo en extensiones): no los pases.
- **Idiomas: inglés (por defecto), español y árabe** (`i18n.js`). El código y el HTML se escriben en español, y ese texto es la clave de traducción: en JS, todo texto visible va con `t("…")` (variables entre llaves: `t("{n} idiomas descargados", { n })`; `tc("contexto", "…")` si el mismo texto se traduce distinto según el sitio); en el HTML, `data-i18n` (solo texto), `data-i18n-html="clave"` (texto con etiquetas) y `data-i18n-attr="aria-label placeholder"`. Cada texto nuevo necesita su traducción en `i18n/en.js` y `i18n/ar.js`. Cambiar de idioma es ir a la misma página con `?lang=xx` (selector `<lang-switch>`, patrón `luz-lang-switch` de LUZ): la elección se guarda en la configuración. Para fechas, números y nombres de idioma usa `I18N.locale`, nunca `"es"` fijo. No llames `t` a una variable local: tapa la función.
- **Árabe, de derecha a izquierda** (`<html dir="rtl">`): en el CSS usa propiedades lógicas (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-align: start`), nunca `left`/`right`. Lo que no gira solo (flechas, posiciones de fondo, animaciones laterales) va en el bloque "Árabe" al final de `style.css`. Nada de `letter-spacing` en árabe.
- **Web components** (`components.js`, light DOM, sin Shadow DOM): `<site-header>`, `<site-tabbar>` y `<site-footer>` pintan la cabecera, la barra inferior y el pie de todas las páginas (se cambian en un solo sitio); `<lang-switch>` es el selector de idioma y `<theme-mode>` el único botón de apariencia (sol: clara → luna: oscura → contraste alto; "Automática" se elige en Configuración; patrón `luz-theme-mode` de LUZ), que guarda lo mismo que Configuración → Apariencia. Se definen en `<head>` para pintarse sin parpadeo.
- Rutas relativas siempre (la web se publica en GitHub Pages bajo `/<repo>/`).
- Si añades archivos, súmalos a `SHELL` en `src/sw.js`. **Sube la versión de `CACHE` en cada cambio**: la web publicada sirve primero la copia guardada (abre al instante) y se actualiza por detrás, así que sin subir la versión la gente tarda más en ver lo nuevo. En `localhost` se sirve siempre de la red.
- **Que la IA se note rápida:** respuestas en streaming siempre que la API lo ofrezca (`ctx.stream`), sesiones precalentadas (`Sessions.warm`) y, con Ollama, el modelo precargado al abrir la herramienta (`LocalAI.preload`).
- Crea DOM con `createElement`/`textContent`. `innerHTML` solo para contenido estático propio (iconos SVG).
- Comprueba con `pnpm check` (sintaxis) y mira la página en el navegador antes de dar algo por terminado.

## Estructura

```
src/                       raíz web (se publica en GitHub Pages)
├── index.html             portada: herramientas
├── example.html           una herramienta (?api=summarizer…)
├── settings.html          configuración
├── ayuda.html             ayuda: preguntas frecuentes con buscador
└── assets/
    ├── css/style.css
    └── js/
        ├── i18n.js        idioma de la interfaz: t(), tc(), data-i18n (ver "Idiomas")
        ├── i18n/          en.js y ar.js: traducciones (la clave es el texto español)
        ├── components.js  <site-header>, <site-tabbar>, <site-footer>, <lang-switch>, <theme-mode>, <install-app>
        ├── apis.js        lista de herramientas (textos, iconos, API)
        ├── config.js      preferencias (localStorage)
        ├── dialog.js      la ventana única (avisos, respuestas de ayuda, lista de herramientas)
        ├── nav.js         página actual, desplegable "Herramientas" y lista del móvil
        ├── help.js        catálogo de problemas y cómo mostrarlos
        ├── faq.js         preguntas de la página de ayuda
        ├── tasks.js       prompts para el programa local
        ├── providers/     browser.js (IA del navegador) y local.js (programa local)
        └── pages/         un script por página
```
