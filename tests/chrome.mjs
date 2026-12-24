// Serves this folder and runs the installed Chrome against it, headless and with a throwaway profile. No dependencies.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const binary = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && existsSync(p));

/** Opens `path` in Chrome and returns what the page posts to /result. */
export const ask = (path, routes, args = []) => {
  let finished;
  const result = new Promise(done => { finished = done; });
  return withChrome(({ chrome, url }) => chrome([...args, url + path], result), {
    ...routes,
    '/result': async req => { let body = ''; for await (const part of req) body += part; finished(JSON.parse(body)); return { type: 'text/plain', body: 'ok' }; }
  });
};

/** `extra` answers requests before the folder does: { '/path': (request) => ({ type, body }) } */
export async function withChrome(job, extra = {}) {
  if (!binary) throw new Error('Chrome was not found. Set CHROME to its path.');
  const temp = mkdtempSync(join(tmpdir(), 'portfolio-'));
  const server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    try {
      const made = await extra[path]?.(req);
      const body = made ? made.body : await readFile(join(root, path));
      res.writeHead(200, { 'content-type': `${made?.type || types[extname(path)] || 'application/octet-stream'}; charset=utf-8` }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const running = new Set();
  // Resolves when `until` does, or without one, when Chrome exits.
  const chrome = (args, until) => new Promise((done, fail) => {
    const child = spawn(binary, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${temp}/profile`, ...args], { stdio: 'ignore' });
    running.add(child);
    const late = setTimeout(() => fail(new Error('Chrome took longer than 25 seconds')), 25000);
    const finish = value => { clearTimeout(late); done(value); };
    child.on('error', fail);
    child.on('exit', () => { running.delete(child); if (!until) finish(); });
    until?.then(finish, fail);
  });
  try {
    return await job({ chrome, url: `http://127.0.0.1:${server.address().port}/`, temp });
  } finally {
    await Promise.all([...running].map(c => new Promise(gone => { c.on('exit', gone); c.kill(); })));
    server.closeAllConnections();
    server.close();
    rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
