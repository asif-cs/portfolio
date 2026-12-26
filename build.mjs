// Renders portfolio.json and morson-dashboard.json into index.html, morson-dashboard.html and 404.html. No dependencies: `node build.mjs`
// `node build.mjs --cv` also prints the home page to a PDF, using the copy of Chrome on this computer.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('portfolio.json', root), 'utf8'));
const app = JSON.parse(readFileSync(new URL('morson-dashboard.json', root), 'utf8'));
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
const button = (l, i) => link(l).replace('<a ', `<a class="btn${i ? ' quiet' : ''}" `);
const image = src => { if (!existsSync(new URL(src, root))) throw new Error(`${src} does not exist`); return esc(src); };

const file = f => `<a href="${esc(app.repo)}/blob/main/${esc(f)}" target="_blank" rel="noopener noreferrer">${esc(f.split('/').pop())}</a>`;

/* ---------- Project models. Behaviour lives in js/demos.js ---------- */
const demos = {
  access: () => `
    <div class="seg" role="radiogroup" aria-labelledby="role-name"><p class="name" id="role-name">Signed in as</p>${each(['Stranger', 'Guest', 'Owner'], (r, i) =>
      `<label><input type="radio" name="role" value="${r}"${i === 1 ? ' checked' : ''}><span>${r}</span></label>`)}</div>
    <div class="doc"><b>Group project notes</b><ul data-lines><li>Interview two more students</li><li>Draft the database schema</li></ul></div>
    <div class="acts">${each(['Read', 'Edit', 'Share', 'Delete'], a => `<button type="button" data-act="${a}">${a}</button>`)}</div>
    <ol class="log" data-log aria-live="polite" aria-label="Access log"><li>Access log: nothing requested yet</li></ol>`,

  checkin: () => `
    <div class="seg" role="radiogroup" aria-labelledby="lang-name"><p class="name sr" id="lang-name">Language</p>
      <label><input type="radio" name="lang" value="en" checked><span>English</span></label>
      <label><input type="radio" name="lang" value="cy"><span lang="cy">Cymraeg</span></label></div>
    <div class="kiosk" data-kiosk lang="en"><div class="qr"><img src="media/img/qr.svg" width="150" height="150" alt="QR code reading: Croeso! Welcome!"></div>
      <div aria-live="polite"><b data-t="hello">Welcome</b><p data-t="help">Hold your QR code up to the scanner.</p></div>
      <button type="button" data-t="scan">Scan code</button></div>`,

  library: () => `
    <label class="find"><span>Search the library</span><input type="search" id="library-search" autocomplete="off" placeholder="Try “code” or “film”"></label>
    <ul class="shelf" data-shelf tabindex="0" aria-label="Library items"></ul><p data-total aria-live="polite"></p>`,

  // Security work: each model shows the idea behind one piece of it.
  evidence: () => `
    <label class="find"><span>The evidence</span><input type="text" id="evidence-text" maxlength="80" spellcheck="false" autocapitalize="off" autocomplete="off" value="Account 3 signed in at 21:14"></label>
    <dl class="prints"><div><dt>Fingerprint when collected</dt><dd data-first></dd></div><div><dt>Fingerprint now</dt><dd data-now></dd></div></dl>
    <p class="verdict" data-verdict aria-live="polite"></p><p class="acts"><button type="button" data-restore>Restore the evidence</button></p>`,

  defences: () => `
    <div class="acts" role="group" aria-label="Threats">${each(['Data breach', 'Phishing', 'Malware', 'Denial of service', 'Ransomware', 'Insiders', 'Card skimmers'], (t, i) => `<button type="button" data-threat="${i}" aria-pressed="false">${t}</button>`)}</div>
    <ul class="shields" aria-label="Defences">${each(['Firewalls', 'Encryption', 'Intrusion detection', 'Access control', 'Staff training', 'Updates and anti-malware', 'Off-site backups', 'CCTV'], s => `<li>${s}</li>`)}</ul>
    <p class="verdict" data-verdict aria-live="polite"></p>`,

  inject: () => `
    <div class="seg" role="radiogroup" aria-labelledby="query-name"><p class="name" id="query-name">Query</p>${each([['joined', 'Joined text'], ['prepared', 'Prepared']], ([v, n], i) => `<label><input type="radio" name="query" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`)}</div>
    <label class="find"><span>Customer number</span><input type="text" id="inject-id" maxlength="40" spellcheck="false" autocapitalize="off" autocomplete="off" value="2"></label>
    <p class="acts"><button type="button" data-try-id="2">2</button><button type="button" data-try-id="2 OR 1=1">2 OR 1=1</button><button type="button" data-try-id="2'">2'</button></p>
    <p class="query" data-query></p><ul class="rows" data-rows aria-label="Customers returned"></ul><p class="verdict" data-verdict aria-live="polite"></p>`,

  subnets: () => `
    <div class="needs">${each([['Office', 100], ['Phones', 50], ['Guests', 25], ['Servers', 10]], ([n, v]) => `<label><span>${n}</span><input type="number" min="1" max="1000" step="1" inputmode="numeric" name="${n}" value="${v}"></label>`)}</div>
    <div class="share" data-share aria-hidden="true"></div>
    <ol class="nets" data-nets aria-label="Networks, largest first"></ol><p data-total aria-live="polite"></p>`,

  conflict: () => `
    ${each([['Reception computer', 'Fire drill at 11:30'], ['Your laptop', 'Fire drill at 2pm']], ([who, text], i) => `<div class="desk" data-desk role="group" aria-label="${who}">
      <label for="desk-${i}">${who}</label><input id="desk-${i}" type="text" maxlength="60" autocomplete="off" value="${text}">
      <p data-say aria-live="polite"></p><p class="acts"><button type="button" data-save>Save</button></p>
      <p class="acts" data-ask hidden><button type="button" data-mine>Keep my version</button><button type="button" data-theirs>Load theirs</button></p></div>`)}
    <div class="stored"><span>On the server</span><b data-stored></b><span data-rev></span></div>`,

  // The app in three places: where slides are edited, the server, and the wall.
  wall: () => {
    const [edit, clean, store, fill, play] = app.path.steps.map(([t, x, f]) => `<h3>${esc(t)}</h3><p>${esc(x)} <span class="src">${file(f)}</span></p>`);
    return `
    <div class="bench">${edit}
      <label for="wall-heading">Heading, as HTML</label><textarea id="wall-heading" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" data-heading>${esc(app.path.heading)}</textarea>
      <label for="wall-figure">Live figure</label><input id="wall-figure" type="text" maxlength="60" spellcheck="false" autocapitalize="off" autocomplete="off" value="${esc(app.path.figure)}" data-figure>
      <p class="acts js-only"><button type="button" data-save>Save</button></p><p data-say aria-live="polite"></p></div>
    <div class="server">
      <div>${clean}<p class="code" data-cuts></p></div>
      <div>${store}<p class="code" data-record></p></div>
      <div>${fill}<p class="code" data-api></p></div>
      <div class="acts js-only"><button type="button" data-power="api" aria-pressed="true">API <span>on</span></button><button type="button" data-power="server" aria-pressed="true">Server <span>on</span></button><button type="button" data-visitor>Sign in a visitor</button></div></div>
    <div class="wallside">${play}
      <div class="tv"><div class="glass wall" data-wall></div></div><p data-status aria-live="polite"></p></div>`;
  }
};

