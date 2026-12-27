// Screenshots and before/after comparisons open over the page in a dialog.
// Only when there is something to gain: the capture is shown smaller than it is
// and the dialog can show it clearly bigger.
(() => {
  let dialog = document.querySelector(".lightbox");
  if (!dialog) {
    document.body.insertAdjacentHTML("beforeend",
      '<dialog class="lightbox" aria-label="Screenshot"><form method="dialog"><button type="submit" autofocus><span data-t="lb-close">Close</span> <span aria-hidden="true">✕</span></button></form><img alt=""></dialog>');
    dialog = document.body.lastElementChild;
    if (window.i18nAdd) window.i18nAdd(dialog);
  }
  if (!dialog.showModal) return;
  const big = dialog.querySelector(":scope > img");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const es = () => document.documentElement.lang === "es";
  let copy = null;

  // Content screenshots only: no hero art, logos, icons or thumbnails that link elsewhere.
  const candidate = img =>
    img.closest(".sec") &&
    !img.closest(".hero, .lightbox, .ba, [data-nozoom]") &&
    !/\.svg(\?|$)/.test(img.getAttribute("src") || "") &&
    !img.matches(".logo, .co-logo") &&
    !(img.closest("a, button") && !img.closest(".dark-shots"));

  // How the dialog can show it clearly bigger than the page does: whole on
  // screen ("fit"), or wider and scrolling when the height is what limits it.
  function zoomMode(img, natW = img.naturalWidth, natH = img.naturalHeight) {
    const shown = img.offsetWidth;
    if (!shown || !natW || !natH) return null;
    const widest = Math.min(natW, innerWidth - 48);
    if (Math.min(widest, (innerHeight - 88) * natW / natH) > shown * 1.15) return { fit: true };
    const width = Math.min(widest, shown * 1.5);
    return width > shown * 1.15 ? { width } : null;
  }

  function mark(img) {
    const on = !!zoomMode(img);
    img.classList.toggle("zoomable", on);
    if (img.closest("a")) return;               // the link already takes focus
    if (on) {
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.setAttribute("aria-haspopup", "dialog");
    } else if (img.getAttribute("aria-haspopup")) {
      ["tabindex", "role", "aria-haspopup"].forEach(a => img.removeAttribute(a));
    }
  }

  function addCover(ba) {
    const zoom = document.createElement("button");
    zoom.type = "button";
    zoom.className = "ba-zoom";
    zoom.setAttribute("aria-haspopup", "dialog");
    ba.appendChild(zoom);
    zoom.addEventListener("focus", () =>
      zoom.setAttribute("aria-label", (es() ? "Ampliar: " : "Enlarge: ") + ba.querySelector(".ba-new").alt));
  }

  const sizes = new ResizeObserver(entries => entries.forEach(e => scanOne(e.target)));
  const seen = new WeakSet();
  function scanOne(el) {
    if (el.matches(".ba")) {
      const img = el.querySelector(".ba-new");
      const cover = el.querySelector(":scope > .ba-zoom");
      cover.hidden = !zoomMode(el, +img.getAttribute("width"), +img.getAttribute("height"))?.fit;
    } else mark(el);
  }
  function scan() {
    document.querySelectorAll(".ba, img").forEach(el => {
      if (el.closest(".lightbox")) return;
      if (el.matches("img") && !candidate(el)) return;
      if (!seen.has(el)) {
        seen.add(el);
        if (el.matches(".ba")) addCover(el);
        else el.addEventListener("load", () => mark(el));
        sizes.observe(el);
      }
      scanOne(el);
    });
  }

  function open(label) {
    dialog.setAttribute("aria-label", label);
    dialog.showModal();
  }
  function showImage(src, alt, mode) {
    dialog.classList.toggle("scroll", !mode.fit);
    big.style.width = mode.fit ? "" : mode.width + "px";
    dialog.scrollTop = 0;
    big.hidden = false;
    big.src = src;
    big.alt = alt;
    open(alt);
  }

  // A comparison is enlarged as a running copy of itself. The cover button sits
  // under Pause/Play, so both keep working.
  function showComparison(ba) {
    copy = ba.cloneNode(true);
    copy.querySelector(".ba-zoom").remove();
    copy.querySelectorAll("img").forEach(i => i.loading = "eager");
    copy.classList.remove("is-on", "is-paused");
    copy.classList.add("is-visible");
    if (!reduce) copy.classList.add("is-on");
    copy.querySelector(".ba-btn").addEventListener("click", () => {
      if (!copy.classList.contains("is-on")) copy.classList.add("is-on");
      else copy.classList.toggle("is-paused");
    });
    const attr = n => +ba.querySelector("img").getAttribute(n);
    copy.style.width = `min(100%, calc((100dvh - 88px) * ${attr("width") / attr("height")}))`;
    dialog.classList.remove("scroll");
    big.hidden = true;
    dialog.appendChild(copy);
    open(ba.querySelector(".ba-new").alt);
  }

  document.addEventListener("click", e => {
    if (e.target.closest(".lightbox")) return;
    const cover = e.target.closest(".ba-zoom");
    if (cover) return showComparison(cover.parentElement);
    // Dark captures are links, so Cmd/Ctrl-click still opens them in a new tab.
    const link = e.target.closest(".dark-shots a");
    if (link) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const img = link.querySelector("img");
      if (img.classList.contains("zoomable")) showImage(link.href, img.alt, zoomMode(img));
      return;
    }
    const img = e.target.closest("img.zoomable");
    if (img) showImage(img.currentSrc || img.src, img.alt, zoomMode(img));
  });
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("img.zoomable")) {
      e.preventDefault();
      showImage(e.target.currentSrc || e.target.src, e.target.alt, zoomMode(e.target));
    }
  });

  // A click on the empty area closes it (Esc works natively).
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { if (copy) { copy.remove(); copy = null; } });

  addEventListener("resize", scan);
  // The private case adds its content after unlocking.
  let queued = 0;
  new MutationObserver(() => {
    if (!queued) queued = requestAnimationFrame(() => { queued = 0; scan(); });
  }).observe(document.body, { childList: true, subtree: true });
  scan();
})();
