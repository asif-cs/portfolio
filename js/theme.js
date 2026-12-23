// Runs before first paint so the page never flashes the wrong theme.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage can be blocked */ }
  if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
})();