const media = m => m.type === 'video'
  ? `<figure><video src="${image(m.src)}" controls muted playsinline preload="none"${m.poster ? ` poster="${image(m.poster)}"` : ''} aria-label="${esc(m.alt)}"></video>${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`
  : `<figure><img src="${image(m.src)}" alt="${esc(m.alt)}" loading="lazy">${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;

/* ---------- The lead project: the real editor, with a wall screen playing in front ---------- */
const lead = d.projects.items.find(p => p.editor);
const player = `<div class="tv" data-player role="group" aria-label="Slideshow, as a screen shows it"><div class="glass">${each(lead.screens, (s, i) =>
  `<img src="${image(s.src)}" width="1280" height="720" alt="${esc(s.alt)}" loading="lazy"${i ? '' : ' class="on"'}>`)}</div><button type="button" class="js-only">Pause</button></div>`;
const scene = eager => `<figure class="scene"><img class="editor" src="${image(lead.editor.src)}" srcset="${image(lead.editor.small)} 1100w, ${image(lead.editor.src)} 2000w" sizes="(max-width: 760px) 100vw, 1060px" width="2000" height="1250" alt="${esc(lead.editor.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>
    ${player}<figcaption>${esc(lead.caption)}</figcaption></figure>`;

/* ---------- The first portfolio, as a skeleton. It works through CSS alone, like the original ---------- */
const mock = p => `<div class="demo mock" role="group" aria-label="Skeleton of the original site">
      <div class="seg" role="radiogroup" aria-labelledby="screen-name"><p class="name sr" id="screen-name">Screen</p>${each(['Laptop', 'Tablet', 'Phone'], (v, i) => `<label><input type="radio" name="screen" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`)}</div>
      <div class="stage"><div class="site">
        <input type="checkbox" id="mock-menu" class="sr" aria-label="Menu in the skeleton">
        <div class="bar-top"><b></b><label for="mock-menu"><i></i><i></i><i></i></label></div>
        <div class="menu"><i></i><i></i><i></i><i></i></div>
        <div class="columns"><div class="main"><b></b><i></i><i></i><i></i><div class="photos">${each([1, 2, 3], n => `<span tabindex="0" role="img" aria-label="Photo ${n}, with a caption"><i></i><i></i></span>`)}</div></div>
          <div class="side"><b></b><i></i><i></i><i></i><i></i></div></div>
      </div></div>
      <p class="hint">${esc(p.mock)}</p></div>`;

/* ---------- Projects: one short row each, which opens for the rest ---------- */
const attack = `<section class="attack-band" id="attack" aria-labelledby="h-attack">
    <div class="head"><h4 id="h-attack">${esc(d.attack.title)}</h4><p>${esc(d.attack.intro)}</p></div>
    <noscript><p>This part needs JavaScript.</p></noscript>
    <div class="attack js-only" data-attack>
      <div class="in"><label for="attack-input">Your slide text, as HTML</label><textarea id="attack-input" rows="6" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
        <div class="tries" role="group" aria-label="Example attacks">${each([['image', 'Broken image'], ['script', 'Script'], ['link', 'Link'], ['cover', 'Fake notice'], ['svg', 'Drawing'], ['handler', 'Hover trap']], ([k, n]) => `<button type="button" data-try="${k}" aria-pressed="false">${n}</button>`)}</div></div>
      <div class="cut"><h5>What the sanitiser cuts</h5><p class="code" data-cuts></p><ul data-why aria-live="polite"></ul></div>
      <div class="out"><div class="outhead"><h5>What the screen shows</h5>
        <div class="seg" role="radiogroup" aria-labelledby="sanitiser-name"><p class="name" id="sanitiser-name">Sanitiser</p>${each(['On', 'Off'], (v, i) => `<label><input type="radio" name="sanitiser" value="${v}"${i ? '' : ' checked'}><span>${v}</span></label>`)}</div></div>
        <div class="tv"><div class="glass wall" data-wall></div></div><p class="aside" data-aside aria-live="polite"></p></div>
    </div>
    <p class="proof">${esc(d.attack.proof)}</p></section>`;

const project = p => {
  if (p.demo && !demos[p.demo]) throw new Error(`${p.title}: there is no model called ${p.demo}`);
  const links = live(p.links, p.title);
  const look = p.editor ? scene() : '';
  const demo = p.demo ? `<div class="demo ${esc(p.demo)}" data-demo="${esc(p.demo)}" role="group" aria-label="Working model: ${esc(p.title)}">${demos[p.demo]()}
      <p class="hint">${esc(p.demoHint)}</p></div>` : '';
  const alone = !demo && !p.mock && !p.media?.length; // Nothing to sit beside the text, so it takes the full width.
  return `
  <details class="project${p.editor || alone ? ' wide' : ''}" id="${esc(p.id)}">
    <summary><img src="${image(`media/img/thumb-${p.id}.svg`)}" width="360" height="240" alt="" loading="lazy">
      <h3>${esc(p.title)}</h3><p>${esc(p.line)}</p>${p.year ? `<span class="year">${esc(p.year)}</span>` : ''}</summary>
    <div class="inside">
      <div class="told">${p.role ? `<p class="role">${esc(p.role)}</p>` : ''}<p>${esc(p.summary)}</p>
        <ul class="points">${each(p.points, x => `<li>${esc(x)}</li>`)}</ul>
        <ul class="chips">${each(p.tags, t => `<li>${esc(t)}</li>`)}</ul>${links.length ? `<p class="go">${each(links, button)}</p>` : ''}${p.note && links.length ? `<p class="note">${esc(p.note)}</p>` : ''}</div>
      ${look}${each(p.media || [], media)}${demo}${p.mock ? mock(p) : ''}${p.editor ? attack : ''}
    </div>
  </details>`;
};

/* ---------- Timeline, drawn to scale ---------- */
const month = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
const today = new Date();
const now = today.getFullYear() * 12 + today.getMonth() + 1;
const t0 = Math.min(...d.timeline.items.map(i => month(i.start)));
const pct = m => +((m - t0) / (now - t0) * 100).toFixed(2);
const years = [];
for (let y = Math.ceil(t0 / 12); y * 12 < now - 5; y++) years.push(y);
const kinds = { work: 'Work', education: 'Study', built: 'Project' };
// One row's part of the chart: the year lines, the course's band behind what I did on it, then the bar with its dates.
const bar = (i, course) => {
  const range = x => [pct(month(x.start)), x.end ? pct(month(x.end) + 1) : 100];
  const rect = (x, c) => { const [a, b] = range(x); return `<rect class="${c}" x="${a}%" width="${+(b - a).toFixed(2)}%"/>`; };
  let own = '';
  if (i) {
    const [a, b] = range(i), dot = b - a < 2.5, y = course ? 22 : 27;
    const [x, side] = b - a > 35 ? [a, 'in'] : b > 55 ? [a, 'before'] : dot ? [a, 'past'] : [b, 'after'];
    own = `${rect(i, dot ? 'span dot' : 'span')}<text class="${side}" x="${x}%" y="${y}">${esc(i.period)}</text>`;
  }
  const lines = each(years, y => `<line x1="${pct(y * 12)}%" x2="${pct(y * 12)}%" y1="0" y2="100%"/>`);
  const band = course || i.inside ? rect(course || i, 'band-of') : '';
  return `<svg class="bar" aria-hidden="true">${band}${lines}${own}</svg>`;
};
const row = (i, course) => `<p class="when"><b>${esc(i.period)}</b> <span>${kinds[i.kind]}</span></p>
      <div class="who"><h3>${i.project ? `<a href="#${esc(i.project)}">${esc(i.title)}</a>` : esc(i.title)}</h3><p>${esc(i.place)}</p>${i.points?.length ? `
        <ul class="points">${each(i.points, x => `<li>${esc(x)}</li>`)}</ul>` : ''}</div>
      ${bar(i, course)}`;
const nested = (i, course) => {
  if (i.project && ![d.security, ...d.projects.items].some(p => p.id === i.project)) throw new Error(`Timeline: there is no project called ${i.project}`);
  return `
      <li class="row ${i.kind}"${i.id ? ` id="${esc(i.id)}"` : ''}>${row(i, course).replace('<h3>', '<h4>').replace('</h3>', '</h4>')}</li>`;
};
const stop = i => `
    <li class="${i.kind}" id="${esc(i.id)}"><div class="row">${row(i)}</div>${i.inside ? `${i.insideNote ? `
      <div class="row during"><p>${esc(i.insideNote)}</p>${bar(null, i)}</div>` : ''}
      <ol class="nested">${each(i.inside, x => nested(x, i))}
      </ol>` : ''}
    </li>`;

// Ways to get in touch: the first is the main button. An `email` in personalInfo would lead, if set.
const reach = each([...(me.email ? [{ name: 'Email me', url: `mailto:${me.email}` }] : []), ...socials], button);

const base = meta.siteUrl ? meta.siteUrl.replace(/\/?$/, '/') : '';
if (!base) warnings.push('metadata.siteUrl is empty: set it to your domain so shared links show the preview image');
const person = {
  '@context': 'https://schema.org', '@type': 'Person', name, ...(me.email && { email: `mailto:${me.email}` }), description: meta.siteDescription,
  alumniOf: d.timeline.items.filter(i => i.kind === 'education').map(i => ({ '@type': 'EducationalOrganization', name: i.place })),
  knowsAbout: Object.values(d.skills.groups).flat(), sameAs: socials.map(s => s.url), ...(base && { url: base })
};
// No inline code or styles, nothing from other origins, and no turning text into HTML except in the sanitiser's inert parser.
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; media-src 'self'; form-action 'none'; base-uri 'none'; require-trusted-types-for 'script'; trusted-types sanitiser";
const updated = new Date(`${meta.lastUpdated}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const page = ({ title, description, path = '', body, scripts = [], nav, under = false, at = '', noindex = false }) => `<!DOCTYPE html>
<!-- Generated by build.mjs. Edit the JSON files or build.mjs, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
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
<link rel="preload" href="${at}fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${at}css/style.css">
<script src="${at}js/theme.js"></script>
${each(['site', ...scripts], f => `<script src="${at}js/${f}.js" defer></script>\n`)}${path ? '' : `<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>\n`}</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>
<header class="top${under ? ' over' : ''}">
  <a class="home" href="${under ? '#home' : `${at || './'}index.html`}">${esc(me.firstName)}<span> ${esc(me.lastName)}</span></a>
  <div class="menu-bar"><nav aria-label="Main">${each(nav, ([n, h]) => `<a href="${h}">${n}</a>`)}</nav>
  <button type="button" id="theme" class="js-only" aria-label="Dark theme" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z"/></svg></button></div>
</header>
<main id="main" tabindex="-1">
${body}</main>
<footer><div class="band"><p>© ${today.getFullYear()} ${esc(name)}. Updated ${updated}.</p>
<p>No cookies, no trackers, and nothing loaded from other sites. A content security policy enforces it.</p></div></footer>
<a class="up js-only" href="#top" aria-label="Back to the top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg></a>
</body>
</html>
`;

