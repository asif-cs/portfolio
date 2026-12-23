// JavaScript port of Hack Camp's app/Sanitizer.php, plus the "attack it" panel that shows its work.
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
      if (value && CSS.has(prop) && !/url|expression|javascript|[\\<>{}@]/i.test(value)) rules.push({ prop, value, keep: true });
      else rules.push({ prop, value });
    }
    return rules;
  };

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
    walk(new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}`, 'text/html').body, result);
    return { result, pieces, reasons: [...reasons] };
  };
  globalThis.cleanHtml = clean;

  const box = document.querySelector('[data-attack]');
  if (box) {
    const attacks = {
      script: '<b>Lunch is at 12</b><script>location = "https://evil.example"</script>',
      image: '<p>Welcome, visitors</p><img src="x" onerror="alert(document.cookie)">',
      link: '<a href="javascript:alert(1)">Win a prize</a> at the front desk',
      cover: '<div style="position:fixed; inset:0; color:red; background:url(//evil.example)">Pay your invoice here</div>',
      svg: '<h2>Fire drill at 11:00</h2><svg onload="alert(1)"><circle r="40"/></svg>',
      handler: '<span onmouseover="steal()" style="font-weight:700">Hover over me</span>'
    };
    const input = box.querySelector('textarea'), cuts = box.querySelector('[data-cuts]'), wall = box.querySelector('[data-wall]'), why = box.querySelector('[data-why]');
    const paint = () => {
      const { result, pieces, reasons } = clean(input.value);
      cuts.replaceChildren(...pieces.map(({ text, cut }) => {
        const n = document.createElement(cut ? 'del' : 'span');
        n.textContent = text;
        return n;
      }));
      wall.replaceChildren(result);
      wall.classList.toggle('blank', !wall.textContent.trim());
      why.replaceChildren(...(reasons.length ? reasons.slice(0, 5) : ['Nothing to remove']).map(r => {
        const li = document.createElement('li');
        li.textContent = r;
        return li;
      }));
      for (const b of box.querySelectorAll('[data-try]')) b.setAttribute('aria-pressed', attacks[b.dataset.try] === input.value);
    };
    box.addEventListener('click', e => {
      const key = e.target.closest('[data-try]')?.dataset.try;
      if (key) { input.value = attacks[key]; paint(); }
    });
    input.addEventListener('input', paint);
    input.value = attacks.image;
    paint();
  }
}
