// Makes this browser attempt what the security policy forbids, and reports what really happened.
{
  const box = document.querySelector('[data-audit]');
  const elsewhere = 'https://example.com/';
  const wait = ms => new Promise(done => { setTimeout(done, ms); });

  // Each returns true only if the forbidden thing worked.
  const attempts = {
    handler() {
      const button = document.createElement('button');
      let ran = false;
      addEventListener('audit-ran', () => { ran = true; }, { once: true });
      button.setAttribute('onclick', 'window.dispatchEvent(new Event("audit-ran"))');
      button.click();
      return ran;
    },
    eval: () => new Function('return true')(),
    html() {
      const n = document.createElement('div');
      n.innerHTML = '<b>text</b>';
      return n.childElementCount > 0;
    },
    image: () => new Promise(done => {
      const img = new Image();
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = `${elsewhere}audit.png`;
    }),
    send: () => fetch(elsewhere, { method: 'POST', mode: 'no-cors', body: 'audit' }).then(() => true)
  };

  const names = { 'require-trusted-types-for': 'Trusted Types' };
  const attempt = async key => {
    let rule = '';
    const note = e => { rule ||= e.effectiveDirective || e.violatedDirective; };
    document.addEventListener('securitypolicyviolation', note);
    let worked = false;
    try { worked = await Promise.race([attempts[key](), wait(3000)]); } catch { /* refusals often arrive as errors */ }
    for (let i = 0; i < 10 && !rule && !worked; i++) await wait(30); // the report can follow the refusal
    document.removeEventListener('securitypolicyviolation', note);
    return { worked: !!worked, rule };
  };

  // What this page has fetched so far, before the attempts add anything.
  const visit = () => {
    const files = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')];
    const outside = files.filter(f => new URL(f.name, location).origin !== location.origin).length;
    const size = Math.round(files.reduce((n, f) => n + (f.encodedBodySize || 0), 0) / 1024);
    const cookies = document.cookie ? document.cookie.split(';').length : 0;
    return `Your visit so far: ${files.length} files (${size} KB), ${outside} from other sites, ${cookies} cookies.`;
  };

  const run = box.querySelector('[data-run]'), tally = box.querySelector('[data-tally]'), rows = [...box.querySelectorAll('[data-test]')];
  let before;
  run.addEventListener('click', async () => {
    if (run.getAttribute('aria-disabled') === 'true') return;
    run.setAttribute('aria-disabled', 'true');
    before ??= visit();
    tally.textContent = 'Trying…';
    for (const row of rows) { row.className = ''; row.querySelector('[data-verdict]').textContent = ''; }
    let stopped = 0, unknown = 0;
    for (const row of rows) {
      const { worked, rule } = await attempt(row.dataset.test);
      const old = worked && row.dataset.test === 'html' && !globalThis.trustedTypes;
      const blocked = !worked && !!rule;
      row.className = blocked ? 'blocked' : old || !worked ? 'unsure' : 'open';
      row.querySelector('[data-verdict]').textContent = blocked ? `Blocked by ${names[rule] || rule}` : old ? 'This browser can’t enforce this one yet' : worked ? 'Not blocked' : 'Failed, but not because of the policy';
      if (blocked) stopped++; else if (!worked || old) unknown++;
      await wait(180);
    }
    tally.textContent = `${stopped} of ${rows.length} blocked${unknown ? `, ${unknown} not tested` : ''}. ${before}`;
    run.textContent = 'Try again';
    run.removeAttribute('aria-disabled');
  });
}