const cvFile = `${me.firstName}-${me.lastName}-cv.pdf`.toLowerCase();
// A skill is backed up by every project, job or course that names it, or names something it covers.
const listed = Object.values(d.skills.groups).flat();
const sources = [...d.projects.items, ...d.security.items, ...d.timeline.items.flatMap(i => [i, ...(i.inside || [])])];
for (const p of sources) for (const s of p.skills || []) if (!listed.includes(s)) throw new Error(`${p.title}: the skill "${s}" is not in skills.groups`);
const skill = s => {
  const names = [s, ...(d.skills.covers[s] || [])];
  const shown = sources.filter(p => [...(p.tags || []), ...(p.skills || [])].some(t => names.includes(t)));
  return { shown, html: shown.length
    ? `<li class="used"><b>${esc(s)}</b><span>${shown.map(p => `<a href="#${esc(p.id)}">${esc(p.short || p.title)}</a>`).join(', ')}</span></li>`
    : `<li>${esc(s)}</li>` };
};
const home = `<section class="hero" id="home">
  <div class="plate">
    <h1>${esc(name)}</h1>
    <p class="lede">${esc(me.headline)}</p>
    <p class="go">${reach}<a class="btn quiet" href="${cvFile}" download>Download my CV</a></p>
    <p class="print-only">${[me.email, ...socials.map(s => s.url.replace('https://', ''))].filter(Boolean).map(esc).join(' | ')}</p>
  </div>
  <picture><source type="image/webp" media="(max-width: 600px)" srcset="${image('media/img/portrait-phone-640.webp')} 640w, ${image('media/img/portrait-phone-1126.webp')} 1126w" sizes="100vw" width="1126" height="1434">
    <source type="image/webp" srcset="${image('media/img/portrait-1100.webp')} 1100w, ${image('media/img/portrait-2048.webp')} 2048w" sizes="min(86vw, 112vh)">
    <img src="${image('media/img/portrait-1100.jpg')}" width="1100" height="984" alt="Portrait of ${esc(name)}" fetchpriority="high"></picture>
</section>

<section class="about band" id="about" aria-label="About">${each(d.about, p => `<p>${esc(p)}</p>`)}</section>

<section class="band" id="projects" aria-labelledby="h-projects">
  <div class="head"><h2 id="h-projects">${esc(d.projects.title)}</h2><p class="js-only">${esc(d.projects.intro)}</p></div>
  <div class="projects">${each(d.projects.items, project)}
  </div>
</section>

<section class="band" id="${esc(d.security.id)}" aria-labelledby="h-security">
  <div class="head"><h2 id="h-security">${esc(d.security.title)}</h2><p>${esc(d.security.intro)}</p></div>
  <div class="projects">${each(d.security.items, project)}
  </div>
</section>

<section class="band" id="audit" aria-labelledby="h-audit"><div class="audit" data-audit>
  <div><h2 id="h-audit">${esc(d.audit.title)}</h2><p>${esc(d.audit.intro)}</p>
    <p class="go js-only"><button type="button" class="btn" data-run>${esc(d.audit.button)}</button></p><noscript><p>The button needs JavaScript.</p></noscript><p class="tally js-only" data-tally aria-live="polite"></p></div>
  <ul>${each(d.audit.tests, ([k, t, x]) => `<li data-test="${esc(k)}"><b>${esc(t)}</b><span>${esc(x)}</span><i data-verdict></i></li>`)}</ul>
</div></section>

<section class="band" id="experience" aria-labelledby="h-time">
  <div class="head"><h2 id="h-time"><span class="screen">${esc(d.timeline.title)}</span><span class="print-only">${esc(d.timeline.printTitle)}</span></h2><p>${esc(d.timeline.intro)}</p></div>
  <div class="axis" aria-hidden="true"><p>${each(Object.entries(kinds), ([k, n]) => `<span class="${k}">${n}</span>`)}</p><svg>${each(years, y => `<text x="${pct(y * 12)}%" y="18"${y % 2 ? ' class="odd"' : ''}>${y}</text>`)}</svg></div>
  <ol class="stops">${each(d.timeline.items, stop)}
  </ol>
  <p class="note">${esc(d.timeline.note)}</p>
</section>

<section class="band" id="skills" aria-labelledby="h-skills">
  <div class="head"><h2 id="h-skills">${esc(d.skills.title)}</h2><p>${esc(d.skills.intro)}</p></div>
  <dl class="skills">${each(Object.entries(d.skills.groups), ([g, list]) => `
    <div><dt>${esc(g)}</dt><dd><ul class="chips">${each(list.map(skill).sort((a, b) => !!b.shown.length - !!a.shown.length), s => s.html)}</ul></dd></div>`)}
  </dl>
</section>

<section class="contact" id="contact" aria-labelledby="h-contact">
  <div class="band"><h2 id="h-contact">${esc(d.contact.title)}</h2><p>${esc(d.contact.intro)}</p><p class="go">${reach}</p></div>
</section>
`;

