{
  const root = document.documentElement;
  const $ = s => document.querySelector(s);

  /* Theme: follows the system until the visitor chooses. */
  const system = matchMedia('(prefers-color-scheme: dark)');
  const toggle = $('#theme');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : system.matches);
  const sync = () => toggle.setAttribute('aria-pressed', isDark());
  toggle.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* choice lasts for this visit */ }
    sync();
  });
  system.addEventListener('change', sync);
  sync();

  /* Mark the section being read. */
  const links = [...document.querySelectorAll('.top nav a')];
  const spy = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const link = links.find(a => a.hash === `#${target.id}`);
      if (isIntersecting) link?.setAttribute('aria-current', 'true');
      else link?.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  links.forEach(a => spy.observe($(a.hash)));

  $('[data-print]').addEventListener('click', () => print());
}
