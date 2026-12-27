// Before/after comparisons: run only while on screen; the button pauses them.
// With reduced motion they stay as a static split until the visitor presses Play.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const io = new IntersectionObserver(entries => entries.forEach(e =>
    e.target.classList.toggle("is-visible", e.isIntersecting)), { threshold: 0.35 });
  document.querySelectorAll(".ba").forEach(el => {
    if (!reduce) el.classList.add("is-on");
    io.observe(el);
    el.querySelector(".ba-btn").addEventListener("click", () => {
      if (!el.classList.contains("is-on")) el.classList.add("is-on");
      else el.classList.toggle("is-paused");
    });
  });
})();
