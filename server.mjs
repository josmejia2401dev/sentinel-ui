import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT || 4200);
const BASE_PATH = '/sentinel';
const ROOT_DIR = path.resolve('./browser');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.map': 'application/json; charset=utf-8',
};

function sendFile(req, res, filePath, isIndex = false) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = isIndex
    ? 'no-store, no-cache, must-revalidate'
    : 'public, max-age=31536000, immutable';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === BASE_PATH) {
    res.writeHead(301, { Location: `${BASE_PATH}/` });
    res.end();
    return;
  }

  // Nada expuesto en "/" ni en otras rutas fuera de /sentinel/
  if (!urlPath.startsWith(`${BASE_PATH}/`)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  let relativePath;
  try {
    relativePath = decodeURIComponent(urlPath.slice(BASE_PATH.length + 1));
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const candidate = path.resolve(ROOT_DIR, relativePath);
  if (candidate !== ROOT_DIR && !candidate.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  if (relativePath && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    sendFile(req, res, candidate, relativePath === 'index.html');
    return;
  }

  if (path.extname(relativePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  // Fallback SPA de Angular para rutas internas (/sentinel/events, /sentinel/profiles, etc.)
  sendFile(req, res, path.join(ROOT_DIR, 'index.html'), true);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Sentinel UI escuchando en http://0.0.0.0:${PORT}${BASE_PATH}/`);
});