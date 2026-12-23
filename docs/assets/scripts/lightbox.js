// Opens each a.lightbox's image in a modal dialog, fitted to the window. Without this script, or without <dialog>, the
// link opens the image on its own, and a modified click still does. Escape, the close button, or a click anywhere in
// the dialog closes it, and the browser returns focus to the link.
if (typeof HTMLDialogElement === "function") {
  const dialog = document.createElement("dialog");
  dialog.className = "lightbox-dialog";
  dialog.innerHTML = `<img alt="">
    <button type="button" aria-label="Close" title="Close">
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>
    </button>`;
  const image = dialog.querySelector("img");
  dialog.addEventListener("click", () => dialog.close());
  document.body.append(dialog);

  for (const link of document.querySelectorAll("a.lightbox")) {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const thumbnail = link.querySelector("img");
      image.src = link.href;
      image.alt = thumbnail?.alt ?? "";
      for (const name of ["width", "height"]) {
        const value = thumbnail?.getAttribute(name);
        if (value) image.setAttribute(name, value);
        else image.removeAttribute(name);
      }
      // Screenshots are 2x captures: at most half their pixels, their size on the screen they were taken on.
      const width = Number(thumbnail?.getAttribute("width"));
      if (width) image.style.setProperty("--natural-width", width / 2);
      else image.style.removeProperty("--natural-width");
      dialog.showModal();
    });
  }
}
