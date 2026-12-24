{
  const root = document.documentElement;
  const $ = s => document.querySelector(s);

  /* Theme: dark unless the visitor chooses light. */
  const toggle = $('#theme');
  const isDark = () => root.dataset.theme !== 'light';
  const sync = () => toggle.setAttribute('aria-pressed', isDark());
  toggle.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* choice lasts for this visit */ }
    sync();
  });
  sync();

  /* Mark the section being read. */
  const links = [...document.querySelectorAll('.top nav a')].filter(a => a.getAttribute('href').startsWith('#'));
  const spy = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const link = links.find(a => a.hash === `#${target.id}`);
      if (isIntersecting) link?.setAttribute('aria-current', 'true');
      else link?.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  links.forEach(a => spy.observe($(a.hash)));

  /* One project is open at a time. Closing one above would move the page, so `still` is held where it is. */
  let printing = false;
  const only = (box, still) => {
    const others = [...document.querySelectorAll('.project[open]')].filter(p => p !== box);
    if (printing || !others.length) return;
    const top = still.getBoundingClientRect().top;
    others.forEach(p => { p.open = false; });
    const moved = still.getBoundingClientRect().top - top;
    if (moved) scrollBy({ top: moved, behavior: 'instant' });
  };
  /* An opened project unfolds while its title slides up under the menu, which leaves the most room for the rest.
     The browser's own smooth scroll is too short in Safari, and starts only after the project has popped open. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let gliding = 0;
  const stop = () => { cancelAnimationFrame(gliding); };
  for (const input of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(input, stop, { passive: true });
  const unfold = box => {
    stop();
    if (calm.matches) { box.scrollIntoView({ behavior: 'instant' }); return; }
    const inside = box.querySelector('.inside'), time = 700;
    inside.animate([{ height: 0, opacity: 0, overflow: 'clip' }, { height: `${inside.offsetHeight}px`, opacity: 1, overflow: 'clip' }], { duration: time, easing: 'cubic-bezier(.3, 0, .1, 1)' });
    const from = box.getBoundingClientRect().top, to = parseFloat(getComputedStyle(root).scrollPaddingTop), start = performance.now();
    const step = now => {
      const t = Math.min(1, Math.max(0, now - start) / time), eased = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollBy({ top: box.getBoundingClientRect().top - (from + (to - from) * eased), behavior: 'instant' });
      if (t < 1) gliding = requestAnimationFrame(step);
    };
    gliding = requestAnimationFrame(step);
  };
  for (const box of document.querySelectorAll('.project')) {
    const row = box.querySelector('summary');
    row.addEventListener('click', e => {
      if (box.open) return;
      e.preventDefault();
      only(box, row);
      box.open = true;
      unfold(box);
    });
    // Browsers can also open one by themselves, for a word found with the page search.
    box.addEventListener('toggle', () => { if (box.open) only(box, row); });
  }

  /* The small name in the bar shows only once the big one has gone under it. */
  const big = $('.over') && $('.hero h1');
  if (big) new IntersectionObserver(([e]) => $('.top').classList.toggle('over', e.isIntersecting), { rootMargin: '-72px 0px 0px' }).observe(big);

  /* A link to a project, or to something inside one, opens it first. */
  const reveal = (hash, link) => {
    const target = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    const box = target && target.closest('.project');
    if (!box) return null;
    only(box, link || box);
    box.open = true;
    return target;
  };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) reveal(a.hash, a); });
  // Two frames on, the browser has finished following the link itself.
  const follow = () => { const target = reveal(location.hash); if (target) requestAnimationFrame(() => requestAnimationFrame(() => target.scrollIntoView())); };
  addEventListener('hashchange', follow);
  follow();

  /* Printed, the page is a CV, so every project is open. */
  let opened = [];
  addEventListener('beforeprint', () => { printing = true; opened = [...document.querySelectorAll('details:not([open])')]; opened.forEach(d => { d.open = true; }); });
  addEventListener('afterprint', () => { opened.forEach(d => { d.open = false; }); printing = false; });

  /* Wall screens play their slides, only while visible, and never if motion is unwelcome. */
  for (const wall of document.querySelectorAll('[data-player]')) {
    const slides = [...wall.querySelectorAll('img')], button = wall.querySelector('button');
    let at = 0, playing = !calm.matches, seen = false, timer;
    const show = n => { at = n % slides.length; slides.forEach((s, i) => { s.classList.toggle('on', i === at); s.setAttribute('aria-hidden', i !== at); }); };
    const run = () => {
      clearInterval(timer);
      if (playing && seen) timer = setInterval(() => show(at + 1), 4000);
      button.textContent = playing ? 'Pause' : 'Play';
    };
    button.addEventListener('click', () => { playing = !playing; if (playing) show(at + 1); run(); });
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) slides.forEach(s => { s.loading = 'eager'; });
      run();
    });
    watch.observe(wall);
    show(0);
  }
}
