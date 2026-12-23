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

  /* Contact */
  const copy = $('[data-copy]');
  copy.addEventListener('click', async () => {
    const label = copy.textContent;
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
      copy.textContent = 'Address copied';
    } catch {
      getSelection().selectAllChildren($('.mail a'));
      copy.textContent = 'Press Ctrl or ⌘ + C';
    }
    copy.disabled = true;
    setTimeout(() => { copy.textContent = label; copy.disabled = false; }, 2000);
  });

  const form = $('#contact-form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const body = encodeURIComponent(form.message.value);
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${body}`;
    // The text stays put, in case no email app is set up.
    form.querySelector('[role=status]').textContent = 'Nothing opened? Copy the address and send your message from there.';
  });
}
