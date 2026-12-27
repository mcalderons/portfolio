// Password gate for the private case study.
//  · work.html: opening the card shows the dialog first; the password is checked against the vault
//    inside banca.html and, if right, we navigate there (the password travels in sessionStorage).
//  · banca.html: the real content lives in an AES-GCM vault that only the password can open.
//    Arriving with the password it opens by itself; opened directly, it asks for it.
// Nothing here knows the password.
(() => {
  const gate = document.getElementById('gate');
  if (!gate) return;
  const vaultEl = document.getElementById('vault');
  const app = document.getElementById('app');
  const onCase = !!(vaultEl && app);
  const TARGET = 'banca.html';
  const form = gate.querySelector('form');
  const input = gate.querySelector('input');
  const field = gate.querySelector('.g-field');
  const err = gate.querySelector('.g-err');
  const btn = gate.querySelector('button[type=submit]');
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  let unlocked = false;

  const decrypt = async (v, pw) => {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(v.s), iterations: v.i, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(v.n) }, key, b64(v.c)));
  };
  const vaultOf = async () => {
    if (onCase) return JSON.parse(vaultEl.textContent);
    const html = await (await fetch(TARGET)).text();
    return JSON.parse(html.match(/<script id="vault"[^>]*>([\s\S]*?)<\/script>/)[1]);
  };

  const reveal = (html) => {
    const swap = () => {
      unlocked = true;
      app.innerHTML = html;
      if (gate.open) gate.close();
      gate.remove();
      app.querySelectorAll('*').forEach((el) => el.classList.add('in'));
      // The case carries its own Spanish copy inside the encrypted content.
      const es = app.querySelector('script.case-es');
      if (es) Object.assign(window.I18N_ES || {}, JSON.parse(es.textContent));
      window.i18nAdd?.(app);
      window.fxAdd?.(app);
    };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(swap).types?.add('plain');
    } else swap();
  };

  const fail = (msg) => {
    if (msg) err.textContent = msg;
    err.hidden = false;
    field.classList.add('err');
    input.select();
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    field.classList.remove('err');
    const pw = input.value.trim().toLowerCase();
    if (!pw) return fail();
    if (!window.crypto?.subtle) return fail('Open this page over https');
    btn.disabled = true;
    try {
      const html = await decrypt(await vaultOf(), pw);
      gate.classList.add('ok');                    // the padlock opens before moving on
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((r) => setTimeout(r, 600));
      if (!gate.open) return;                      // closed during the animation
      if (onCase) reveal(html);
      else {
        try { sessionStorage.setItem('bk', pw); } catch (x) {}
        gate.close();
        location.href = TARGET;
      }
    } catch (x) {
      fail();
    } finally {
      btn.disabled = false;
    }
  });
  input.addEventListener('input', () => { err.hidden = true; field.classList.remove('err'); });
  gate.querySelector('.g-close').addEventListener('click', () => gate.close());

  const openDialog = () => {
    err.hidden = true; field.classList.remove('err'); input.value = '';
    gate.classList.remove('ok');
    gate.showModal();
    input.focus();
  };
  document.addEventListener('DOMContentLoaded', () => {
    if (document.documentElement.lang === 'es') input.placeholder = (window.I18N_ES || {})['Password'] || input.placeholder;
  });

  if (!onCase) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[data-gate]');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      openDialog();
    });
    return;
  }

  // On the case page: closing the dialog without the password goes back where the visitor came from.
  gate.addEventListener('close', () => {
    if (unlocked) return;
    if (history.length > 1 && document.referrer) history.back();
    else location.href = 'work.html';
  });

  // Arrived from Work with the password: wait for the thumbnail → hero transition, then open.
  let stored = null;
  try { stored = sessionStorage.getItem('bk'); sessionStorage.removeItem('bk'); } catch (x) {}
  if (stored && window.crypto?.subtle) {
    const arrived = new Promise((res) => {
      addEventListener('pagereveal', (e) => (e.viewTransition ? e.viewTransition.finished.then(res, res) : res()));
      setTimeout(res, 1500);
    });
    Promise.all([decrypt(JSON.parse(vaultEl.textContent), stored), arrived])
      .then(([html]) => reveal(html))
      .catch(openDialog);
  } else openDialog();
})();
