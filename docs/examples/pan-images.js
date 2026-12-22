// The examples page handles comparison layout and panning. CRT rendering and inspector controls stay with the component.
const pairs = new WeakMap();

const comparisons = [...document.querySelectorAll(".comparison-section .comparison-examples > table")].map(table => ({
  table,
  columnHeadings: {element: table.tHead, offset: 0},
  exampleHeadings: [...table.tBodies].map(group => ({
    group,
    element: group.rows[0],
    offset: 0,
  })),
}));

function pinnedOffset(bounds, current, top, limit) {
  return Math.max(0, current + Math.min(top - bounds.top, limit - bounds.bottom));
}

function moveHeading(heading, offset) {
  if (Math.abs(offset - heading.offset) < 0.05) return;
  heading.offset = offset;
  heading.element.style.setProperty("--heading-offset", `${offset}px`);
}

function pinComparisonHeadings() {
  for (const {table, columnHeadings, exampleHeadings} of comparisons) {
    const bounds = columnHeadings.element.getBoundingClientRect();
    // Sticky positioning cannot follow the page on narrow layouts, where the table scrolls sideways.
    const nativeSticky = getComputedStyle(columnHeadings.element).position === "sticky";
    const current = nativeSticky ? 0 : columnHeadings.offset;
    const offset = nativeSticky ? 0 : pinnedOffset(bounds, current, 0, table.getBoundingClientRect().bottom);
    const headerBottom = bounds.bottom + offset - current;
    const exampleOffsets = exampleHeadings.map(heading =>
      pinnedOffset(heading.element.getBoundingClientRect(), heading.offset, headerBottom, heading.group.getBoundingClientRect().bottom));

    moveHeading(columnHeadings, offset);
    exampleHeadings.forEach((heading, index) => moveHeading(heading, exampleOffsets[index]));
  }
}

window.addEventListener("scroll", pinComparisonHeadings, {passive: true});
const comparisonResize = new ResizeObserver(pinComparisonHeadings);
comparisonResize.observe(document.body);
for (const {table} of comparisons) comparisonResize.observe(table);
pinComparisonHeadings();

function enablePanning(viewport, row) {
  let pair = pairs.get(row);
  if (!pair) {
    pair = {viewports: new Set(), x: 0.5, y: 0.5};
    pairs.set(row, pair);
  }
  pair.viewports.add(viewport);
  let drag = null;
  let suppressClick = false;

  viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) * pair.x;
  viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) * pair.y;

  function syncPair() {
    // Match the position within each crop, accounting for the CRT's corrected pixel aspect.
    pair.x = viewport.scrollLeft / Math.max(1, viewport.scrollWidth - viewport.clientWidth);
    pair.y = viewport.scrollTop / Math.max(1, viewport.scrollHeight - viewport.clientHeight);
    for (const other of pair.viewports) {
      if (other === viewport) continue;
      other.scrollLeft = (other.scrollWidth - other.clientWidth) * pair.x;
      other.scrollTop = (other.scrollHeight - other.clientHeight) * pair.y;
    }
  }
  viewport.addEventListener("dragstart", event => event.preventDefault());
  viewport.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    suppressClick = false;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop, moved: false};
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) {
      drag.moved = true;
      viewport.setAttribute("data-dragging", "");
    }
    event.preventDefault();
    viewport.scrollLeft = drag.left - dx;
    viewport.scrollTop = drag.top - dy;
    syncPair();
  });
  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    suppressClick = drag.moved && event.type === "pointerup";
    drag = null;
    viewport.removeAttribute("data-dragging");
    if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) viewport.addEventListener(type, endDrag);
  viewport.addEventListener("click", event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, {capture: true});
  viewport.addEventListener("keydown", event => {
    const step = event.shiftKey ? 96 : 32;
    switch (event.key) {
      case "ArrowLeft": viewport.scrollLeft -= step; break;
      case "ArrowRight": viewport.scrollLeft += step; break;
      case "ArrowUp": viewport.scrollTop -= step; break;
      case "ArrowDown": viewport.scrollTop += step; break;
      case "Home": viewport.scrollTo(0, 0); break;
      case "End": viewport.scrollTo(viewport.scrollWidth, viewport.scrollHeight); break;
      default: return;
    }
    syncPair();
    event.preventDefault();
  });
  viewport.dataset.panReady = "";
}

for (const viewport of document.querySelectorAll("#screenshots .pan-image")) {
  const image = viewport.querySelector("img");
  if (image.complete) enablePanning(viewport, viewport.closest(".comparison-images"));
  else image.addEventListener("load", () => enablePanning(viewport, viewport.closest(".comparison-images")), {once: true});
}
await customElements.whenDefined("crt-monitor");
for (const picture of document.querySelectorAll("#screenshots .comparison-images crt-monitor")) {
  picture.ready.then(() => {
    const artwork = picture.shadowRoot.querySelector('[part~="artwork"]');
    if (artwork) enablePanning(artwork, picture.closest(".comparison-images"));
  }, () => {});
}
