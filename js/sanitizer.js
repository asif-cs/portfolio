// JavaScript port of Morson Dashboard's app/Sanitizer.php, plus the "attack it" panel that shows its work.
// Input is parsed into an inert document, and output is built node by node, so nothing typed here can run.
{
  const TAGS = new Set('b strong i em u s strike br div p span font ul ol li sub sup small h1 h2 h3 h4'.split(' '));
  const DROP = new Set('script style iframe object embed template noscript svg math link meta title textarea select'.split(' '));
  const CSS = new Set('color background-color font-size font-weight font-style font-family text-align text-decoration text-decoration-line line-height letter-spacing'.split(' '));

  const css = style => {
    const rules = [];
    for (const rule of style.split(';')) {
      const at = rule.indexOf(':');
      const prop = (at < 0 ? rule : rule.slice(0, at)).trim().toLowerCase(), value = at < 0 ? '' : rule.slice(at + 1).trim();
      if (!prop) continue;
      rules.push({ prop, value, keep: !!value && CSS.has(prop) && !/url|expression|javascript|[\\<>{}@]/i.test(value) });
    }
    return rules;
  };

  // The site's policy lets only this function turn text into HTML, and only into a document that can't run anything.
  const policy = globalThis.trustedTypes?.createPolicy('sanitiser', { createHTML: s => s });
  const parse = html => new DOMParser().parseFromString(policy ? policy.createHTML(html) : html, 'text/html').body;

  /** Returns the clean nodes, and every piece of the input marked as kept or cut. */
  const clean = html => {
    const pieces = [], reasons = new Set();
    const put = (text, cut) => { if (text) pieces.push({ text, cut: !!cut }); };
    const walk = (from, to) => {
      for (const node of from.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) { put(node.data); to.append(node.data); continue; }
        const tag = node.nodeName.toLowerCase();
        if (node.nodeType !== Node.ELEMENT_NODE || DROP.has(tag)) {
          put(node.outerHTML ?? `<!--${node.data}-->`, true);
          reasons.add(node.outerHTML ? `<${tag}> removed with everything inside it` : 'Comment removed');
          continue;
        }
        const known = TAGS.has(tag), out = known ? document.createElement(tag) : to;
        if (!known) reasons.add(`<${tag}> is not on the allowlist${node.textContent ? ', so only the text inside it stays' : ''}`);
        put(`<${tag}`, !known);
        for (const { name, value } of node.attributes) {
          const allowed = known && (name === 'style' || (tag === 'font' && ['color', 'size', 'face'].includes(name)));
          if (!allowed) { put(` ${name}="${value}"`, true); if (known) reasons.add(`${name} removed from <${tag}>`); continue; }
          if (name !== 'style') { put(` ${name}="${value}"`); out.setAttribute(name, value); continue; }
          const rules = css(value), empty = !rules.some(r => r.keep);
          put(' style="', empty);
          rules.forEach(({ prop, value, keep }, i) => {
            put(`${i ? ' ' : ''}${prop}: ${value};`, !keep);
            if (keep) out.style.setProperty(prop, value);
            else reasons.add(`Style “${prop}” removed`);
          });
          put('"', empty);
        }
        put('>', !known);
        walk(node, out);
        if (node.outerHTML.endsWith(`</${tag}>`)) put(`</${tag}>`, !known);
        if (known) to.append(out);
      }
    };
    const result = document.createDocumentFragment();
    walk(parse(`<!DOCTYPE html><body>${html}`), result);
    return { result, pieces, reasons: [...reasons] };
  };
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  const marked = pieces => pieces.map(({ text, cut }) => el(cut ? 'del' : 'span', text));
  globalThis.cleanHtml = clean;
  globalThis.markCuts = marked;

  const box = document.querySelector('[data-attack]');
  if (box) {
    // `drawn` is a picture of what the attack is written to do. Nothing here runs it.
    const dialog = text => { const n = el('div', null, 'dialog'); n.append(el('p', text), el('span', 'OK')); return n; };
    const attacks = {
      image: {
        html: '<p>Welcome, visitors</p><img src="x" onerror="alert(\'This screen is mine now\')">',
        drawn: () => [el('p', 'Welcome, visitors'), dialog('This screen is mine now')],
        effect: 'The picture is missing on purpose. When it fails to load, the attacker’s code runs.'
      },
      script: {
        html: '<b>Lunch is at 12</b><script>location = "https://evil.example"</script>',
        drawn: () => { const n = el('div', null, 'page'); n.append(el('span', 'evil.example'), el('p', 'Any page the attacker likes')); return [n]; },
        effect: 'The screen leaves the slideshow and opens the attacker’s site.'
      },
      link: {
        html: '<a href="javascript:alert(1)">Win a prize</a> at the front desk',
        drawn: () => { const p = el('p'); p.append(el('u', 'Win a prize'), ' at the front desk'); return [p]; },
        effect: 'It looks like a link, but clicking it runs the attacker’s code.'
      },
      cover: {
        html: '<div style="position:fixed; inset:0; color:white; background:url(//evil.example/red.png)">Pay your invoice here</div>',
        drawn: () => [el('div', 'Pay your invoice here', 'cover')],
        effect: 'No code needed. The styles stretch a fake notice over the whole screen.'
      },
      svg: {
        html: '<h2>Fire drill at 11:00</h2><svg onload="alert(\'Drill cancelled\')"><circle r="40"/></svg>',
        drawn: () => [el('h2', 'Fire drill at 11:00'), dialog('Drill cancelled')],
        effect: 'Drawings can carry code too. This one runs as soon as it appears.'
      },
      handler: {
        html: '<span onmouseover="steal()" style="font-weight:700">Hover over me</span>',
        drawn: () => [el('b', 'Hover over me', 'trap')],
        effect: 'The screen looks normal until a mouse passes over the words. Then the code runs.'
      }
    };
    const input = box.querySelector('textarea'), cuts = box.querySelector('[data-cuts]'), wall = box.querySelector('[data-wall]'), why = box.querySelector('[data-why]'), aside = box.querySelector('[data-aside]');
    const paint = () => {
      const { result, pieces, reasons } = clean(input.value);
      const off = box.querySelector('[name=sanitiser]:checked').value === 'Off';
      const known = Object.values(attacks).find(a => a.html === input.value);
      cuts.replaceChildren(...marked(pieces));
      wall.replaceChildren(...(off ? known ? known.drawn() : [el('pre', input.value)] : [result]));
      wall.classList.toggle('blank', !wall.textContent.trim());
      box.classList.toggle('off', off);
      aside.textContent = !off ? reasons.length ? 'Safe. Only what’s on the allowlist got here.' : 'Safe. There was nothing to remove.'
        : known ? `${known.effect} (Drawn here, not run.)` : 'Without cleaning, a screen would run this as it stands. This page won’t, so here it is as text.';
      why.replaceChildren(...(reasons.length ? reasons.slice(0, 5) : ['Nothing to remove']).map(r => el('li', r)));
      for (const b of box.querySelectorAll('[data-try]')) b.setAttribute('aria-pressed', attacks[b.dataset.try].html === input.value);
    };
    box.addEventListener('click', e => {
      const key = e.target.closest('[data-try]')?.dataset.try;
      if (key) { input.value = attacks[key].html; paint(); }
    });
    box.addEventListener('change', paint);
    input.addEventListener('input', paint);
    input.value = attacks.image.html;
    paint();
  }
}
