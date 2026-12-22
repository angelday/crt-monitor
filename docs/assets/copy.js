// Shows a copy button for each element named by a button's data-copy. Without the Clipboard API, or without this
// script, the buttons stay hidden and the text can still be selected and copied by hand. After a copy the button shows
// its copied glyph, and its label says what happened, for two seconds.
if (navigator.clipboard) {
  for (const button of document.querySelectorAll("button[data-copy]")) {
    const source = document.getElementById(button.dataset.copy);
    if (!source) continue;
    const label = button.getAttribute("aria-label");
    let reset;
    const show = (text, copied) => {
      button.setAttribute("aria-label", text);
      button.title = text;
      button.classList.toggle("copied", copied);
    };
    button.hidden = false;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(source.textContent);
        show("Copied", true);
      } catch {
        show("Couldn't copy", false);
      }
      reset = setTimeout(() => show(label, false), 2000);
    });
  }
}
