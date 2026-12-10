// Ventana única de la web (DESIGN.md → "Ventana"): avisos de problema, respuestas de la ayuda y la
// lista de herramientas del móvil. <dialog> nativo: se cierra con Escape, con la ✕ o tocando fuera,
// y devuelve el foco. En móvil sube desde abajo; en ordenador va centrada (lo hace el CSS).
//
//   Dialog.open({ title, tag?, body, foot?, onClose? })   body/foot: un nodo o una lista de nodos
//   Dialog.close()   Dialog.isOpen()
const Dialog = (() => {
  let dialog, tagEl, titleEl, scrollEl, bodyEl, footEl, onClose;
  const el = (tag, className) => Object.assign(document.createElement(tag), className ? { className } : {});
  const list = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);

  function build() {
    dialog = el("dialog", "dialog");
    dialog.setAttribute("aria-labelledby", "dialog-title");
    const head = el("div", "dialog-head");
    const heading = el("div");
    tagEl = el("span", "tag");
    titleEl = el("h2", "dialog-title");
    titleEl.id = "dialog-title";
    titleEl.tabIndex = -1; // para llevar el foco aquí al cambiar el contenido
    heading.append(tagEl, titleEl);
    const close = el("button", "dialog-close");
    close.type = "button";
    close.setAttribute("aria-label", t("Cerrar"));
    close.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    close.addEventListener("click", () => dialog.close());
    head.append(heading, close);
    scrollEl = el("div", "dialog-scroll");
    bodyEl = el("div", "dialog-body");
    footEl = el("div", "dialog-foot");
    scrollEl.append(bodyEl, footEl);
    dialog.append(head, scrollEl);
    dialog.addEventListener("click", (e) => e.target === dialog && dialog.close()); // tocar fuera
    dialog.addEventListener("close", () => onClose?.());
    document.body.append(dialog);
  }

  function open({ title, tag, body, foot, onClose: whenClosed }) {
    if (!dialog) build();
    const already = dialog.open;
    tagEl.textContent = tag ?? "";
    tagEl.hidden = !tag;
    titleEl.textContent = title;
    bodyEl.replaceChildren(...list(body));
    footEl.replaceChildren(...list(foot));
    footEl.hidden = !list(foot).length;
    onClose = whenClosed;
    if (!already) dialog.showModal();
    else titleEl.focus(); // el enlace pulsado ya no existe: el foco pasa al nuevo título
    if (already && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Cambia el contenido sin cerrar: el título entra suave para que se note el cambio.
      titleEl.animate([{ opacity: 0, transform: "translateY(0.5rem)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
    }
    scrollEl.scrollTop = 0;
    return dialog;
  }

  return { open, close: () => dialog?.open && dialog.close(), isOpen: () => !!dialog?.open };
})();
