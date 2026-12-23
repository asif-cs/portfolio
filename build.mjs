// Renders portfolio.json and hack-camp.json into index.html, hack-camp.html and 404.html. No dependencies: `node build.mjs`
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('portfolio.json', root), 'utf8'));
const hc = JSON.parse(readFileSync(new URL('hack-camp.json', root), 'utf8'));
const { metadata: meta, personalInfo: me } = d;
const name = `${me.firstName} ${me.lastName}`;
const warnings = [];

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const each = (list, fn) => list.map(fn).join('');

// A link is only published once it has a real destination.
const live = (links, owner) => links.filter(({ name, url }) => {
  if (/^(https:|mailto:)/.test(url) || /^[\w-]+\.html$/.test(url)) return true;
  warnings.push(`${owner}: "${name}" has no URL yet, so it is hidden`);
  return false;
});
const socials = live(me.socials, 'Social links');
const link = ({ name, url }) => `<a href="${esc(url)}"${/^https:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(name)}</a>`;
const image = src => { if (!existsSync(new URL(src, root))) throw new Error(`${src} does not exist`); return esc(src); };

/* ---------- Project models. Behaviour lives in js/demos.js ---------- */
const demos = {
  access: () => `
    <fieldset class="seg"><legend>Signed in as</legend>${each(['Viewer', 'Member', 'Owner'], (r, i) =>
      `<label><input type="radio" name="role" value="${r}"${i ? '' : ' checked'}><span>${r}</span></label>`)}</fieldset>
    <div class="doc"><b>Group project notes</b><ul data-lines><li>Interview two more students</li><li>Draft the database schema</li></ul></div>
    <div class="acts">${each(['Read', 'Edit', 'Share', 'Delete'], a => `<button type="button" data-act="${a}">${a}</button>`)}</div>
    <ol class="log" data-log aria-live="polite" aria-label="Access log"><li>Access log: nothing requested yet</li></ol>`,

  chargers: () => `
    <canvas data-field tabindex="0" role="img" aria-label="1,000 mock chargers scattered across a field. Use the arrow keys to move the search point."></canvas>
    <div class="found"><ol data-near></ol><p><button type="button" data-gen>Generate a new 1,000</button> <span data-time></span></p></div>`,

  checkin: () => `
    <fieldset class="seg"><legend class="sr">Language</legend>
      <label><input type="radio" name="lang" value="en" checked><span>English</span></label>
      <label><input type="radio" name="lang" value="cy"><span lang="cy">Cymraeg</span></label></fieldset>
    <div class="kiosk" data-kiosk lang="en"><div class="qr"><img src="media/img/qr.svg" width="150" height="150" alt="QR code reading: Croeso! Welcome!"></div>
      <div aria-live="polite"><b data-t="hello">Welcome</b><p data-t="help">Hold your QR code up to the scanner.</p></div>
      <button type="button" data-t="scan">Scan code</button></div>`,

  library: () => `
    <label class="find"><span>Search the library</span><input type="search" id="library-search" autocomplete="off" placeholder="Try “code” or “film”"></label>
    <ul class="shelf" data-shelf tabindex="0" aria-label="Library items"></ul><p data-total aria-live="polite"></p>`,

  conflict: () => `
    ${each([['Reception computer', 'Fire drill at 11:30'], ['Your laptop', 'Fire drill at 2pm']], ([who, text], i) => `<div class="desk" data-desk role="group" aria-label="${who}">
      <label for="desk-${i}">${who}</label><input id="desk-${i}" type="text" maxlength="60" autocomplete="off" value="${text}">
      <p data-say aria-live="polite"></p><p class="acts"><button type="button" data-save>Save</button></p>
      <p class="acts" data-ask hidden><button type="button" data-mine>Keep my version</button><button type="button" data-theirs>Load theirs</button></p></div>`)}
    <div class="stored"><span>On the server</span><b data-stored></b><span data-rev></span></div>`,

  responsive: () => `
    <label class="size"><span>Page width <output data-w></output></span><input type="range" id="page-width" min="0" max="100" value="100"></label>
    <div class="stage"><div class="page" data-page aria-hidden="true"><header><b>Asif</b><i></i><i></i><i></i></header>
      <div class="lead"><span></span><p><i></i><i></i><i></i></p></div><div class="trio"><span></span><span></span><span></span></div></div></div>`
};

