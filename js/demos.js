// Small working models of the projects. Each gets its own element and touches nothing else.
{
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const el = (tag, text, cls) => {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };

  const demos = {
    /* CollaboCraft: every request goes through one check against the policy. */
    access(box) {
      const policy = { Stranger: [], Guest: ['Read', 'Edit'], Owner: ['Read', 'Edit', 'Share', 'Delete'] };
      const allowed = (role, act) => policy[role].includes(act);
      const lines = box.querySelector('[data-lines]'), log = box.querySelector('[data-log]'), doc = box.querySelector('.doc');
      const first = [...lines.children].map(l => l.textContent);
      const extra = ['Book the usability test', 'Hash passwords before storing', 'Share the timetable'];
      let shared = 0, fresh = true;
      const role = () => box.querySelector('[name=role]:checked').value;
      const reset = () => lines.replaceChildren(...first.map(t => el('li', t)));
      const run = {
        Read: () => 'opened the notes',
        Edit: () => {
          if (lines.children.length >= 5) reset();
          const t = extra[(lines.children.length - 2 + extra.length) % extra.length];
          lines.append(el('li', t, 'new'));
          return 'added a line';
        },
        Share: () => `shared with ${++shared} ${shared === 1 ? 'person' : 'people'}`,
        Delete: () => { doc.classList.add('gone'); return 'deleted, restoring in 2 seconds'; }
      };
      const paint = () => box.querySelectorAll('[data-act]').forEach(b => b.classList.toggle('locked', !allowed(role(), b.dataset.act)));
      let timer;
      box.addEventListener('change', paint);
      box.addEventListener('click', e => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (!act) return;
        clearTimeout(timer);
        doc.classList.remove('gone');
        const ok = allowed(role(), act);
        const row = el('li', null, ok ? null : 'no');
        row.append(el('b', ok ? 'Allowed' : 'Denied'), ` ${role()}, ${act.toLowerCase()}: ${ok ? run[act]() : role() === 'Guest' ? 'only the owner can' : 'the note isn’t shared with them'}`);
        if (fresh) { log.replaceChildren(); fresh = false; }
        log.prepend(row);
        while (log.children.length > 3) log.lastChild.remove();
        if (ok && act === 'Delete') timer = setTimeout(() => { reset(); doc.classList.remove('gone'); }, 2000);
      });
      paint();
    },

    /* Borrow My Charger: 1,000 generated entries and a nearest-five search. */
    chargers(box) {
      const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
      const near = box.querySelector('[data-near]'), time = box.querySelector('[data-time]');
      let rows = [], at = { x: .56, y: .46 }, w = 1, h = 1;
      const generate = () => {
        const t = performance.now();
        const towns = Array.from({ length: 9 }, () => [Math.random(), Math.random(), .05 + Math.random() * .13]);
        const spread = () => Math.random() + Math.random() + Math.random() - 1.5;
        const inside = v => (v > .01 && v < .99 ? v : Math.random());
        rows = Array.from({ length: 1000 }, (_, i) => {
          const [x, y, r] = towns[i % 9], loose = i % 4 === 0;
          return {
            id: String(i + 1).padStart(4, '0'), kw: [3.6, 7.4, 22][Math.floor(Math.random() * 3)], price: 80 + Math.floor(Math.random() * 28) * 10,
            x: loose ? Math.random() : inside(x + spread() * r * 1.6), y: loose ? Math.random() : inside(y + spread() * r * 2)
          };
        });
        time.textContent = `Made in ${Math.max(.1, performance.now() - t).toFixed(1)} ms`;
      };
      const draw = () => {
        const best = rows.map(r => ({ r, d: Math.hypot((r.x - at.x) * w, (r.y - at.y) * h) })).sort((a, b) => a.d - b.d).slice(0, 5);
        const dot = (x, y, s, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); };
        ctx.clearRect(0, 0, w, h);
        for (const r of rows) dot(r.x * w, r.y * h, 1.7, '#ffffff80');
        const X = at.x * w, Y = at.y * h;
        ctx.strokeStyle = '#93aaff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X, Y, best[4].d + 7, 0, 7); ctx.stroke();
        for (const { r } of best) {
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(r.x * w, r.y * h); ctx.stroke();
          dot(r.x * w, r.y * h, 4.5, '#93aaff');
        }
        dot(X, Y, 7, '#1b1c19'); dot(X, Y, 4, '#fff');
        near.replaceChildren(...best.map(({ r }) => {
          const li = el('li');
          li.append(el('b', `Charger ${r.id}`), el('span', `${r.kw} kW`), el('span', `£${(r.price / 100).toFixed(2)}/hour`));
          return li;
        }));
      };
      // Drawing waits a frame, because it changes sizes that are still being measured.
      const fit = new ResizeObserver(() => requestAnimationFrame(() => {
        const s = Math.min(devicePixelRatio || 1, 2);
        w = cv.clientWidth; h = cv.clientHeight;
        if (!w || !h) return;
        cv.width = w * s; cv.height = h * s; ctx.setTransform(s, 0, 0, s, 0, 0);
        draw();
      }));
      const keep = v => Math.min(.99, Math.max(.01, v));
      const move = e => { const r = cv.getBoundingClientRect(); at = { x: keep((e.clientX - r.x) / r.width), y: keep((e.clientY - r.y) / r.height) }; draw(); };
      cv.addEventListener('click', move);
      cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons) move(e); });
      cv.addEventListener('keydown', e => {
        const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!s) return;
        e.preventDefault();
        at = { x: keep(at.x + s[0] * .03), y: keep(at.y + s[1] * .03) };
        draw();
      });
      box.querySelector('[data-gen]').addEventListener('click', () => { generate(); draw(); });
      generate();
      draw(); // Fills the list now, so the project does not grow after it opens.
      fit.observe(cv);
    },

    /* Medical check-in: one screen, two languages. */
    checkin(box) {
      const words = {
        en: { hello: 'Welcome', help: 'Hold your QR code up to the scanner.', scan: 'Scan code', done: 'You’re checked in', seat: 'Please take a seat.', again: 'Start again' },
        cy: { hello: 'Croeso', help: 'Daliwch eich cod QR o flaen y sganiwr.', scan: 'Sganio’r cod', done: 'Rydych wedi cofrestru', seat: 'Cymerwch sedd, os gwelwch yn dda.', again: 'Dechrau eto' }
      };
      const kiosk = box.querySelector('[data-kiosk]'), button = kiosk.querySelector('button');
      let done = false;
      const put = (k, t) => { const n = kiosk.querySelector(`[data-t=${k}]`); if (n.textContent !== t) n.textContent = t; };
      const paint = () => {
        const lang = box.querySelector('[name=lang]:checked').value, w = words[lang];
        kiosk.lang = lang;
        put('hello', done ? w.done : w.hello); put('help', done ? w.seat : w.help); put('scan', done ? w.again : w.scan);
        kiosk.classList.toggle('done', done);
      };
      box.addEventListener('change', paint);
      button.addEventListener('click', () => {
        if (kiosk.classList.contains('busy')) return;
        if (done) { done = false; return paint(); }
        kiosk.classList.add('busy');
        setTimeout(() => { kiosk.classList.remove('busy'); done = true; paint(); }, calm.matches ? 0 : 1100);
      });
    },

    /* Digital library: search, and borrow or return. */
    library(box) {
      const items = [
        ['The Cuckoo’s Egg', 'Clifford Stoll', 'Book'], ['WarGames', 'John Badham', 'Film'], ['Clean Code', 'Robert C. Martin', 'Book'],
        ['The Code Book', 'Simon Singh', 'Book'], ['Sneakers', 'Phil Alden Robinson', 'Film'], ['Applied Cryptography', 'Bruce Schneier', 'Book'],
        ['The Imitation Game', 'Morten Tyldum', 'Film'], ['Effective Java', 'Joshua Bloch', 'Book']
      ].map(([title, by, type]) => ({ title, by, type, out: false }));
      const shelf = box.querySelector('[data-shelf]'), total = box.querySelector('[data-total]'), input = box.querySelector('input');
      const marked = (text, q) => {
        const b = el('b'), i = q ? text.toLowerCase().indexOf(q) : -1;
        if (i < 0) b.textContent = text;
        else b.append(text.slice(0, i), el('mark', text.slice(i, i + q.length)), text.slice(i + q.length));
        return b;
      };
      const paint = () => {
        const q = input.value.trim().toLowerCase();
        const hits = items.filter(i => `${i.title} ${i.by} ${i.type}`.toLowerCase().includes(q));
        shelf.replaceChildren(...hits.map(i => {
          const li = el('li'), info = el('div'), b = el('button');
          const show = () => { b.textContent = i.out ? 'Return' : 'Borrow'; b.setAttribute('aria-label', `${b.textContent} ${i.title}`); li.classList.toggle('out', i.out); };
          b.type = 'button';
          b.addEventListener('click', () => { i.out = !i.out; show(); count(hits); });
          info.append(marked(i.title, q), el('span', `${i.type}, ${i.by}`));
          show();
          li.append(info, b);
          return li;
        }));
        count(hits);
      };
      const count = hits => {
        const out = items.filter(i => i.out).length;
        total.textContent = (hits.length ? `${hits.length} of ${items.length} items` : 'Nothing matches. Try a title, a name, “book” or “film”.') + (out ? `, ${out} on loan` : '');
      };
      input.addEventListener('input', paint);
      paint();
    },

    /* Digital forensics: a fingerprint shows whether evidence has changed. */
    evidence(box) {
      if (!globalThis.crypto?.subtle) throw new Error('This page has no secure connection, so the browser offers no hashing');
      const input = box.querySelector('input'), first = box.querySelector('[data-first]'), now = box.querySelector('[data-now]'), verdict = box.querySelector('[data-verdict]');
      const start = input.value;
      const print = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
      const original = print(start);
      const check = async () => {
        const text = input.value, [a, b] = await Promise.all([original, print(text)]);
        if (text !== input.value) return; // A newer letter has been typed since.
        first.textContent = a;
        now.replaceChildren(...(a === b ? [b] : [...b].map((c, i) => (c === a[i] ? c : el('mark', c)))));
        const changed = [...b].filter((c, i) => c !== a[i]).length;
        verdict.textContent = changed ? `Changed. ${changed} of 64 characters are different.` : 'Unchanged. The fingerprints match.';
        verdict.classList.toggle('no', !!changed);
      };
      input.addEventListener('input', check);
      box.querySelector('[data-restore]').addEventListener('click', () => { input.value = start; check(); });
      check();
    },

    /* Security audit: which parts of the shops' design answer each threat. */
    defences(box) {
      const answers = [
        [[0, 1, 2], 'Encrypted data is no use to a thief, and the network watches for break-ins.'],
        [[4, 5], 'Staff learn to spot false emails, and filters stop many of them.'],
        [[5, 0], 'Every device is kept up to date and scanned.'],
        [[0, 2], 'Floods of traffic are noticed and turned away before they reach the tills.'],
        [[6, 5], 'The shops can restore their data, so there’s no need to pay.'],
        [[3, 2], 'People can open only what their job needs, and activity is monitored.'],
        [[7], 'Cameras watch the card terminals for tampering.']
      ];
      const buttons = [...box.querySelectorAll('[data-threat]')], shields = [...box.querySelectorAll('.shields li')], verdict = box.querySelector('[data-verdict]');
      const pick = n => {
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === n));
        shields.forEach((s, i) => s.classList.toggle('on', answers[n][0].includes(i)));
        verdict.replaceChildren(el('b', `${answers[n][0].map((i, at) => { const t = shields[i].textContent; return at && t !== 'CCTV' ? t.toLowerCase() : t; }).join(', ')}. `), answers[n][1]);
      };
      buttons.forEach((b, i) => b.addEventListener('click', () => pick(i)));
      pick(4);
    },

    /* Penetration test: typed text joined into a query is run as part of it. Nothing here is a real database. */
    inject(box) {
      const people = [[1, 'Amira Khan'], [2, 'Tom Ellis'], [3, 'Grace Obi'], [4, 'Li Wei']];
      const input = box.querySelector('[type=text]'), query = box.querySelector('[data-query]'), rows = box.querySelector('[data-rows]'), verdict = box.querySelector('[data-verdict]');
      // Reads the few conditions this imitation understands: numbers, and comparisons joined with OR. Null is a broken query.
      const reads = text => {
        const [id, ...others] = text.trim().split(/\s+or\s+/i);
        if (!/^\d+$/.test(id)) return null;
        const tests = others.map(t => /^(\d+|'[^']*')\s*=\s*(\d+|'[^']*')$/.exec(t.trim()));
        return tests.includes(null) ? null : { id: +id, all: tests.some(t => t[1] === t[2]) };
      };
      const run = () => {
        const text = input.value, safe = box.querySelector('[name=query]:checked').value === 'prepared';
        query.replaceChildren('SELECT name FROM customers WHERE id = ', safe ? '?' : el('mark', text));
        const whole = /^\s*\d+\s*$/.test(text), read = safe ? { id: whole ? +text : NaN, all: false } : reads(text);
        const found = read ? people.filter(([id]) => read.all || id === read.id) : [];
        rows.replaceChildren(...(found.length ? found.map(([id, name]) => { const li = el('li'); li.append(el('b', name), el('span', `Customer ${id}`)); return li; }) : [el('li', read ? 'No customers' : 'Database error', 'none')]));
        const leak = !!read?.all;
        verdict.textContent = leak ? `Broken into. The added test is always true, so all ${people.length} customers came back.`
          : !read ? 'The error is a clue: the site runs what you type.'
          : safe && !whole ? 'Blocked. The text was compared as a value, and never run.' : 'A normal search.';
        verdict.classList.toggle('no', leak || !read);
      };
      box.addEventListener('input', run);
      box.addEventListener('change', run);
      box.addEventListener('click', e => { const b = e.target.closest('[data-try-id]'); if (b) { input.value = b.dataset.tryId; run(); } });
      run();
    },

    /* Networks: the largest network goes first, and each is the smallest power of two that fits. */
    subnets(box) {
      const inputs = [...box.querySelectorAll('input')], share = box.querySelector('[data-share]'), nets = box.querySelector('[data-nets]'), total = box.querySelector('[data-total]');
      const plan = () => {
        const asked = inputs.map((n, i) => ({ name: n.name, i, hosts: Math.min(1000, Math.max(1, Math.floor(+n.value) || 1)) }));
        let at = 0;
        const list = asked.sort((a, b) => b.hosts - a.hosts || a.i - b.i).map(n => {
          // Two addresses in every network are kept: one names it, and one reaches every device in it.
          const bits = Math.max(2, Math.ceil(Math.log2(n.hosts + 2))), size = 2 ** bits, from = at;
          at += size;
          return { ...n, size, address: `10.0.${from >> 8}.${from & 255}/${32 - bits}` };
        });
        share.replaceChildren(...list.map(n => { const s = el('i', null, `net-${n.i}`); s.style.flexGrow = n.size; return s; }));
        nets.replaceChildren(...list.map(n => {
          const li = el('li', null, `net-${n.i}`);
          li.append(el('b', n.name), el('span', n.address), el('span', `room for ${(n.size - 2).toLocaleString('en-GB')}`));
          return li;
        }));
        total.textContent = `${at.toLocaleString('en-GB')} addresses in total`;
      };
      box.addEventListener('input', plan);
      box.addEventListener('change', e => { e.target.value = Math.min(1000, Math.max(1, Math.floor(+e.target.value) || 1)); plan(); });
      plan();
    },

    /* Morson Dashboard: a save must name the revision it started from. */
    conflict(box) {
      const store = { text: 'Fire drill at 11:00', rev: 4 };
      const shown = box.querySelector('[data-stored]'), rev = box.querySelector('[data-rev]');
      const sync = () => { shown.textContent = store.text; rev.textContent = `Revision ${store.rev}`; };
      for (const desk of box.querySelectorAll('[data-desk]')) {
        const input = desk.querySelector('input'), save = desk.querySelector('[data-save]'), ask = desk.querySelector('[data-ask]'), say = desk.querySelector('[data-say]');
        let opened = store.rev;
        const settle = text => { ask.hidden = true; save.hidden = false; say.textContent = text; say.className = ''; };
        const write = () => { store.text = input.value; opened = ++store.rev; sync(); settle(`Saved as revision ${opened}`); };
        save.addEventListener('click', () => {
          if (opened === store.rev) return write();
          say.textContent = `Refused. You opened revision ${opened}, and it is now ${store.rev}.`;
          say.className = 'no';
          ask.hidden = false; save.hidden = true;
          ask.querySelector('button').focus();
        });
        desk.querySelector('[data-mine]').addEventListener('click', () => { write(); save.focus(); });
        desk.querySelector('[data-theirs]').addEventListener('click', () => { input.value = store.text; opened = store.rev; settle(`Loaded revision ${opened}`); save.focus(); });
        settle(`Opened revision ${opened}`);
      }
      sync();
    },

    /* Morson Dashboard from end to end: edit, clean, store, fill, play. The wall only ever knows what its last check told it. */
    wall(box) {
      const $ = s => box.querySelector(s);
      const heading = $('[data-heading]'), figure = $('[data-figure]'), say = $('[data-say]'), status = $('[data-status]'), screen = $('[data-wall]');
      const on = { api: true, server: true };
      const source = { visitors: { today: 412 } };
      let seenByServer = structuredClone(source), record = null, playing = '';

      // As in JsonApi.php: {a.b} looks a value up, and {a.b:2} gives it two decimals.
      const lookup = (data, path) => path.split('.').reduce((at, k) => (at && typeof at === 'object' && Object.hasOwn(at, k) ? at[k] : undefined), data);
      const format = (template, data) => {
        let filled = !template.includes('{');
        const text = template.replace(/\{([^{}]+?)(?::(\d))?\}/g, (_, path, places) => {
          let v = lookup(data, path);
          if (v == null || typeof v === 'object') return '';
          filled = true;
          return places == null ? String(v) : v.toLocaleString('en-GB', { minimumFractionDigits: +places, maximumFractionDigits: +places });
        });
        return filled ? text.replace(/\s+/g, ' ').trim() : '';
      };
      const pulse = part => { part.classList.remove('sent'); void part.offsetWidth; part.classList.add('sent'); };

      const showCuts = () => $('[data-cuts]').replaceChildren(...markCuts(cleanHtml(heading.value).pieces));
      const showServer = () => {
        const text = el('div');
        text.append(record.heading.cloneNode(true));
        $('[data-record]').replaceChildren(el('b', `Revision ${record.rev}`), el('span', text.innerHTML), el('span', record.figure));
        $('[data-api]').textContent = on.api ? JSON.stringify(source) : `No answer. Keeping ${JSON.stringify(seenByServer.visitors)}`;
      };
      // A figure that can't be filled keeps the last value it had.
      const fill = () => { if (on.api) seenByServer = structuredClone(source); record.shown = format(record.figure, seenByServer) || record.shown; };
      const save = () => {
        if (!on.server) { say.textContent = 'Not saved. The server can’t be reached, so your changes stay here.'; say.className = 'no'; return; }
        record = { heading: cleanHtml(heading.value).result, figure: figure.value.trim(), rev: (record?.rev ?? 6) + 1, shown: record?.shown ?? '' };
        fill(); showServer();
        say.textContent = `Saved as revision ${record.rev}`; say.className = '';
      };
      const check = () => {
        if (!on.server) { status.textContent = `No answer from the server. Still playing revision ${playing.split(' ')[0]}.`; return; }
        fill();
        const next = `${record.rev} ${record.shown}`;
        if (next !== playing) {
          const text = el('div');
          text.append(record.heading.cloneNode(true));
          screen.replaceChildren(text, el('strong', record.shown));
          if (playing) pulse($('.wallside'));
          playing = next;
        }
        status.textContent = `Playing revision ${record.rev}`;
      };

      $('[data-save]').addEventListener('click', () => { save(); if (on.server) pulse($('.bench')); });
      heading.addEventListener('input', () => { showCuts(); say.textContent = 'Not saved yet'; say.className = ''; });
      figure.addEventListener('input', () => { say.textContent = 'Not saved yet'; say.className = ''; });
      $('[data-visitor]').addEventListener('click', () => { source.visitors.today++; showServer(); });
      for (const b of box.querySelectorAll('[data-power]')) b.addEventListener('click', () => {
        const key = b.dataset.power;
        on[key] = !on[key];
        b.setAttribute('aria-pressed', on[key]);
        b.querySelector('span').textContent = on[key] ? 'on' : 'off';
        box.classList.toggle(`no-${key}`, !on[key]);
        showServer();
      });
      showCuts(); save(); check();
      say.textContent = 'Saved as revision 7';
      let timer;
      const watch = new IntersectionObserver(([e]) => { clearInterval(timer); if (e.isIntersecting) timer = setInterval(check, 3000); });
      watch.observe(box);
    }
  };

  for (const box of document.querySelectorAll('[data-demo]')) {
    // A fault in one model must not take the others down.
    try { demos[box.dataset.demo](box); } catch (err) { console.error(`Demo "${box.dataset.demo}" failed`, err); box.hidden = true; }
  }
}
