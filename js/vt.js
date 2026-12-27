// Page-transition choreography (thumbnail ⇄ hero). Registered in <head> so it listens before the first frame.
(() => {
  const caseOf = (url) => (String(url || '').match(/\/(wastem|peraperapp|most-ds|banca|multiriskbox)\.html/) || [])[1];
  const isDetail = () => !!caseOf(location.pathname);
  // Name only the cover of the case study being opened or closed (see .vt-on in style.css).
  const mark = (otherUrl) => {
    const id = caseOf(location.pathname) || caseOf(otherUrl);
    document.querySelectorAll('.vt-cover').forEach((el) => el.classList.toggle('vt-on', el.dataset.case === id));
  };
  const root = document.documentElement;
  // Scrolled down the case study the hero is off-screen: nothing should travel, just a soft crossfade.
  const heroGone = () => {
    const h = isDetail() && document.querySelector('section.hero');
    return !!h && h.getBoundingClientRect().bottom < innerHeight * 0.4;
  };
  addEventListener('pageswap', (e) => {
    mark(e.activation?.entry?.url);
    const plain = !!e.viewTransition && heroGone();
    root.classList.toggle('vt-plain', plain);
    if (plain) e.viewTransition.types?.add('plain');
    try { sessionStorage.setItem('vtPlain', plain ? '1' : ''); } catch (err) {}
  });
  addEventListener('pageshow', () => root.classList.remove('vt-plain'));
  addEventListener('pagereveal', (e) => {
    const vt = e.viewTransition;
    mark(window.navigation?.activation?.from?.url);
    let plain = false;
    try { plain = sessionStorage.getItem('vtPlain') === '1'; sessionStorage.removeItem('vtPlain'); } catch (err) {}
    if (!vt) return;
    if (plain) {
      root.classList.add('vt-plain');
      vt.types?.add('plain');
      vt.finished.finally(() => root.classList.remove('vt-plain'));
      return;
    }
    vt.types?.add(isDetail() ? 'expand' : 'collapse');
    // The hero text waits, hidden, while the field grows, then blurs in line by line as it settles.
    const lines = isDetail() ? [...document.querySelectorAll('.hero [data-vt-line]')] : [];
    lines.forEach((el, i) => { el.style.setProperty('--l', i); el.classList.add('vt-hold'); });
    let shown = false;
    const show = () => {
      if (shown) return; shown = true;
      lines.forEach((el) => el.classList.replace('vt-hold', 'vt-in'));
      setTimeout(() => lines.forEach((el) => el.classList.remove('vt-in')), 1600);
    };
    setTimeout(show, 380);
    vt.finished.finally(show);
  });
})();

// "Back" returns through history when we came from the Work page, so the browser restores
// the scroll position where the visitor left it. Opened directly, the plain link still works.
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a.back, a.back-link');
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  let fromWork = false;
  try {
    const ref = new URL(document.referrer);
    fromWork = ref.origin === location.origin && /(work\.html|index\.html|\/)$/.test(ref.pathname);
  } catch (err) {}
  if (fromWork && history.length > 1) {
    e.preventDefault();
    history.back();
  }
});