const media = m => m.type === 'video'
  ? `<figure><video src="${esc(m.src)}" controls muted playsinline preload="none"${m.poster ? ` poster="${esc(m.poster)}"` : ''} aria-label="${esc(m.alt)}"></video>${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`
  : `<figure><img src="${esc(m.src)}" alt="${esc(m.alt)}" loading="lazy">${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;

/* ---------- The lead project: the real editor, with a wall screen playing in front ---------- */
const lead = d.projects.items.find(p => p.editor);
const player = `<div class="tv" data-player role="group" aria-label="Slideshow, as a screen shows it"><div class="glass">${each(lead.screens, (s, i) =>
  `<img src="${image(s.src)}" width="1280" height="720" alt="${esc(s.alt)}" loading="lazy"${i ? '' : ' class="on"'}>`)}</div><button type="button" class="js-only">Pause</button></div>`;
const scene = eager => `<figure class="scene"><img class="editor" src="${image(lead.editor.src)}" srcset="${image(lead.editor.small)} 1100w, ${image(lead.editor.src)} 2000w" sizes="(max-width: 760px) 100vw, 1060px" width="2000" height="1250" alt="${esc(lead.editor.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
    ${player}<figcaption>${esc(lead.caption)}</figcaption></figure>`;
const leadProject = p => `
<section class="lead-project band" id="${esc(p.id)}" aria-labelledby="h-lead">
  <p class="print-only print-head">Projects</p>
  <div class="intro"><h2 id="h-lead">${esc(p.title)}</h2><div><p class="big">${esc(p.lead)}</p><p>${esc(p.summary)}</p>
    <p class="go">${each(live(p.links, p.title), (l, i) => link(l).replace('<a ', `<a class="btn${i ? ' quiet' : ''}" `))}</p></div></div>
  ${scene()}
  <ul class="points">${each(p.points, x => `<li>${esc(x)}</li>`)}</ul>
</section>
<section class="attack-band" id="attack" aria-labelledby="h-attack"><div class="band">
  <div class="head"><h2 id="h-attack">${esc(d.attack.title)}</h2><p>${esc(d.attack.intro)}</p></div>
  <noscript><p>This part needs JavaScript.</p></noscript>
  <div class="attack js-only" data-attack>
    <div class="in"><label for="attack-input">Your slide text, as HTML</label><textarea id="attack-input" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="tries" role="group" aria-label="Example attacks">${each([['image', 'Broken image'], ['script', 'Script'], ['link', 'Link'], ['cover', 'Fake notice'], ['svg', 'Drawing'], ['handler', 'Hover trap']], ([k, n]) => `<button type="button" data-try="${k}" aria-pressed="false">${n}</button>`)}</div></div>
    <div class="cut"><h3>What the sanitiser cuts</h3><p class="code" data-cuts></p><ul data-why aria-live="polite"></ul></div>
    <div class="out"><h3>What the screen shows</h3><div class="tv"><div class="glass wall" data-wall></div></div></div>
  </div></div>
</section>`;

const project = p => {
  const links = live(p.links, p.title);
  for (const m of p.media) if (!existsSync(new URL(m.src, root))) throw new Error(`${p.title}: ${m.src} does not exist`);
  const demo = p.demo ? `<div class="demo ${esc(p.demo)}" data-demo="${esc(p.demo)}" role="group" aria-label="Working model: ${esc(p.title)}">${demos[p.demo]()}
      <p class="hint">${esc(p.demoHint)}</p></div>` : '';
  return `
  <article class="project" id="${esc(p.id)}">
    <div class="shown">${each(p.media, media)}${demo}</div>
    <div class="told"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
      <ul class="points">${each(p.points, x => `<li>${esc(x)}</li>`)}</ul>
      <div class="foot"><ul class="chips">${each(p.tags, t => `<li>${esc(t)}</li>`)}</ul>${links.length ? `<p class="links">${each(links, link)}</p>` : ''}</div></div>
  </article>`;
};

/* ---------- Timeline, drawn to scale ---------- */
const month = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
const today = new Date();
const now = today.getFullYear() * 12 + today.getMonth() + 1;
const t0 = Math.min(...d.timeline.items.map(i => month(i.start)));
const pct = m => +((m - t0) / (now - t0) * 100).toFixed(2);
const years = [];
for (let y = Math.ceil(t0 / 12); y * 12 < now - 5; y++) years.push(y);
const grid = each(years, y => `<line x1="${pct(y * 12)}%" x2="${pct(y * 12)}%" y1="0" y2="100%"/>`);
const stop = i => {
  const a = pct(month(i.start)), b = i.end ? pct(month(i.end) + 1) : 100;
  return `
    <li class="${i.kind}">
      <div class="who"><h3>${esc(i.title)}</h3><p>${esc(i.place)}</p><p class="when">${esc(i.period)}</p></div>
      <div class="ran"><svg class="bar" aria-hidden="true">${grid}<rect x="${a}%" y="8" width="${+(b - a).toFixed(2)}%" height="20"${b - a < 2.5 ? ' class="dot"' : ''}/></svg>
        <ul class="points">${each(i.points, x => `<li>${esc(x)}</li>`)}</ul></div>
    </li>`;
};

// Ways to get in touch: the first is the main button. An `email` in personalInfo would lead, if set.
const reach = each([...(me.email ? [{ name: 'Email me', url: `mailto:${me.email}` }] : []), ...socials], (s, i) =>
  link(s).replace('<a ', `<a class="btn${i ? ' quiet' : ''}" `));

const base = meta.siteUrl ? meta.siteUrl.replace(/\/?$/, '/') : '';
if (!base) warnings.push('metadata.siteUrl is empty: set it to your domain so shared links show the preview image');
const person = {
  '@context': 'https://schema.org', '@type': 'Person', name, ...(me.email && { email: `mailto:${me.email}` }), description: meta.siteDescription,
  alumniOf: d.timeline.items.filter(i => i.kind === 'education').map(i => ({ '@type': 'EducationalOrganization', name: i.place })),
  knowsAbout: Object.values(d.skills.groups).flat(), sameAs: socials.map(s => s.url), ...(base && { url: base })
};
// No inline code or styles, nothing from other origins.
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; media-src 'self'; form-action 'none'; base-uri 'none'";
const updated = new Date(`${meta.lastUpdated}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const page = ({ title, description, path = '', body, scripts = [], nav, under = false, at = '', noindex = false }) => `<!DOCTYPE html>
<!-- Generated by build.mjs. Edit the JSON files or build.mjs, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#10110f">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(base)}media/img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
${base && !noindex ? `<meta property="og:url" content="${esc(base + path)}">\n<link rel="canonical" href="${esc(base + path)}">\n` : ''}<link rel="icon" href="${at}media/img/icon.svg" type="image/svg+xml">
${each(['sora', 'manrope'], f => `<link rel="preload" href="${at}fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>\n`)}<link rel="stylesheet" href="${at}css/style.css">
<script src="${at}js/theme.js"></script>
${each(['site', ...scripts], f => `<script src="${at}js/${f}.js" defer></script>\n`)}${path ? '' : `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>\n`}</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top">
  <a class="home" href="${under ? '#home' : `${at || './'}index.html`}">${esc(name)}</a>
  <nav aria-label="Main">${each(nav, ([n, h]) => `<a href="${h}">${n}</a>`)}</nav>
  <button type="button" id="theme" class="js-only" aria-label="Dark theme" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z"/></svg></button>
