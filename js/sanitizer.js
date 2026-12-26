// JavaScript port of Morson Dashboard's app/Sanitizer.php. The attack demo in js/demos.js uses it.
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

  /** Returns the clean nodes, and whether anything was cut. */
  globalThis.cleanHtml = html => {
    let cut = false;
    const walk = (from, to) => {
      for (const node of from.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) { to.append(node.data); continue; }
        const tag = node.nodeName.toLowerCase();
        // These go with everything inside them.
        if (node.nodeType !== Node.ELEMENT_NODE || DROP.has(tag)) { cut = true; continue; }
        // Of any other tag that isn't allowed, the contents stay.
        if (!TAGS.has(tag)) { cut = true; walk(node, to); continue; }
        const out = document.createElement(tag);
        for (const { name, value } of node.attributes) {
          if (name === 'style') for (const rule of css(value)) { if (rule.keep) out.style.setProperty(rule.prop, rule.value); else cut = true; }
          else if (tag === 'font' && ['color', 'size', 'face'].includes(name)) out.setAttribute(name, value);
          else cut = true;
        }
        walk(node, out);
        to.append(out);
      }
    };
    const result = document.createDocumentFragment();
    walk(parse(`<!DOCTYPE html><body>${html}`), result);
    return { result, cut };
  };
}
