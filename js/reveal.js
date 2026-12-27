// Load / scroll reveal. Same feel as the reference: everything starts hidden and slightly low,
// then fades up with a long expo-style ease. First-screen content rises on load (staggered);
// the rest rises as it enters the viewport. Content stays visible without JS or with reduced motion.
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Returning through history (the case study's Back): the browser restores the scroll and the
  // card is part of a view transition, so nothing may start hidden.
  const nav = performance.getEntriesByType?.('navigation')[0];
  if (nav && nav.type === 'back_forward') return;
  root.classList.add('motion');

  const FIRST = '.nav .brand, .home-hero > *, .work-head > *, .about-head > *';
  // Case-study hero: its text is revealed by the view transition when arriving from Work; only on a
  // direct load / reload does it rise on its own (so the thumbnail → hero transition is never touched).
  const HERO = '.hero .back, .hero-copy > *';
  const SCROLL = '.meta-wrap, .sec > *, .back-end, .logos > *, .case-studies > .sec-header, .case-studies > .project, .case-studies .grid .project, .work-foot, .about-intro, .xlist, .others > .sec-header, .others .list, .contact-in > *, .pgsec > :not(.hobbies), .hobbies > .hobby';
  const STEP = 90;

  // Arriving by view transition (Work → case study): the transition owns the hero.
  addEventListener('pagereveal', (e) => { if (e.viewTransition) root.classList.add('vt-arrival'); });

  const show = (els, base = 0) => {
    els.forEach((el, i) => {
      if (el.classList.contains('in')) return;
      el.style.transitionDelay = `${base + i * STEP}ms`;
      el.classList.add('in');
      setTimeout(() => { el.style.transitionDelay = ''; }, 2600 + base + i * STEP);
    });
  };

  document.addEventListener('DOMContentLoaded', () => {
    const first = [...document.querySelectorAll(FIRST)];
    const rest = [...document.querySelectorAll(SCROLL)].filter((el) => !first.includes(el));
    const hero = [...document.querySelectorAll(HERO)];
    requestAnimationFrame(() => requestAnimationFrame(() => {
      show(first, 120);
      if (!root.classList.contains('vt-arrival')) show(hero, 120);
    }));
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((en) => en.isIntersecting).map((en) => en.target);
      vis.forEach((el) => io.unobserve(el));
      show(vis);
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rest.forEach((el) => io.observe(el));
    // Safety net: never leave anything hidden
    setTimeout(() => document.querySelectorAll(`${FIRST}, ${HERO}, ${SCROLL}`).forEach((el) => el.classList.add('in')), 6000);
  });
})();
