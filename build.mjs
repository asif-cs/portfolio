// Renders portfolio.json into index.html. No dependencies: `node build.mjs`
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const root = new URL('./', import.meta.url);
const d = JSON.parse(readFileSync(new URL('portfolio.json', root), 'utf8'));
const { metadata: meta, personalInfo: me } = d;
const name = `${me.firstName} ${me.lastName}`;
const warnings = [];

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const each = (list, fn) => list.map(fn).join('');

// A link is only published once it has a real destination.
const live = (links, owner) => links.filter(({ name, url }) => {
  if (/^(https:|mailto:)/.test(url)) return true;
  warnings.push(`${owner}: "${name}" has no URL yet, so it is hidden`);
  return false;
});
const socials = live(me.socials, 'Social links');
const link = ({ name, url }) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a>`;

/* ---------- Project models. Behaviour lives in js/demos.js ---------- */
const demos = {
  access: () => `
    <fieldset class="seg"><legend>Signed in as</legend>${each(['Viewer', 'Member', 'Owner'], (r, i) =>
      `<label><input type="radio" name="role" value="${r}"${i ? '' : ' checked'}><span>${r}</span></label>`)}</fieldset>
    <div class="doc"><b>Group project notes</b><ul data-lines><li>Interview two more students</li><li>Draft the database schema</li></ul></div>
    <div class="acts">${each(['Read', 'Edit', 'Share', 'Delete'], a => `<button type="button" data-act="${a}">${a}</button>`)}</div>
    <ol class="log" data-log aria-live="polite" aria-label="Access log"><li>Access log: nothing requested yet</li></ol>`,

  board: () => `
    <ul class="tiles" data-tiles>
      <li tabindex="0" data-name="Notices"><b>Notices</b><p>Fire drill, 11:00</p><p>Car park closed Friday</p></li>
      <li tabindex="0" data-name="Visitors"><b>Visitors now</b><output data-count>42</output></li>
      <li tabindex="0" data-name="Activity" class="hot"><b>Activity</b><svg data-bars viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${each([14, 22, 18, 30, 26, 34, 28, 36], (h, i) =>
        `<rect x="${i * 12.7}" y="${40 - h}" width="10" height="${h}"/>`)}</svg></li>
      <li tabindex="0" data-name="Messages"><b>Messages</b><p>Demo moved to 2pm</p><p>Slides are ready</p></li>
    </ul><p class="sr" data-say aria-live="polite"></p>`,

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

  responsive: () => `
    <label class="size"><span>Page width <output data-w></output></span><input type="range" id="page-width" min="0" max="100" value="100"></label>
    <div class="stage"><div class="page" data-page aria-hidden="true"><header><b>Asif</b><i></i><i></i><i></i></header>
      <div class="lead"><span></span><p><i></i><i></i><i></i></p></div><div class="trio"><span></span><span></span><span></span></div></div></div>`
};

const media = m => m.type === 'video'
  ? `<figure><video src="${esc(m.src)}" controls muted playsinline preload="none"${m.poster ? ` poster="${esc(m.poster)}"` : ''} aria-label="${esc(m.alt)}"></video>${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`
  : `<figure><img src="${esc(m.src)}" alt="${esc(m.alt)}" loading="lazy">${m.caption ? `<figcaption>${esc(m.caption)}</figcaption>` : ''}</figure>`;

const project = p => {
  const links = live(p.links, p.title);
  for (const m of p.media) if (!existsSync(new URL(m.src, root))) throw new Error(`${p.title}: ${m.src} does not exist`);
  return `
  <article class="project ${esc(p.demo)}" id="${esc(p.id)}">
    <div class="demo" data-demo="${esc(p.demo)}" role="group" aria-label="Working model: ${esc(p.title)}">${demos[p.demo]()}
      <p class="hint">${esc(p.demoHint)}</p></div>
    <div class="told"><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
      <ul class="points">${each(p.points, x => `<li>${esc(x)}</li>`)}</ul>
      <p class="tags">${esc(p.tags.join(', '))}</p>${links.length ? `<p class="links">${each(links, link)}</p>` : ''}
      ${each(p.media, media)}</div>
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
      <div class="ran"><svg class="bar" aria-hidden="true">${grid}<rect x="${a}%" y="8" width="${+(b - a).toFixed(2)}%" height="20"/></svg>
        <ul class="points">${each(i.points, x => `<li>${esc(x)}</li>`)}</ul></div>
    </li>`;
};

/* ---------- Skills, linked to the projects that used them ---------- */
const skill = s => {
  const used = d.projects.items.filter(p => p.tags.some(t => t.toLowerCase() === s.toLowerCase()));
  return `<li><b>${esc(s)}</b>${used.length ? `<span>${each(used, p => `<a href="#${esc(p.id)}">${esc(p.title)}</a>`)}</span>` : ''}</li>`;
};

const base = meta.siteUrl ? meta.siteUrl.replace(/\/?$/, '/') : '';
if (!base) warnings.push('metadata.siteUrl is empty: set it to your domain so shared links show the preview image');
const person = {
  '@context': 'https://schema.org', '@type': 'Person', name, email: `mailto:${me.email}`, description: meta.siteDescription,
  alumniOf: d.timeline.items.filter(i => i.kind === 'education').map(i => ({ '@type': 'EducationalOrganization', name: i.place })),
  knowsAbout: Object.values(d.skills.groups).flat(), sameAs: socials.map(s => s.url), ...(base && { url: base })
};
// No inline code or styles, nothing from other origins.
const csp = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; media-src 'self'; form-action mailto:; base-uri 'none'";
const updated = new Date(`${meta.lastUpdated}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const html = `<!DOCTYPE html>
<!-- Generated by build.mjs from portfolio.json. Edit those, not this file. -->
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(meta.siteName)}</title>
<meta name="description" content="${esc(meta.siteDescription)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="theme-color" content="#ffd400">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(name)}">
<meta property="og:description" content="${esc(meta.siteDescription)}">
<meta property="og:image" content="${esc(base)}media/img/share.jpg">
<meta name="twitter:card" content="summary_large_image">
${base ? `<meta property="og:url" content="${esc(base)}">\n<link rel="canonical" href="${esc(base)}">\n` : ''}<link rel="icon" href="media/img/icon.svg" type="image/svg+xml">
<link rel="preload" href="fonts/atkinson-next.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css">
<script src="js/theme.js"></script>
<script src="js/site.js" defer></script>
<script src="js/demos.js" defer></script>
<script type="application/ld+json">${JSON.stringify(person).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#projects">Skip to projects</a>
<header class="top">
  <a class="home" href="#home">${esc(name)}</a>
  <nav aria-label="Main"><a href="#projects">Projects</a><a href="#experience">Timeline</a><a href="#skills">Skills</a><a href="#contact">Contact</a></nav>
  <button type="button" id="theme" class="js-only" aria-label="Dark theme" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z"/></svg></button>
</header>
<main>
<section class="hero" id="home">
  <div class="plate">
    <h1>${esc(me.firstName)} <span>${esc(me.lastName)}</span></h1>
    <div><p>${esc(me.headline).replace(/\w+-\w+/g, '<span class="whole">$&</span>')}</p>
    <p class="go"><a class="btn" href="#contact">Email me</a>${each(socials, link)}<button type="button" class="js-only" data-print>Print my CV</button></p>
    <p class="print-only">${esc(me.email)}${each(socials, s => ` | ${esc(s.url.replace('https://', ''))}`)}</p></div>
  </div>
  <picture><source type="image/webp" srcset="media/img/portrait-640.webp 640w, media/img/portrait-1100.webp 1100w" sizes="(max-width: 760px) 100vw, 46vw">
    <img src="media/img/portrait-1100.jpg" width="1100" height="1278" alt="Portrait of ${esc(name)}" fetchpriority="high"></picture>
</section>

<section class="about band" id="about" aria-label="About">${each(d.about, p => `<p>${esc(p)}</p>`)}</section>

<section class="band" id="projects" aria-labelledby="h-projects">
  <div class="head"><h2 id="h-projects">${esc(d.projects.title)}</h2><p class="js-only">${esc(d.projects.intro)}</p></div>
  <div class="projects">${each(d.projects.items, project)}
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
  <div class="head"><h2 id="h-skills">${esc(d.skills.title)}</h2><p>${esc(d.skills.intro)}</p></div>
  <div class="skills">${each(Object.entries(d.skills.groups), ([g, list]) => `
    <div><h3>${esc(g)}</h3><ul>${each(list, skill)}</ul></div>`)}
  </div>
</section>

<section class="contact band" id="contact" aria-labelledby="h-contact">
  <div><h2 id="h-contact">${esc(d.contact.title)}</h2><p>${esc(d.contact.intro)}</p>
    <p class="mail"><a href="mailto:${esc(me.email)}">${esc(me.email)}</a></p>
    <p class="go"><button type="button" class="js-only" data-copy="${esc(me.email)}">Copy address</button>${each(socials, link)}</p></div>
  <form id="contact-form" class="js-only" data-to="${esc(me.email)}">
    <label for="message">Your message</label>
    <textarea id="message" name="message" rows="6" required></textarea>
    <button class="btn">Open in my email app</button>
    <p role="status"></p>
  </form>
</section>
</main>
<footer class="band"><p>© ${today.getFullYear()} ${esc(name)}. Updated ${updated}.</p>
<p>No cookies, no trackers, and nothing loaded from other sites. A content security policy enforces it.</p></footer>
</body>
</html>
`;
writeFileSync(new URL('index.html', root), html);
console.log(`Built index.html (${(html.length / 1024).toFixed(1)} KB)`);
for (const w of warnings) console.warn(`  note: ${w}`);
