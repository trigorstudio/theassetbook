/* Minimal static server for ASSET BOOK. No dependencies.
   Usage: node tools/serve.mjs [port] */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

const PROJECT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '..');
const ROOT = process.argv[3] ? path.resolve(PROJECT, process.argv[3]) : PROJECT;
const PORT = Number(process.argv[2] || process.env.PORT || 5173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4'
};

const server = http.createServer((req, res) => {
  try {
    const parsed = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(parsed.pathname);
    if (pathname === '/web') {
      res.writeHead(302, { location: '/web/' });
      res.end();
      return;
    }
    if (pathname === '/' && fs.existsSync(path.join(ROOT, 'web', 'index.html'))) {
      res.writeHead(302, { location: '/web/' });
      res.end();
      return;
    }
    if (pathname.endsWith('/')) pathname += 'index.html';
    const filePath = path.join(ROOT, pathname);
    if (!filePath.startsWith(ROOT)) { res.writeHead(403); res.end('Forbidden'); return; }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('404 — introuvable : ' + pathname);
      return;
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    const size = fs.statSync(filePath).size;
    const range = req.headers.range;
    const rangeMatch = range && /^bytes=(\d+)-(\d*)$/.exec(range);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = rangeMatch[2] ? Math.min(Number(rangeMatch[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        res.writeHead(416, { 'content-range': `bytes */${size}` });
        res.end();
        return;
      }
      res.writeHead(206, {
        'content-type': type,
        'cache-control': 'no-cache',
        'access-control-allow-origin': '*',
        'accept-ranges': 'bytes',
        'content-range': `bytes ${start}-${end}/${size}`,
        'content-length': end - start + 1
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, {
      'content-type': type,
      'cache-control': 'no-cache',
      'access-control-allow-origin': '*',
      'accept-ranges': 'bytes',
      'content-length': size
    });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500);
    res.end('500');
  }
});

server.listen(PORT, () => {
  console.log(`ASSET BOOK → http://localhost:${PORT}`);
  console.log(`racine    → ${ROOT}`);
});