/* ---------- Case study ---------- */
const checks = app.tests.groups.reduce((n, g) => n + g[1], 0);
const study = `<section class="study-top"><div class="band">
  <h1>${esc(app.headline)}</h1>
  <div class="split"><p class="big">${esc(app.summary)}</p>
  <dl>${each(app.facts, ([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)}</dl></div>
  <p class="go"><a class="btn" href="${esc(app.repo)}" target="_blank" rel="noopener noreferrer">Source code</a><a class="btn quiet" href="index.html#attack">Attack the sanitiser</a></p>
  ${scene(true)}
</div></section>

<section class="band" id="path" aria-labelledby="h-path">
  <div class="head"><h2 id="h-path">${esc(app.path.title)}</h2><p>${esc(app.path.intro)}</p></div>
  <noscript><p class="note">The model needs JavaScript. The steps below still describe the app.</p></noscript>
  <div class="rig" data-demo="wall">${demos.wall()}</div>
</section>

<section class="band" id="conflict" aria-labelledby="h-conflict">
  <div class="head"><h2 id="h-conflict">${esc(app.conflict.title)}</h2><p>${esc(app.conflict.intro)}</p></div>
  <div class="demo conflict" data-demo="conflict">${demos.conflict()}</div>
</section>

<section class="band" id="security" aria-labelledby="h-threats">
  <div class="head"><h2 id="h-threats">${esc(app.threats.title)}</h2></div>
  <dl class="threats">${each(app.threats.items, ([t, x, f]) => `<div><dt>${esc(t)}</dt><dd>${esc(x)} <span class="src">${file(f)}</span></dd></div>`)}</dl>
</section>

<section class="attack-band" id="tests" aria-labelledby="h-tests"><div class="band">
  <div class="head"><h2 id="h-tests">${esc(app.tests.title.replace('{n}', checks))}</h2><p>${esc(app.tests.intro)}</p></div>
  <ul class="checks">${each(app.tests.groups, ([g, n]) => `<li><b>${esc(g)}</b><span>${n}</span><i aria-hidden="true">${'<s></s>'.repeat(n)}</i></li>`)}</ul>
</div></section>

<section class="band origin" id="origin" aria-labelledby="h-origin">
  <div><h2 id="h-origin">${esc(app.origin.title)}</h2>${each(app.origin.text, t => `<p>${esc(t)}</p>`)}<p class="limit">${esc(app.origin.limit)}</p></div>
  <figure><video src="media/vid/morson_demo.mp4" controls muted playsinline preload="none" poster="media/img/morson-poster.webp" width="1280" height="772" aria-label="Screen recording of an earlier version cycling through slides of charts and key figures."></video></figure>
</section>

<section class="contact" aria-labelledby="h-next"><div class="band"><h2 id="h-next">${esc(d.contact.title)}</h2><p>${esc(d.contact.intro)}</p><p class="go">${reach}<a class="btn quiet" href="index.html#projects">More projects</a></p></div></section>
`;