</header>
<main id="main" tabindex="-1">
${body}</main>
<footer><div class="band"><p>© ${today.getFullYear()} ${esc(name)}. Updated ${updated}.</p>
<p>No cookies, no trackers, and nothing loaded from other sites. A content security policy enforces it.</p></div></footer>
</body>
</html>
`;

const home = `<section class="hero" id="home">
  <div class="plate">
    <h1>${esc(name)}</h1>
    <p class="lede">${esc(me.headline)}</p>
    <p class="go">${reach}<button type="button" class="btn quiet js-only" data-print>Print my CV</button></p>
    <p class="print-only">${[me.email, ...socials.map(s => s.url.replace('https://', ''))].filter(Boolean).map(esc).join(' | ')}</p>
  </div>
  <picture><source type="image/webp" srcset="media/img/portrait-640.webp 640w, media/img/portrait-1100.webp 1100w" sizes="(max-width: 760px) 100vw, 780px">
    <img src="media/img/portrait-1100.jpg" width="1100" height="1278" alt="Portrait of ${esc(name)}" fetchpriority="high"></picture>
</section>

<section class="about band" id="about" aria-label="About">${each(d.about, p => `<p>${esc(p)}</p>`)}</section>

<div id="projects">${leadProject(lead)}</div>

<section class="band" id="more" aria-labelledby="h-projects">
  <div class="head"><h2 id="h-projects">${esc(d.projects.title)}</h2><p class="js-only">${esc(d.projects.intro)}</p></div>
  <div class="projects">${each(d.projects.items.filter(p => p !== lead), project)}
  </div>
</section>

<section class="band line" id="experience" aria-labelledby="h-time">
  <div class="head"><h2 id="h-time">${esc(d.timeline.title)}</h2><p>${esc(d.timeline.intro)}</p></div>
  <div class="axis" aria-hidden="true"><svg>${each(years, y => `<text x="${pct(y * 12)}%" y="18"${y % 2 ? ' class="odd"' : ''}>${y}</text>`)}</svg></div>
  <ol class="stops">${each(d.timeline.items, stop)}
  </ol>
  <p class="note">${esc(d.timeline.note)}</p>
</section>

<section class="band" id="skills" aria-labelledby="h-skills">
  <div class="head"><h2 id="h-skills">${esc(d.skills.title)}</h2></div>
  <dl class="skills">${each(Object.entries(d.skills.groups), ([g, list]) => `
    <div><dt>${esc(g)}</dt><dd><ul class="chips">${each(list, s => `<li>${esc(s)}</li>`)}</ul></dd></div>`)}
  </dl>
