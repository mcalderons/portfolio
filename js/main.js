/* Theme + language switching. No dependencies. */
(function () {
  const root = document.documentElement;
  const norm = s => s.replace(/\s+/g, " ").trim();

  /* ── Theme ── */
  const saved = localStorage.getItem("theme");
  const prefersDark = matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = saved || (prefersDark ? "dark" : "light");

  /* ── Arrows ── */
  // Wraps every ↗ so it can move on hover; redone after each language swap.
  function wrapArrows(scope) {
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    const found = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.data.includes("↗") && !n.parentElement.closest(".nudge, script, style")) found.push(n);
    }
    found.forEach(n => {
      const frag = document.createDocumentFragment();
      n.data.split("↗").forEach((part, i) => {
        if (i) {
          const s = document.createElement("span");
          s.className = "nudge";
          s.textContent = "↗";
          frag.append(s);
        }
        if (part) frag.append(part);
      });
      // Flex and grid parents would turn the pieces into separate items: keep them together.
      if (/flex|grid/.test(getComputedStyle(n.parentElement).display) && n.data.trim() !== "↗") {
        const keep = document.createElement("span");
        keep.append(frag);
        n.replaceWith(keep);
      } else n.replaceWith(frag);
    });
  }

  /* ── Language ── */
  const nodes = [];
  function collect(scope) {
    (scope || document).querySelectorAll("[data-t]").forEach(el => {
      nodes.push({ el, en: el.innerHTML.trim(), key: el.dataset.t || norm(el.textContent) });
    });
  }
  function applyLang(lang) {
    root.lang = lang;
    const dict = window.I18N_ES || {};
    nodes.forEach(({ el, en, key }) => {
      const es = dict[key];
      el.innerHTML = lang === "es" && es ? es : en;
    });
    wrapArrows(document.body);
    document.querySelectorAll("[data-lang-btn]").forEach(b =>
      b.setAttribute("aria-pressed", String(b.dataset.langBtn === lang)));
    document.querySelectorAll("[data-alt-es]").forEach(img => {
      if (!img.dataset.altEn) img.dataset.altEn = img.alt;
      img.alt = lang === "es" ? img.dataset.altEs : img.dataset.altEn;
    });
  }

  // Content added after load (the unlocked private case study): register and translate it.
  window.i18nAdd = scope => {
    for (let i = nodes.length - 1; i >= 0; i--) if (!nodes[i].el.isConnected) nodes.splice(i, 1);
    collect(scope);
    applyLang(root.lang || "en");
  };

  document.addEventListener("DOMContentLoaded", () => {
    collect();
    const initial = localStorage.getItem("lang") || (navigator.language.startsWith("es") ? "es" : "en");
    applyLang(initial);

    document.querySelectorAll("[data-lang-btn]").forEach(b =>
      b.addEventListener("click", () => {
        b.parentElement.classList.add("slide");   // animate only on a click, not on page load
        localStorage.setItem("lang", b.dataset.langBtn);
        applyLang(b.dataset.langBtn);
      }));

    const t = document.querySelector("[data-theme-toggle]");
    if (t) t.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
      t.classList.remove("spin");
      void t.offsetWidth;                          // restart the animation
      t.classList.add("spin");
    });
  });
})();