// The page for a wrong address: a wall screen with nothing on it, and ways back to the first projects and the security work.
const ways = [...d.projects.items.slice(0, 3).map(p => [p.id, p.title, p.id]), [d.security.id, d.security.title, 'penetration-testing']];
const lost = `<section class="band lost">
  <div><h1>There’s nothing at this address</h1><p class="big">The link may be old, or mistyped.</p><p class="go"><a class="btn" href="/index.html">Go to the home page</a></p></div>
  <div class="tv" aria-hidden="true"><div class="glass"><b>404</b><span>Nothing is scheduled here</span></div></div>
  <nav aria-labelledby="h-ways"><h2 id="h-ways">Or try one of these</h2><ul>${each(ways, ([id, title, thumb]) =>
    `<li><a href="/index.html#${esc(id)}"><img src="/${image(`media/img/thumb-${thumb}.svg`)}" width="360" height="240" alt="">${esc(title)}</a></li>`)}</ul></nav>
</section>
`;

const out = {
  'index.html': page({ title: meta.siteName, description: meta.siteDescription, body: home, under: true, scripts: ['sanitizer', 'demos', 'audit'],
    nav: [['Projects', '#projects'], ['Security', `#${d.security.id}`], ['Timeline', '#experience'], ['Skills', '#skills'], ['Contact', '#contact']] }),
  'morson-dashboard.html': page({ title: `${app.title} case study, ${name}`, description: app.description, path: 'morson-dashboard.html', body: study, scripts: ['sanitizer', 'demos'],
    nav: [['Model', '#path'], ['Security', '#security'], ['Tests', '#tests']] }),
  // Served from any address, so its links start at the site root.
  '404.html': page({ title: `Page not found, ${name}`, description: 'This page does not exist.', path: '404.html', at: '/', noindex: true, nav: [['Projects', '/index.html#projects'], ['Contact', '/index.html#contact']],
    body: lost })
};
for (const [f, html] of Object.entries(out)) {
  writeFileSync(new URL(f, root), html);
  console.log(`Built ${f} (${(html.length / 1024).toFixed(1)} KB)`);
}

