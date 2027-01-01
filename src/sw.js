// Service worker. Dos formas de servir, según dónde esté la web:
//   - Publicada: primero la copia guardada (la página abre al instante, también sin conexión) y,
//     por detrás, se pide la versión nueva para la próxima visita.
//   - En desarrollo (localhost): primero la red, para ver siempre lo último; la caché solo de respaldo.
const DEV = location.hostname === "localhost";
const CACHE = "on-device-ai-v67";
const SHELL = [
  "./",
  "index.html",
  "example.html",
  "assets/css/style.css",
  "assets/js/apis.js",
  "assets/js/pages/index.js",
  "assets/js/pages/example.js",
  "assets/js/theme.js",
  "assets/js/i18n.js",
  "assets/js/i18n/en.js",
  "assets/js/i18n/ar.js",
  "assets/js/components.js",
  "assets/js/config.js",
  "assets/js/dialog.js",
  "assets/js/providers/browser.js",
  "assets/js/providers/local.js",
  "assets/js/tasks.js",
  "assets/js/icons.js",
  "assets/js/transitions.js",
  "assets/js/history.js",
  "assets/js/sessions.js",
  "assets/js/anonymizer.js",
  "assets/js/help.js",
  "assets/vendor/markdown-it.min.js",
  "assets/js/markdown.js",
  "assets/js/nav.js",
  "assets/js/sw-register.js",
  "settings.html",
  "assets/js/pages/settings.js",
  "ayuda.html",
  "assets/js/faq.js",
  "assets/js/pages/ayuda.js",
  "manifest.webmanifest",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/maskable-512.png",
  "assets/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (/\/(v1|api)\//.test(url.pathname)) return; // un programa de IA en el mismo origen: nunca a la caché

  // Pide a la red y guarda la respuesta para la próxima vez.
  const refresh = () =>
    fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
      }
      return res;
    });
  const offline = async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") return caches.match("index.html");
    return Response.error();
  };

  if (!DEV) {
    event.respondWith(
      caches.match(req, { ignoreSearch: req.mode === "navigate" }).then((hit) => {
        if (!hit) return refresh().catch(offline);
        event.waitUntil(refresh().catch(() => {})); // se actualiza por detrás
        return hit;
      }),
    );
    return;
  }

  // Desarrollo. Navegaciones: si la red tarda más de 4 s, se sirve la copia guardada.
  const network = refresh();
  const timed = req.mode === "navigate"
    ? Promise.race([network, new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000))])
    : network;
  event.respondWith(timed.catch(offline));
});
