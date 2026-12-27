// Moments of the case studies: numbers count up, dots light, icons and phases move when they come on screen.
// Does nothing with reduced motion, and the page is complete without it.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) return;

  const count = (el) => {
    const final = el.textContent;
    const m = final.match(/^(\D*)(\d[\d.,]*)(.*)$/s);
    if (!m || el.children.length) return;
    const [, pre, raw, post] = m;
    const thousands = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? raw.match(/[.,]/)[0] : '';
    const decimal = thousands ? '' : (raw.match(/[.,](?=\d+$)/) || [''])[0];
    const places = decimal ? raw.split(decimal)[1].length : 0;
    const target = Number(thousands ? raw.split(thousands).join('') : raw.replace(',', '.'));
    if (target < 4) return;                      // counting to 2 says nothing
    const format = (v) => {
      let s = v.toFixed(places);
      if (decimal) s = s.replace('.', decimal);
      if (thousands) s = s.replace(/\B(?=(\d{3})+$)/g, thousands);
      return pre + s + post;
    };
    let shown = format(0);
    let start;
    el.style.fontVariantNumeric = 'tabular-nums';
    el.textContent = shown;
    const step = (now) => {
      if (el.textContent !== shown) return;      // the language changed meanwhile: leave it
      start ??= now;
      const p = Math.min((now - start) / 1400, 1);
      shown = p < 1 ? format(target * (1 - Math.pow(1 - p, 3))) : final;
      el.textContent = shown;
      if (p < 1) requestAnimationFrame(step);
      else el.style.fontVariantNumeric = '';
    };
    requestAnimationFrame(step);
  };

  // Runs once, the first time the element is well inside the screen.
  const once = (els, run, threshold = 0.6) => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      run(e.target);
    }), { threshold });
    els.forEach((el) => io.observe(el));
  };

  const add = (scope) => {
    const all = (sel) => scope.querySelectorAll(sel);
    once(all('.stat b, .big-stat b, .hstat b, .stage .num'), count);

    // MOST DS: the dots of each stage light one after another.
    const stages = all('.stages');
    stages.forEach((s) => {
      s.querySelectorAll('.dots i').forEach((dot, i) => dot.style.setProperty('--i', i % 80));
      s.classList.add('fx-wait');
    });
    once(stages, (s) => s.classList.add('fx-on'), 0.4);

    // MultiRiskBox: a first wave across the icons and the four elements; after that, on hover.
    const groups = all('.icon-grid, .el-grid');
    groups.forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty('--d', i * (g.matches('.el-grid') ? 180 : 60) + 'ms')));
    once(groups, (g) => {
      g.classList.add('fx-play');
      setTimeout(() => g.classList.remove('fx-play'), 3200);
    }, 0.4);

    // Wastem: the five phases take turns while they are on screen.
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle('fx-loop', e.isIntersecting)));
    all('.dt-flow').forEach((el) => io.observe(el));
  };

  // Home: the accent word of the headline does a little wave, letter by letter.
  const wave = (word) => {
    if (!word || word.dataset.waving) return;
    const text = word.textContent;
    word.dataset.waving = '1';
    word.setAttribute('aria-label', text);
    word.textContent = '';
    const runs = [...text].map((char, i) => {
      const s = document.createElement('span');
      s.textContent = char;
      s.setAttribute('aria-hidden', 'true');
      s.style.display = 'inline-block';
      word.append(s);
      return s.animate({ translate: ['0 0', '0 -0.16em', '0 0.03em', '0 0'] },
        { duration: 560, delay: i * 45, easing: 'ease-in-out' }).finished;
    });
    // Back to plain text, so the word keeps its kerning (and the language switch finds it clean).
    Promise.allSettled(runs).then(() => {
      word.textContent = text;
      word.removeAttribute('aria-label');
      delete word.dataset.waving;
    });
  };
  const WORD = '.home-hero h1 .acc';

  // PeraPerApp: the seal can be stamped again (the first stamp is in the CSS).
  const SEAL = '.pera-hero .hero-copy .logo';
  const stamp = (seal) => {
    if (seal.getAnimations().some((a) => a.playState === 'running')) return;
    seal.animate([{ scale: 1 }, { scale: 1.18, rotate: '-7deg', offset: 0.35 }, { scale: 0.9, rotate: '0deg', offset: 0.65 }, { scale: 1 }],
      { duration: 450, easing: 'ease-in' });
  };

  document.addEventListener('pointerover', (e) => {
    const word = e.target.closest?.(WORD);
    if (word && !word.contains(e.relatedTarget)) wave(word);
    const seal = e.target.closest?.(SEAL);
    if (seal) stamp(seal);
  });
  addEventListener('load', () => setTimeout(() => wave(document.querySelector(WORD)), 1400));

  window.fxAdd = add;                            // content unlocked later (private case)
  document.addEventListener('DOMContentLoaded', () => add(document));
})();