</section>

<section class="contact" id="contact" aria-labelledby="h-contact">
  <div class="band"><h2 id="h-contact">${esc(d.contact.title)}</h2><p>${esc(d.contact.intro)}</p><p class="go">${reach}</p></div>
</section>
`;

/* ---------- Case study ---------- */
const file = f => `<a href="${esc(hc.repo)}/blob/main/${esc(f)}" target="_blank" rel="noopener noreferrer">${esc(f.split('/').pop())}</a>`;
const checks = hc.tests.groups.reduce((n, g) => n + g[1], 0);
const study = `<section class="study-top"><div class="band">
  <h1>${esc(hc.headline)}</h1>
  <div class="split"><p class="big">${esc(hc.summary)}</p>
  <dl>${each(hc.facts, ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)}</dl></div>
  <p class="go"><a class="btn" href="${esc(hc.repo)}" target="_blank" rel="noopener noreferrer">Source code</a><a class="btn quiet" href="index.html#attack">Attack the sanitiser</a></p>
  ${scene(true)}
</div></section>

<section class="band" id="path" aria-labelledby="h-path">
  <div class="head"><h2 id="h-path">${esc(hc.path.title)}</h2><p>${esc(hc.path.intro)}</p></div>
  <ol class="path">${each(hc.path.steps, ([t, x, f]) => `<li><h3>${esc(t)}</h3><p>${esc(x)}</p><p class="src">${file(f)}</p></li>`)}</ol>
</section>

<section class="band" id="conflict" aria-labelledby="h-conflict">
  <div class="head"><h2 id="h-conflict">${esc(hc.conflict.title)}</h2><p>${esc(hc.conflict.intro)}</p></div>
  <div class="demo conflict" data-demo="conflict">${demos.conflict()}</div>
</section>

<section class="band" id="security" aria-labelledby="h-threats">
  <div class="head"><h2 id="h-threats">${esc(hc.threats.title)}</h2></div>
  <dl class="threats">${each(hc.threats.items, ([t, x, f]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)} <span class="src">${file(f)}</span></dd></div>`)}</dl>
</section>

<section class="attack-band" id="tests" aria-labelledby="h-tests"><div class="band">
  <div class="head"><h2 id="h-tests">${esc(hc.tests.title.replace('{n}', checks))}</h2><p>${esc(hc.tests.intro)}</p></div>
  <ul class="checks">${each(hc.tests.groups, ([g, n]) => `<li><b>${esc(g)}</b><span>${n}</span><i aria-hidden="true">${'<s></s>'.repeat(n)}</i></li>`)}</ul>
</div></section>

<section class="band origin" id="origin" aria-labelledby="h-origin">
  <div><h2 id="h-origin">${esc(hc.origin.title)}</h2>${each(hc.origin.text, t => `<p>${esc(t)}</p>`)}<p class="limit">${esc(hc.origin.limit)}</p></div>
  <figure><video src="media/vid/morson_demo.mp4" controls muted playsinline preload="none" poster="media/img/morson-poster.webp" width="1280" height="772" aria-label="Screen recording of an earlier version cycling through slides of charts and key figures."></video></figure>
</section>

<section class="contact" aria-labelledby="h-next"><div class="band"><h2 id="h-next">${esc(d.contact.title)}</h2><p>${esc(d.contact.intro)}</p><p class="go">${reach}<a class="btn quiet" href="index.html#more">More projects</a></p></div></section>
`;

const out = {
  'index.html': page({ title: meta.siteName, description: meta.siteDescription, body: home, under: true, scripts: ['demos', 'sanitizer'],
    nav: [['Projects', '#projects'], ['Timeline', '#experience'], ['Skills', '#skills'], ['Contact', '#contact']] }),
  'hack-camp.html': page({ title: `${hc.title} case study, ${name}`, description: hc.description, path: 'hack-camp.html', body: study, scripts: ['demos'],
    nav: [['How it works', '#path'], ['Security', '#security'], ['Tests', '#tests']] }),
  // Served from any address, so its links start at the site root.
  '404.html': page({ title: `Page not found, ${name}`, description: 'This page does not exist.', path: '404.html', at: '/', noindex: true, nav: [['Projects', '/index.html#projects'], ['Contact', '/index.html#contact']],
    body: '<section class="band lost"><h1>There’s nothing at this address</h1><p class="big">The link may be old, or mistyped.</p><p class="go"><a class="btn" href="/index.html">Go to the home page</a></p></section>\n' })
};
for (const [f, html] of Object.entries(out)) {
  writeFileSync(new URL(f, root), html);
  console.log(`Built ${f} (${(html.length / 1024).toFixed(1)} KB)`);
}
for (const w of new Set(warnings)) console.warn(`  note: ${w}`);
