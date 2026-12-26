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

    /* Morson Dashboard: every slide is cleaned before a screen shows it. With that switched off, `drawn` is a picture of what the attack would do. Nothing here runs it. */
    attack(box) {
      const attacks = {
        image: {
          html: '<p>Welcome, visitors</p><img src="x" onerror="alert(\'This screen is mine now\')">',
          drawn: () => { const n = el('div', null, 'dialog'); n.append(el('p', 'This screen is mine now'), el('span', 'OK')); return [el('p', 'Welcome, visitors'), n]; },
          effect: 'The picture is missing on purpose. When it fails to load, the attacker’s code runs.'
        },
        script: {
          html: '<b>Lunch is at 12</b><script>location = "https://evil.example"</script>',
          drawn: () => { const n = el('div', null, 'page'); n.append(el('span', 'evil.example'), el('p', 'Any page the attacker likes')); return [n]; },
          effect: 'The screen leaves the slideshow and opens the attacker’s site.'
        },
        cover: {
          html: '<div style="position:fixed; inset:0; background:url(//evil.example/red.png)">Pay your invoice here</div>',
          drawn: () => [el('div', 'Pay your invoice here', 'cover')],
          effect: 'No code needed. The styles stretch a fake notice over the whole screen.'
        }
      };
      const input = box.querySelector('textarea'), wall = box.querySelector('[data-wall]'), verdict = box.querySelector('[data-verdict]');
      const paint = () => {
        const { result, cut } = cleanHtml(input.value), off = box.querySelector('[value=Off]').checked;
        const known = Object.values(attacks).find(a => a.html === input.value);
        wall.replaceChildren(...(!off ? [result] : known ? known.drawn() : [el('pre', input.value)]));
        wall.classList.toggle('blank', !wall.textContent.trim());
        box.classList.toggle('off', off);
        verdict.textContent = !off ? cut ? 'Blocked. Only the safe parts reached the screen.' : 'Safe. There was nothing to remove.'
          : known ? `${known.effect} (Drawn here, not run.)` : 'A real screen would run this as it stands. This page won’t, so here it is as text.';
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
  };

  for (const box of document.querySelectorAll('[data-demo]')) {
    // A fault in one model must not take the others down.
    try { demos[box.dataset.demo](box); } catch (err) { console.error(`Demo "${box.dataset.demo}" failed`, err); box.hidden = true; }
  }
}
