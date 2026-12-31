// Registra el service worker. En un archivo aparte porque la política de seguridad de example.html no deja scripts en línea.
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(console.error));
}
