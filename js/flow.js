// Draws the tap zones and the arrows that join one screen to the next in a flow.
// Zones come from data-zone="x,y,w,h[,down]" on a 375×812 screen; everything is
// measured from the page, so it follows the grid when it reflows.
(() => {
  const NS = "http://www.w3.org/2000/svg";
  function draw(list) {
    let svg = list.querySelector(":scope > svg.flow-arrows");
    if (!svg) {
      svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "flow-arrows");
      svg.setAttribute("aria-hidden", "true");
      list.appendChild(svg);
    }
    svg.textContent = "";
    const origin = list.getBoundingClientRect();
    const steps = [...list.querySelectorAll(":scope > .fstep")];
    const box = step => {
      const r = step.querySelector("img").getBoundingClientRect();
      return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.width * 812 / 375 };
    };
    const add = (tag, attrs) => {
      const el = document.createElementNS(NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
    };
    const head = (x, y) => add("path", { d: `M${x - 6} ${y - 4}L${x} ${y}L${x - 6} ${y + 4}` });
    steps.forEach((step, i) => {
      if (!step.dataset.zone) return;
      const [zx, zy, zw, zh, way] = step.dataset.zone.split(",");
      const s = box(step), k = s.w / 375;
      const x = s.x + zx * k, y = s.y + zy * k, w = zw * k, h = zh * k;
      add("rect", { x, y, width: w, height: h, rx: 0.03 * s.w });
      const next = steps[i + 1];
      if (!next) return;
      const n = box(next);
      const down = way === "down";
      const fromX = down ? x + w / 2 : x + w;
      const lineY = down ? y + h + 0.03 * s.h : y + h / 2;
      const start = down ? `M${fromX} ${y + h}V${lineY}` : `M${fromX} ${lineY}`;
      if (Math.abs(n.y - s.y) < 4) {
        add("path", { d: `${start}H${n.x}` });
        head(n.x, lineY);
      } else {
        // Row break: leave to the right and come back in from the left.
        const inY = n.y + (lineY - s.y);
        add("path", { d: `${start}H${s.x + s.w + 16}` });
        add("path", { d: `M${n.x - 16} ${inY}H${n.x}` });
        head(n.x, inY);
      }
    });
  }
  const sizes = new ResizeObserver(entries => entries.forEach(e => draw(e.target)));
  const seen = new WeakSet();
  const scan = () => document.querySelectorAll(".fsteps").forEach(list => {
    if (seen.has(list)) return;
    seen.add(list);
    sizes.observe(list);
    list.querySelectorAll("img").forEach(img => img.addEventListener("load", () => draw(list)));
  });
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  scan();
})();
