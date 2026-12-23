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

  $('[data-print]')?.addEventListener('click', () => print());

  /* Wall screens play their slides, only while visible, and never if motion is unwelcome. */
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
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
