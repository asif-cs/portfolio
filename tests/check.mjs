// Checks the built site: `node tests/check.mjs`. The files first, then the pages' working parts in Chrome.
import { existsSync, readFileSync } from 'node:fs';
import { ask } from './chrome.mjs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const failures = [];
let passed = 0;
const check = (ok, what) => { if (ok) passed++; else failures.push(what); };

/* ---------- Files ---------- */
const pages = ['index.html', 'morson-dashboard.html', '404.html'];
const html = Object.fromEntries(pages.map(p => [p, read(p)]));
const unescape = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&');
const ids = p => [...html[p].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
for (const p of pages) {
  const all = ids(p);
  check(new Set(all).size === all.length, `${p}: an id is used twice`);
  check((html[p].match(/<h1/g) || []).length === 1, `${p}: needs exactly one h1`);
  check(!/\son\w+=|\sstyle=|javascript:/i.test(html[p].replace(/<textarea[\s\S]*?<\/textarea>/g, '')), `${p}: has inline code or styles, which the policy blocks`);
  check([...html[p].matchAll(/<img [^>]*>/g)].every(m => /\salt="/.test(m[0])), `${p}: an image has no alt text`);
  const links = [...html[p].matchAll(/\s(?:href|src|poster)="([^"]+)"/g)].map(m => unescape(m[1]));
  for (const m of html[p].matchAll(/\ssrcset="([^"]+)"/g)) links.push(...m[1].split(',').map(s => s.trim().split(' ')[0]));
  for (const link of links) {
    if (/^https:/.test(link)) { check(!/\s/.test(link), `${p}: ${link} is not a clean address`); continue; }
    const [path, hash] = link.split('#');
    const file = path.replace(/^\.?\//, '') || p;
    check(existsSync(new URL(file, root)), `${p}: ${link} does not exist`);
    if (hash && pages.includes(file)) check(ids(file).includes(hash), `${p}: ${link} points at a missing section`);
  }
}
const policy = /Content-Security-Policy" content="([^"]+)"/.exec(html['index.html'])[1];
const header = JSON.parse(read('vercel.json')).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
check(header === `${policy}; frame-ancestors 'none'`, 'The policy in vercel.json differs from the one in build.mjs');

// Where each skill was used, as checked against the projects' code and the security reports on 24 December 2026.
const web = 'CollaboCraft, Borrow My Charger, Morson Dashboard';
const used = {
  JavaScript: web, PHP: web, SQL: web, HTML: `${web}, My first portfolio`, CSS: `${web}, My first portfolio`, Java: 'Digital library', Python: 'Penetration test', 'C#': 'Medical centre check-in',
  '.NET': 'Medical centre check-in', 'PHP Ratchet (WebSocket)': 'CollaboCraft', 'Chart.js': 'CollaboCraft, Morson Dashboard', Leaflet: 'Borrow My Charger',
  MySQL: 'CollaboCraft, Borrow My Charger', SQLite: 'Morson Dashboard', MVC: web, 'Object-oriented programming': `${web}, Digital library, BSc degree`,
  'Responsive design': `${web}, My first portfolio`, 'Interface design': 'Borrow My Charger, Medical centre check-in', 'Agile and Scrum': 'Morson Dashboard, BSc degree',
  'Secure web development': web, 'Network security': 'Security audit, Networking study, BSc degree', 'Penetration testing': 'Penetration test', 'Vulnerability assessment': 'Penetration test',
  'Digital forensics': 'Forensics case', 'Security auditing': 'Security audit', Metasploit: 'Penetration test', Nmap: 'Penetration test', sqlmap: 'Penetration test',
  Autopsy: 'Forensics case', 'FTK Imager': 'Forensics case', 'ISO 27001': 'Security audit', 'PCI DSS': 'Security audit', Linux: 'Penetration test, Networking study', Leadership: 'Morson Dashboard, Tesco', 'Problem solving': 'Tesco',
  Communication: 'Morson Dashboard, Tesco, Barclays', Git: 'Morson Dashboard'
};
const shown = Object.fromEntries([...html['index.html'].matchAll(/<li class="used"><b>(.*?)<\/b><span>(.*?)<\/span>/g)].map(m => [m[1], m[2].replace(/<[^>]+>/g, '')]));
for (const s of new Set([...Object.keys(used), ...Object.keys(shown)])) check(shown[s] === used[s], `Skills: ${s} names "${shown[s]}", not "${used[s]}"`);

const sheets = (readFileSync(new URL('asif-rabnawaz-cv.pdf', root), 'latin1').match(/\/Type\s*\/Page\b/g) || []).length;
check(sheets === 2, `The CV is ${sheets} pages long, not 2`);

/* ---------- In the browser. Runs inside each page, under its real policy ---------- */
const inPage = async width => {
  const results = [], ok = (pass, what) => results.push([!!pass, what]);
  const $ = s => document.querySelector(s), wait = ms => new Promise(done => { setTimeout(done, ms); });
  const until = async (test, ms = 6000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(50)) if (test()) return true; return false; };
  const type = (n, text) => { n.value = text; n.dispatchEvent(new Event('input', { bubbles: true })); };
  const home = location.pathname.endsWith('index.html');
  ok(innerWidth === width, `the page is ${innerWidth}px wide, so this run proves nothing`);
  ok(document.documentElement.scrollWidth <= innerWidth, 'the page scrolls sideways');
  ok([...document.querySelectorAll('[data-demo]')].every(d => !d.hidden), 'a working model failed to start');
  const up = $('.up'), upShown = () => getComputedStyle(up).visibility === 'visible' && getComputedStyle(up).opacity === '1', far = document.documentElement.scrollHeight - innerHeight;
  ok(!upShown(), 'the back to top button shows at the top');
  if (far > innerHeight) {
    scrollTo({ top: far, behavior: 'instant' });
    ok(await until(upShown), 'the back to top button does not appear further down');
    const u = up.getBoundingClientRect(), text = document.createRange();
    ok(u.width >= 44 && u.height >= 44 && u.right <= innerWidth && u.bottom <= innerHeight, 'the back to top button is too small, or off the screen');
    text.selectNodeContents($('footer .band'));
    ok([...text.getClientRects()].every(r => r.right <= u.left || r.bottom <= u.top || r.left >= u.right || r.top >= u.bottom), 'the back to top button covers the footer');
    up.click();
    ok(await until(() => scrollY === 0 && !upShown()), 'the back to top button did not go to the top and hide');
  }
  if (home) {
    const boxes = [...document.querySelectorAll('.project')];
    if (innerWidth > 600) {
      const small = () => getComputedStyle($('.top .home')).visibility === 'visible';
      ok(await until(() => !small()), 'the name shows twice on the opening screen');
      $('#projects').scrollIntoView({ behavior: 'instant' });
      ok(await until(small), 'the name is missing from the bar further down');
      scrollTo({ top: 0, behavior: 'instant' });
      ok(await until(() => !small()), 'the name shows twice after scrolling back up');
    }
    ok(boxes.length && boxes.every(b => !b.open), 'a project is open before anyone asks');
    ok($('.projects').offsetHeight < 1000, `the closed projects take up ${$('.projects').offsetHeight}px`);
    ok([...document.querySelectorAll('.stops > li > .row h3')].map(h => h.nextElementSibling.textContent).join() === 'Tesco,University of Salford,The Manchester College', 'the timeline is out of order');
    ok($('#barclays').closest('.education').id === 'btec', 'the Barclays placement is not inside the BTEC');
    ok([...document.querySelectorAll('#projects .project, #cybersecurity')].every(b => $(`.education .built a[href="#${b.id}"]`)), 'a project is missing from the degree on the timeline');
    $('.who a[href="#collabocraft"]').click();
    ok(await until(() => $('#collabocraft').open && Math.abs($('#collabocraft').getBoundingClientRect().top) < 200), 'a timeline link did not open its project');
    const skill = [...document.querySelectorAll('.used a')].find(a => $(a.hash).matches('.project:not([open])'));
    skill.click();
    ok($(skill.hash).open, 'a skill link did not open its project');
    location.hash = '#attack';
    ok(await until(() => boxes.filter(b => b.open).map(b => b.id).join() === 'morson-dashboard'), 'a link to the attack panel did not open Morson Dashboard alone');
    dispatchEvent(new Event('beforeprint'));
    ok(boxes.every(b => b.open), 'a project is closed in print');
    dispatchEvent(new Event('afterprint'));
    ok(boxes.filter(b => b.open).length === 1, 'printing did not put the projects back');
    for (const b of [...boxes, ...boxes.slice(0, -1).reverse()]) {
      const row = b.querySelector('summary');
      row.scrollIntoView({ block: 'center', behavior: 'instant' });
      await wait(40);
      const top = row.getBoundingClientRect().top;
      row.click();
      const jump = row.getBoundingClientRect().top - top, tall = document.documentElement.scrollHeight;
      await wait(80);
      ok(document.documentElement.scrollHeight === tall, `${b.id}: the page changes size while it scrolls, which shakes on phones`);
      ok(b.open && boxes.filter(x => x.open).length === 1, `${b.id}: opening it did not close the others`);
      ok(Math.abs(jump) < 2, `${b.id}: the row jumped ${Math.round(jump)}px when it opened`);
      const seen = () => { const r = b.getBoundingClientRect(); return Math.abs(r.top - 88) < 2 && !b.querySelector('.inside').getAnimations().length; };
      ok(await until(seen, 2500), `${b.id}: opening it did not bring it into view`);
    }
    boxes[0].querySelector('summary').click();
    ok(boxes.every(b => !b.open), 'an open project did not close');
    // The models need their projects open, and only printing opens them all.
    dispatchEvent(new Event('beforeprint'));
    const wall = $('[data-attack] [data-wall]'), tries = [...document.querySelectorAll('[data-try]')];
    for (const b of tries) {
      b.click();
      ok(b.getAttribute('aria-pressed') === 'true', `${b.textContent}: example not selected`);
      ok(![...wall.querySelectorAll('*')].some(n => /^(script|img|svg|a)$/i.test(n.localName) || [...n.attributes].some(a => /^on|^href$/.test(a.name)) || n.style.position || n.style.backgroundImage), `${b.textContent}: something unsafe reached the wall`);
    }
    $('[name=sanitiser][value=Off]').click();
    for (const b of tries) { b.click(); ok(/not run/.test($('[data-aside]').textContent) && wall.childElementCount, `${b.textContent}: no picture of the attack`); }
    type($('#attack-input'), '<img src=x onerror=alert(1)>mine');
    ok(!wall.querySelector('img') && wall.textContent.includes('onerror'), 'with the sanitiser off, typed HTML was not shown as text');

    $('[data-run]').click();
    ok(await until(() => /of 5 blocked/.test($('[data-tally]').textContent), 12000), 'the policy test did not finish');
    ok(/^5 of 5/.test($('[data-tally]').textContent), `the policy test said: ${$('[data-tally]').textContent}`);
    ok(/ 0 from other sites, 0 cookies/.test($('[data-tally]').textContent), 'something loaded from another site, or a cookie was set');

    ok(await until(() => $('[data-act=Share].locked')), 'the models did not open');
    const act = n => { $(`[data-act=${n}]`).click(); return $('[data-log] b').textContent; };
    ok(act('Edit') === 'Allowed' && act('Share') === 'Denied', 'CollaboCraft: a guest has the wrong permissions');
    $('[name=role][value=Stranger]').click();
    ok(act('Read') === 'Denied', 'CollaboCraft: a stranger can read the note');
    $('[name=role][value=Owner]').click();
    ok(act('Share') === 'Allowed', 'CollaboCraft: an owner cannot share');
    type($('#library-search'), 'film');
    ok(document.querySelectorAll('[data-shelf] li').length === 3, 'Digital library: search is wrong');
    const said = d => $(`[data-demo=${d}] [data-verdict]`).textContent;
    ok(await until(() => /^Unchanged/.test(said('evidence'))), 'Forensics: untouched evidence does not match');
    // The known SHA-256 of "abc".
    type($('#evidence-text'), 'abc');
    ok(await until(() => /^Changed/.test(said('evidence'))) && $('[data-now]').textContent === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'Forensics: the fingerprint is wrong');
    $('[data-restore]').click();
    ok(await until(() => /^Unchanged/.test(said('evidence'))), 'Forensics: the evidence was not restored');
    for (const b of document.querySelectorAll('[data-threat]')) { b.click(); ok(b.getAttribute('aria-pressed') === 'true' && $('.shields .on'), `Audit: ${b.textContent} has no defence`); }
    const people = () => document.querySelectorAll('[data-rows] li:not(.none)').length, ask = text => { type($('#inject-id'), text); return people(); };
    ok(ask('2') === 1 && ask('9') === 0 && ask('2 OR 1=1') === 4 && ask("2 or 'a'='a'") === 4 && ask('2 OR 1=2') === 1, 'Penetration test: a joined query returned the wrong people');
    ok(ask("2'") === 0 && /error/.test($('[data-rows]').textContent), 'Penetration test: a broken query gave no error');
    $('[name=query][value=prepared]').click();
    ok(ask('2') === 1 && ask('2 OR 1=1') === 0 && /^Blocked/.test(said('inject')), 'Penetration test: a prepared statement let the attack through');
    const nets = () => [...document.querySelectorAll('[data-nets] li')].map(l => l.children[1].textContent).join();
    ok(nets() === '10.0.0.0/25,10.0.0.128/26,10.0.0.192/27,10.0.0.224/28', `Networks: planned ${nets()}`);
    document.querySelectorAll('.needs input').forEach(n => type(n, '1000'));
    ok(nets() === '10.0.0.0/22,10.0.4.0/22,10.0.8.0/22,10.0.12.0/22', `Networks: planned ${nets()} for the largest sizes`);
    const width = () => $('.site').getBoundingClientRect().width / $('.stage').getBoundingClientRect().width;
    $('[name=screen][value=Phone]').click();
    ok(await until(() => width() < .5), 'Skeleton: the phone layout is not narrow');
    $('.bar-top label').click();
    ok(await until(() => Math.abs($('.menu').getBoundingClientRect().left - $('.site').getBoundingClientRect().left) < 1 && getComputedStyle($('.menu')).visibility === 'visible'), 'Skeleton: the menu did not slide in');
    $('[name=screen][value=Laptop]').click();
    ok(await until(() => width() > .99), 'Skeleton: the laptop layout is not full width');
    const theme = $('#theme').getAttribute('aria-pressed'), sizes = () => [...document.querySelectorAll('.hero h1, .lede, .hero .btn')].map(n => { const b = n.getBoundingClientRect(); return [n.offsetLeft, n.offsetTop, b.width, b.height, getComputedStyle(n).fontSize].join(' '); }).join();
    const before = sizes();
    $('#theme').click();
    ok($('#theme').getAttribute('aria-pressed') !== theme, 'the theme button does nothing');
    ok(sizes() === before, 'the opening screen has different sizes in the light and dark themes');
  } else {
    const box = $('[data-demo=wall]'), wall = box.querySelector('[data-wall]'), status = box.querySelector('[data-status]'), press = s => box.querySelector(s).click();
    const shows = text => until(() => wall.textContent.includes(text));
    box.scrollIntoView();
    ok(wall.textContent.includes('412 signed in') && !wall.querySelector('img, [onclick]'), 'model: the first slide is wrong or unsafe');
    press('[data-visitor]');
    ok(await shows('413 signed in'), 'model: a new visitor did not reach the wall');
    press('[data-power=api]'); press('[data-visitor]');
    await wait(3300);
    ok(wall.textContent.includes('413 signed in'), 'model: the last value was lost when the API went down');
    press('[data-power=api]');
    ok(await shows('414 signed in'), 'model: the wall did not catch up when the API came back');
    press('[data-power=server]');
    type(box.querySelector('[data-heading]'), 'Changed'); press('[data-save]');
    ok(/Not saved/.test(box.querySelector('[data-say]').textContent), 'model: saved without a server');
    ok(await until(() => /Still playing revision 7/.test(status.textContent)) && !wall.textContent.includes('Changed'), 'model: the wall did not play on without the server');
    press('[data-power=server]'); press('[data-save]');
    ok(await shows('Changed') && /revision 8/.test(status.textContent), 'model: the edit did not arrive once the server was back');

    const [a, b] = document.querySelectorAll('[data-desk]');
    a.querySelector('[data-save]').click(); b.querySelector('[data-save]').click();
    ok(/Refused/.test(b.querySelector('[data-say]').textContent), 'conflict: an outdated save was accepted');
    b.querySelector('[data-theirs]').click();
    ok(b.querySelector('input').value === a.querySelector('input').value, 'conflict: their version did not load');
  }
  await fetch('/result', { method: 'POST', body: JSON.stringify(results) }).catch(() => {});
};

// The test script reports over the network, which the real policy forbids, so only that one permission is added.
const instrumented = p => html[p].replace("script-src 'self'", "script-src 'self'; connect-src 'self'").replace('</head>', '<script src="/in-page.js" defer></script></head>');
await Promise.all(['index.html', 'morson-dashboard.html'].flatMap(p => [1440, 390].map(async width => {
  try {
    const results = await ask('frame', {
      // Chrome's window can't be narrower than 500px, so the page is shown in a frame of the right width.
      '/frame': () => ({ type: 'text/html', body: `<!DOCTYPE html><iframe src="/${p}" width="${width}" height="900" style="border:0"></iframe>` }),
      [`/${p}`]: () => ({ type: 'text/html', body: instrumented(p) }),
      '/in-page.js': () => ({ type: 'text/javascript', body: `addEventListener('load', () => (${inPage})(${width}).catch(err => fetch('/result', { method: 'POST', body: JSON.stringify([[false, 'the test stopped: ' + err.message]]) })));` })
    }, ['--window-size=1500,950']);
    for (const [ok, what] of results) check(ok, `${p} at ${width}px: ${what}`);
  } catch (err) { check(false, `${p} at ${width}px: ${err.message}`); }
})));

/* ---------- Layout, from small phones to large monitors, upright and sideways ---------- */
const measure = async pages => {
  const sizes = [[320, 568], [360, 700], [360, 740], [375, 667], [390, 844], [430, 932], [600, 960], [680, 900], [768, 1024], [844, 390], [980, 700], [1024, 768], [1310, 800], [1440, 900], [2560, 1300]], problems = [];
  let count = 0;
  for (const page of pages) for (const [width, height] of sizes) {
    const frame = document.createElement('iframe');
    Object.assign(frame, { width, height, src: `/${page}` });
    await new Promise(done => { frame.onload = done; document.body.append(frame); });
    const doc = frame.contentDocument, view = frame.contentWindow;
    await doc.fonts.ready;
    for (const open of doc.querySelector('details') ? [false, true] : [false]) {
    for (const b of doc.querySelectorAll('details')) b.open = open;
    const bad = (when, what) => { count++; if (when) problems.push(`${page} at ${width}x${height}${open ? ', projects open' : ''}: ${what}`); };
    bad(doc.documentElement.scrollWidth > width || doc.body.scrollWidth > width, 'scrolls sideways');
    const shown = [...doc.querySelectorAll('main *, header *')].filter(n => n.getClientRects().length && !n.closest('svg, .sr'));
    const called = n => `${n.localName} "${n.textContent.trim().slice(0, 30)}"`;
    const squashed = shown.find(n => {
      const text = [...n.childNodes].filter(c => c.nodeType === 3).map(c => c.data.trim()).join(' ');
      const { width: w, height: h } = n.getBoundingClientRect(), style = view.getComputedStyle(n);
      return text.length > 24 && style.display !== 'inline' && w < 130 && h > 4 * parseFloat(style.fontSize) * 1.4;
    });
    bad(squashed, `${squashed && called(squashed)} is squashed into a narrow column`);
    const split = [...doc.querySelectorAll('.seg')].find(s => s.getClientRects().length && new Set([...s.querySelectorAll('label')].map(l => Math.round(l.getBoundingClientRect().top))).size > 1);
    bad(split, 'a set of options is split over two lines');
    const small = shown.find(n => /^(a|button)$/.test(n.localName) && view.getComputedStyle(n).display !== 'inline' && n.getBoundingClientRect().height < 24);
    bad(small, `${small && called(small)} is too small to tap`);
    const wide = [...doc.querySelectorAll('.used a')].find(a => a.getBoundingClientRect().right > a.closest('li').getBoundingClientRect().right + 1);
    bad(wide, `the skill link "${wide && wide.textContent}" runs past its row`);
    const labels = [...doc.querySelectorAll('.axis text')].map(t => t.getBoundingClientRect()).filter(r => r.width);
    bad(labels.some((r, i) => i && r.left < labels[i - 1].right + 4), 'the timeline years run into each other');
    const chart = doc.querySelector('.stops')?.getBoundingClientRect();
    for (const t of doc.querySelectorAll('.bar text')) {
      const r = t.getBoundingClientRect(), of = t.previousElementSibling.getBoundingClientRect(), gap = t.classList.contains('in') ? r.left < of.left || r.right > of.right : r.left < of.right && r.right > of.left;
      if (r.width) bad(gap || r.left < chart.left || r.right > chart.right, `the dates "${t.textContent}" do not fit the timeline`);
    }
    const photo = doc.querySelector('.hero');
    if (photo && height > 380 && width > 340) bad(doc.querySelector('.hero .go').getBoundingClientRect().bottom > height, 'the first buttons are below the first screen');
    }
    frame.remove();
  }
  await fetch('/result', { method: 'POST', body: JSON.stringify({ problems, count }) });
};
try {
  const { problems, count } = await ask('layout', {
    '/layout': () => ({ type: 'text/html', body: `<!DOCTYPE html><body><script>(${measure})(${JSON.stringify(pages)})</script>` })
  }, ['--window-size=1500,950']);
  passed += count - problems.length;
  failures.push(...problems);
} catch (err) { check(false, `Layout: ${err.message}`); }

for (const f of failures) console.error(`FAILED  ${f}`);
console.log(`${passed} passed, ${failures.length} failed`);
process.exitCode = failures.length ? 1 : 0;
