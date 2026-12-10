# DESIGN.md · Cómo se ve On-Device AI

Este archivo describe el aspecto de la web. Léelo antes de tocar el CSS o de añadir una pieza nueva. Las normas de uso, de lenguaje y técnicas están en [AGENTS.md](AGENTS.md).

**La portada (`index.html`) es la referencia.** Si una pantalla nueva no parece de la misma familia que la portada, está mal. Ante la duda, copia una pieza que ya exista en vez de inventar otra.

Las reglas de este documento siguen las del sistema de diseño [LUZ](https://luzds.com) (un botón principal por pantalla, radio de 4 px como máximo, colores por variables, ventanas con cabecera, cuerpo y pie). Solo usamos sus reglas: el CSS es nuestro y no se instala nada.

## Carácter

- **Azul, limpio y tranquilo.** Fondo azul muy claro, tarjetas blancas, cabecera azul marino y un único color de acción (azul).
- **Recto.** Esquinas de 4 px como máximo, bordes finos de 1 px. Nada de píldoras ni círculos, salvo el indicador de carga.
- **Letra grande y redondeada.** Textos cortos, títulos con mucho peso.
- **Verde, ámbar y rojo solo para estados** (listo, aviso, error). Nunca como decoración.

## Variables (tokens)

Todo color sale de una variable de `:root` en `src/assets/css/style.css`. No escribas colores fijos. Cada variable tiene cuatro valores: claro, dos bloques oscuros que deben coincidir y contraste alto.

**Contraste alto** (`data-theme="high-contrast"`, siguiendo el modo de LUZ): negro sobre blanco, azul muy oscuro para la acción, bordes negros en vez de sombras, foco con anillo negro sólido y enlaces subrayados. Se elige en Configuración → Apariencia, o se activa solo si el equipo pide más contraste y la apariencia está en automática. Los ajustes de piezas van al final del CSS, en "Contraste alto: ajustes de piezas".

| Para qué | Variable |
|---|---|
| Fondo de la página | `--bg` |
| Tarjetas, campos y ventanas | `--card` |
| Texto / secundario / suave / tenue | `--text` / `--muted` / `--text-soft` / `--text-faint` |
| Líneas y bordes / borde de campos | `--line` / `--border-strong` |
| Acción (relleno, con texto blanco) | `--accent`, `--accent-dark` al pasar el ratón |
| Acento como texto o enlace | `--accent-text` (nunca `--accent`) |
| Fondo tintado de acento | `--accent-tint` |
| Cabecera | `--navy` |
| Superficies grises | `--surface-2` (etiquetas, código), `--surface-3`, `--surface-off` |
| Estados | `--ok`/`--ok-bg`, `--warn`/`--warn-bg`/`--warn-ink`, `--bad`/`--bad-bg` |
| Radio | `--radius` (4 px) |
| Sombras | `--shadow` (reposo), `--shadow-hover` (elevado), `--shadow-pop` (ventanas y menús) |
| Alturas de control | `--control-sm` (40 px), `--control` (48 px), `--control-lg` (56 px) |
| Curva de movimiento | `--ease` |

## Letra

Familia redondeada del sistema (`ui-rounded`, con respaldo en `system-ui`). No se cargan fuentes.

| Uso | Tamaño | Peso |
|---|---|---|
| Título de portada (h1) | 2rem → 2.75rem (720 px) → 3.25rem (960 px) | 800, espaciado −0.02em |
| Título de sección (h2) | 1.1875rem–1.75rem | 700 |
| Título de tarjeta | 1.125rem → 1.375rem | 700 |
| Texto base | 1rem (16 px), interlineado 1.5 | 400 |
| Texto de lectura (respuestas) | 1.0625rem, interlineado 1.6 | 400 |
| Secundario | 0.9375rem | 400–600 |
| Etiquetas y notas | 0.8125rem–0.875rem (nunca menos de 13 px) | 600–700 |

Los rótulos pequeños en mayúsculas (menú, pie, "También te puede servir") llevan `letter-spacing` de 0.02–0.06em.

## Espacios y rejilla

- Contenedor: `.container` (1120 px) y `.container.narrow` (760 px), con 1rem de margen lateral.
- Escala: 0.5 · 0.75 · 1 · 1.25 · 1.5 · 2 · 3.5rem. Entre tarjetas, 0.75–1rem. Entre secciones, 3.5rem.
- Relleno de tarjeta: 1.25rem en móvil, 1.75rem desde 720 px.
- **Puntos de corte:** 720 px (desaparece la barra inferior, aparece el menú de arriba, rejillas a 2 columnas) y 960 px (rejillas a 3 columnas). Se diseña primero a 360 px.

## Piezas

### Botón (`.btn`)

Una sola pieza para toda la web. Siempre `class="btn"` más una variante y, si hace falta, un tamaño.

| Variante | Clase | Cuándo |
|---|---|---|
| Principal | `.btn-primary` | La acción de la pantalla. **Solo uno por pantalla o ventana.** |
| Secundario | `.btn-secondary` | Todo lo demás: "Copiar", "Abrir Configuración", "Atrás". |
| Enlace | `.btn-link` | Acciones menores dentro de un texto: "Cancelar", "Pegar". |

| Tamaño | Clase | Alto |
|---|---|---|
| Pequeño | `.btn-sm` | 40 px (44 px de zona táctil en móvil) |
| Normal | (ninguna) | 48 px |
| Grande | `.btn-lg` | 56 px y ancho completo: la acción de cada herramienta |

- Texto: un verbo concreto ("Resumir", "Descargar modelos"). Nunca "Aceptar" ni "Enviar".
- Estados: al pasar el ratón oscurece (principal) o marca el borde (secundario); al pulsar se hunde un poco (`scale(0.97)`); foco con anillo de 3 px; desactivado al 60 %; cargando con `.is-loading` y el indicador giratorio.
- En móvil, dentro de una ventana, los botones ocupan todo el ancho.

### Tarjeta (`.card`, `.tool-card`, `.faq-card`)

Fondo `--card`, borde de 1 px `--line`, radio de 4 px y `--shadow`. Si se puede pulsar, al pasar el ratón sube 2–4 px, pasa a `--shadow-hover` y marca el borde.

### Ventana (`.dialog`)

Una sola ventana para todo: avisos de problema, respuestas de la ayuda y la lista de herramientas del móvil. Se abre con `Dialog.open()` (`src/assets/js/dialog.js`), que usa un `<dialog>` nativo.

- **Cabecera** (`.dialog-head`): fondo `--accent-tint`, etiqueta opcional (`.tag`), título y una ✕ para cerrar. No se mueve al desplazar.
- **Cuerpo** (`.dialog-body`): el contenido, con desplazamiento propio.
- **Pie** (`.dialog-foot`, opcional): fondo `--surface-off`, para acciones o enlaces relacionados.
- En ordenador va centrada, de 640 px como máximo. **En móvil (menos de 720 px) sube desde abajo** y ocupa todo el ancho.
- Se cierra con la ✕, con Escape o tocando fuera, y devuelve el foco.
- Fondo oscurecido y desenfocado. Sombra `--shadow-pop`.

### Campos

Borde `--border-strong`, radio de 4 px, relleno de 0.7rem × 0.85rem, texto de 1rem. Al enfocar: borde `--accent` y anillo suave. Los desplegables llevan flecha propia con aire a la derecha.

### Etiquetas y estados

- `.tag`: etiqueta neutra pequeña (tema de una pregunta).
- `.badge` con estado (`available`, `downloadable`, `unavailable`…): siempre color **y** texto.
- Avisos de página (`.summary`, `.your-case`, `.notice`): franja con fondo del estado y texto en negrita.

### Esqueleto de carga

- Mientras algo se pinta o se comprueba, se ve su forma en gris con un brillo que pasa (`.skeleton-line`), no un hueco en blanco ni un giratorio suelto.
- El esqueleto tiene **el mismo tamaño** que lo que sustituye (tarjeta, filtro, fila), para que nada salte al llegar el contenido.
- En la portada y en la ayuda va escrito en el HTML (`.skeleton-card`, `.skeleton-line.chip`) y el JavaScript lo sustituye. En cada herramienta y en Configuración lo pone el script mientras comprueba.
- Siempre con `aria-hidden="true"` y, al lado, un texto que diga qué pasa ("Comprobando…"). Los avisos de "Comprobando…" llevan el mismo brillo.
- Con movimiento reducido, el brillo se queda quieto.


- **Ordenador (desde 720 px):** barra azul marino fija con el logo a la izquierda y, centrados, **Herramientas ▾** (desplegable con las 8, cada una con su icono), **Ayuda** y **Configuración**, todos como enlaces (Configuración es un sitio, no una acción). A la derecha, tres controles de solo icono, sin borde ni relleno: **Instalar** (solo si el navegador permite instalar la web), **idioma** (globo + código: EN · ES · AR, abre la lista con los nombres completos) y **apariencia** (un botón: sol → luna → contraste alto). La cabecera no lleva botones rellenos: el único botón destacado es el azul de cada página. La página actual va subrayada en azul claro.
- **Móvil:** arriba el logo y los mismos controles de icono. Abajo, barra fija con **Inicio · Herramientas · Ayuda · Ajustes**, con icono y texto. "Herramientas" abre la lista en una ventana que sube desde abajo.
- La página actual se marca con `aria-current="page"` (lo pone `nav.js`).

## Movimiento

- Corto y con sentido: 0.15–0.2 s para respuestas al ratón o al dedo, 0.3–0.4 s para entradas.
- Curva `--ease` para lo que entra o se eleva.
- Las listas de tarjetas entran en cascada (45 ms entre una y otra, hasta 8).
- Las ventanas entran y salen suavemente; en móvil suben y bajan.
- Entre páginas, View Transitions (`transitions.js`).
- **Todo el movimiento va dentro de `@media (prefers-reduced-motion: no-preference)`.** Nada debe depender de una animación para funcionar.

## Móvil

- Objetivos táctiles de 44 px como mínimo.
- La acción principal de cada herramienta se queda pegada encima de la barra inferior mientras se escribe.
- Cabecera compacta (56 px) y títulos más pequeños para que el contenido empiece antes.
- Las filas de botones o filtros que no caben se desplazan en horizontal, sin barra visible.
- Se comprueba a 360, 768 y 1280 px, en claro, en oscuro y en contraste alto.

## Antes de dar algo por terminado

1. ¿Se parece a la portada?
2. ¿Hay un solo botón principal?
3. ¿Usa las piezas de arriba, sin clases nuevas que hagan lo mismo?
4. ¿Todos los colores son variables y se ve bien en oscuro y en contraste alto?
5. ¿Funciona a 360 px, con teclado y con el movimiento reducido?
