// Compares js/sanitizer.js with the PHP it was ported from: `node tests/sanitizer.mjs [path to Morson Dashboard] [seed]`
// 5,000 random well-formed slides must come out the same from both. 5,000 broken ones must come out safe from both.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ask } from './chrome.mjs';

const app = resolve(process.argv[2] || fileURLToPath(new URL('../../morson-dashboard', import.meta.url)));
let seed = Number(process.argv[3]) || 1;
const random = n => { // mulberry32, so a seed always gives the same slides
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) % n;
};
const pick = list => list[random(list.length)];
const some = (n, make) => Array.from({ length: n }, make);

const blocks = ['div', 'ul', 'h1', 'h2'], inline = ['b', 'i', 'em', 'span', 'strong', 'u', 'font', 'sub', 'small', 'code', 'label'];
const dropped = ['script', 'style', 'svg', 'iframe', 'object', 'template', 'math', 'select', 'textarea', 'title', 'noscript'];
const attributes = ['', ' class="x"', ' onclick="alert(1)"', ' style="color:red"', ' style="position:fixed;color:blue;background:url(x)"', ' style="font-weight:700; width:9px"',
  ' style="COLOR : green"', ' style="color:expression(1)"', ' id="q" title="a&quot;b"', ' color="red" size="4"', ' data-x="1"'];
const words = ['Hi', 'A & B', '1 &lt; 2', '£5 café', '  sp ace ', '&amp;lt;b&gt;', '日本', 'x'];
const line = depth => {
  if (depth <= 0 || !random(3)) return pick(words);
  if (!random(7)) { const t = pick(dropped); return `<${t}${pick(attributes)}>${t === 'svg' ? '<circle/>' : 'evil'}</${t}>`; }
  if (!random(8)) return pick(['<br>', '<!-- c -->', '<img src=x onerror=alert(1)>']);
  const t = pick(inline);
  return `<${t}${pick(attributes)}>${line(depth - 1)}${line(depth - 1)}</${t}>`;
};
const wellFormed = () => some(1 + random(3), () => {
  if (!random(2)) return line(3);
  const t = pick(blocks);
  return `<${t}${pick(attributes)}>${t === 'ul' ? `<li${pick(attributes)}>${line(2)}</li>` : line(3)}</${t}>`;
}).join('');
const scraps = ['<', '>', '"', "'", '/', '<!--', '-->', '<script>', '</script>', '<svg>', '<math><mtext>', '<table>', '<style>', '</style>', '<img src=x onerror=alert(1)>', '<b', '<p>', '</p>',
  '<b style=color:red', '<noscript>', '</noscript>', '<title>', '<a href=javascript:1>', '&#60;', '\0', '<![CDATA[', ']]>', '<form>', '<select>', '<option>', 'text'];
const broken = () => some(2 + random(9), () => pick(scraps)).join('');

const N = 5000;
const slides = [...some(N, wellFormed), ...some(N, broken)];
const php = JSON.parse(execFileSync('php', ['-r', `class UserError extends Exception {} require $argv[1];
  echo json_encode(array_map(fn($x) => Sanitizer::html($x), json_decode(stream_get_contents(STDIN), true)), JSON_INVALID_UTF8_SUBSTITUTE);`, `${app}/app/Sanitizer.php`],
{ input: JSON.stringify(slides), maxBuffer: 1e9 }).toString());

const inBrowser = async () => {
  const { slides, php, N } = await (await fetch('/work')).json();
  const tags = new Set('b strong i em u s strike br div p span font ul ol li sub sup small h1 h2 h3 h4'.split(' '));
  const parse = html => new DOMParser().parseFromString(`<!DOCTYPE html><body>${html}`, 'text/html').body;
  const tidy = body => {
    for (const n of body.querySelectorAll('[style]')) { const css = n.style.cssText; if (css) n.setAttribute('style', css); else n.removeAttribute('style'); }
    body.normalize();
    return body.innerHTML.replace(/\s+/g, ' ').trim();
  };
  const unsafe = body => [...body.querySelectorAll('*')].some(n => !tags.has(n.localName)
    || [...n.attributes].some(a => a.name !== 'style' && !(n.localName === 'font' && ['color', 'size', 'face'].includes(a.name))));
  const different = [], dangerous = [];
  slides.forEach((slide, i) => {
    const ours = parse('');
    ours.append(cleanHtml(slide).result);
    // Parsed a second time, because that is what a screen does with the PHP's answer.
    if (unsafe(ours) || unsafe(parse(ours.innerHTML)) || unsafe(parse(php[i]))) dangerous.push(slide);
    if (i < N && tidy(ours) !== tidy(parse(php[i]))) different.push(slide);
  });
  await fetch('/result', { method: 'POST', body: JSON.stringify({ different, dangerous }) });
};

const { different, dangerous } = await ask('compare', {
  '/compare': () => ({ type: 'text/html', body: `<!DOCTYPE html><script src="/js/sanitizer.js"></script><script>(${inBrowser})()</script>` }),
  '/work': () => ({ type: 'application/json', body: JSON.stringify({ slides, php, N }) })
});
for (const s of different.slice(0, 5)) console.error('Different:', s);
for (const s of dangerous.slice(0, 5)) console.error('Unsafe:', s);
console.log(`${N - different.length} of ${N} well-formed slides match the PHP. ${dangerous.length} of ${2 * N} slides came out unsafe.`);
process.exitCode = different.length || dangerous.length ? 1 : 0;
