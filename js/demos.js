// One small working model per project. Each gets its own element and touches nothing else.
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
      const policy = { Viewer: ['Read'], Member: ['Read', 'Edit'], Owner: ['Read', 'Edit', 'Share', 'Delete'] };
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
        const row = el('li', null, ok ? 'ok' : 'no');
        row.append(el('b', ok ? 'Allowed' : 'Denied'), ` ${role()}, ${act.toLowerCase()}: ${ok ? run[act]() : 'role has no permission'}`);
        if (fresh) { log.replaceChildren(); fresh = false; }
        log.prepend(row);
        while (log.children.length > 3) log.lastChild.remove();
        if (ok && act === 'Delete') timer = setTimeout(() => { reset(); doc.classList.remove('gone'); }, 2000);
      });
      paint();
    },

    /* Hack Camp: drag to rearrange, with live tiles. */
    board(box, onScreen) {
      const list = box.querySelector('[data-tiles]'), say = box.querySelector('[data-say]');
      const tiles = () => [...list.children];
      const swap = (a, b) => {
        const before = new Map(tiles().map(t => [t, t.getBoundingClientRect()]));
        const mark = document.createComment('');
        a.replaceWith(mark); b.replaceWith(a); mark.replaceWith(b);
        if (!calm.matches) for (const t of tiles()) {
          if (t.classList.contains('held')) continue;
          const o = before.get(t), n = t.getBoundingClientRect();
          t.animate([{ transform: `translate(${o.x - n.x}px,${o.y - n.y}px)` }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
        }
      };
      let held = null, grab = null;
      const place = e => {
        held.style.transform = '';
        const r = held.getBoundingClientRect();
        held.style.transform = `translate(${e.clientX - grab.x - r.x}px,${e.clientY - grab.y - r.y}px) scale(1.03)`;
      };
      list.addEventListener('pointerdown', e => {
        const t = e.target.closest('li');
        if (!t || e.button) return;
        // On touch only the title row drags, so the page still scrolls over the tiles.
        if (e.pointerType !== 'mouse' && !e.target.closest('b')) return;
        const r = t.getBoundingClientRect();
        held = t; grab = { x: e.clientX - r.x, y: e.clientY - r.y };
        t.classList.add('held');
      });
      addEventListener('pointermove', e => {
        if (!held) return;
        const over = tiles().find(t => {
          if (t === held || t.getAnimations().length) return false;
          const r = t.getBoundingClientRect();
          return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
        });
        if (over) swap(held, over);
        place(e);
      });
      const drop = () => {
        if (!held) return;
        held.classList.remove('held'); held.style.transform = ''; held = null;
      };
      addEventListener('pointerup', drop);
      addEventListener('pointercancel', drop);
      list.addEventListener('keydown', e => {
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key];
        const all = tiles(), t = e.target.closest('li'), i = all.indexOf(t);
        if (!step || !t) return;
        e.preventDefault();
        if (!all[i + step]) return;
        swap(t, all[i + step]);
        t.focus();
        say.textContent = `${t.dataset.name} moved to position ${i + step + 1} of ${all.length}`;
      });
      const bars = [...box.querySelectorAll('rect')], count = box.querySelector('[data-count]');
      let v = bars.map(b => +b.getAttribute('height')), n = 42;
      setInterval(() => {
        if (!onScreen() || calm.matches || document.hidden) return;
        v = [...v.slice(1), 8 + Math.random() * 30];
        bars.forEach((b, i) => { b.setAttribute('height', v[i]); b.setAttribute('y', 40 - v[i]); });
        n = Math.max(20, n + Math.round(Math.random() * 6 - 3));
        count.textContent = n;
      }, 1400);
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
        for (const r of rows) dot(r.x * w, r.y * h, 1.7, '#ffffffa0');
        const X = at.x * w, Y = at.y * h;
        ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X, Y, best[4].d + 7, 0, 7); ctx.stroke();
        for (const { r } of best) {
          ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(r.x * w, r.y * h); ctx.stroke();
          dot(r.x * w, r.y * h, 4.5, '#ffd400');
        }
        dot(X, Y, 7, '#15171a'); dot(X, Y, 4, '#fff');
        near.replaceChildren(...best.map(({ r }) => {
          const li = el('li');
          li.append(el('b', `Charger ${r.id}`), el('span', `${r.kw} kW`), el('span', `£${(r.price / 100).toFixed(2)}/hour`));
          return li;
        }));
      };
      const fit = new ResizeObserver(() => {
        const s = Math.min(devicePixelRatio || 1, 2);
        w = cv.clientWidth; h = cv.clientHeight;
        if (!w || !h) return;
        cv.width = w * s; cv.height = h * s; ctx.setTransform(s, 0, 0, s, 0, 0);
        draw();
      });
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
          const li = el('li'), info = el('div'), b = el('button', i.out ? 'Return' : 'Borrow');
          b.type = 'button';
          b.setAttribute('aria-label', `${b.textContent} ${i.title}`);
          b.addEventListener('click', () => { i.out = !i.out; b.textContent = i.out ? 'Return' : 'Borrow'; b.setAttribute('aria-label', `${b.textContent} ${i.title}`); li.classList.toggle('out', i.out); count(hits); });
          info.append(marked(i.title, q), el('span', `${i.type}, ${i.by}`));
          li.classList.toggle('out', i.out);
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

    /* First portfolio: the page reflows with container queries. */
    responsive(box) {
      const page = box.querySelector('[data-page]'), range = box.querySelector('input'), out = box.querySelector('[data-w]');
      const paint = () => {
        const max = page.parentElement.clientWidth, min = Math.min(170, max);
        const w = Math.round(min + (max - min) * range.value / 100);
        page.style.width = `${w}px`;
        out.textContent = `${w} px`;
      };
      range.addEventListener('input', paint);
      const fit = new ResizeObserver(paint);
      fit.observe(page.parentElement);
    }
  };

  const seen = new WeakSet();
  const watch = new IntersectionObserver(list => list.forEach(e => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))));
  for (const box of document.querySelectorAll('[data-demo]')) {
    watch.observe(box);
    // A fault in one model must not take the others down.
    try { demos[box.dataset.demo](box, () => seen.has(box)); } catch (err) { console.error(`Demo "${box.dataset.demo}" failed`, err); box.hidden = true; }
  }
}