/* ---------- CV. The PDF ends with a fingerprint of its content, so a stale one is noticed ---------- */
const pdf = new URL(cvFile, root);
const print = `%${createHash('sha256').update(JSON.stringify([d, readFileSync(new URL('css/style.css', root), 'utf8').split('@media print')[1]])).digest('hex')}\n`;
if (process.argv.includes('--cv')) {
  const { withChrome } = await import('./tests/chrome.mjs');
  await withChrome(async ({ chrome, url, temp }) => {
    // Chrome can stay open after printing, so watch for the finished file instead of waiting for it to quit.
    const made = `${temp}/cv.pdf`;
    let watch;
    const finished = new Promise(done => { watch = setInterval(() => { if (existsSync(made) && readFileSync(made).subarray(-8).includes('%%EOF')) done(); }, 100); });
    try { await chrome(['--no-pdf-header-footer', `--print-to-pdf=${made}`, `${url}index.html`], finished); } finally { clearInterval(watch); }
    writeFileSync(pdf, Buffer.concat([readFileSync(made), Buffer.from(print)]));
  });
  console.log(`Built ${cvFile}`);
} else if (!existsSync(pdf) || !readFileSync(pdf).toString('latin1').endsWith(print)) warnings.push(`${cvFile} is out of date: run node build.mjs --cv`);
for (const w of new Set(warnings)) console.warn(`  note: ${w}`);
