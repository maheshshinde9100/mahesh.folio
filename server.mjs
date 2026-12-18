import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4173;
const HOST = process.env.HOST || '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8'
};

function resolveRequestPath(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(urlPath);
  } catch {
    return null;
  }

  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const resolved = path.resolve(ROOT, relative);

  if (resolved !== ROOT && !resolved.startsWith(`${ROOT}${path.sep}`)) {
    return null;
  }

  return resolved;
}

export function createStaticServer() {
  return createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Method Not Allowed');
      return;
    }

    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    let filePath = resolveRequestPath(url.pathname);

    if (!filePath) {
      response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Forbidden');
      return;
    }

    try {
      let fileStat = await stat(filePath);

      if (fileStat.isDirectory()) {
        filePath = path.join(filePath, 'index.html');
        fileStat = await stat(filePath);
      }

      if (!fileStat.isFile()) {
        throw new Error('Not a file');
      }

      const extension = path.extname(filePath).toLowerCase();
      const headers = {
        'Content-Type': MIME_TYPES[extension] ?? 'application/octet-stream',
        'Content-Length': fileStat.size,
        'Cache-Control': 'no-cache'
      };

      if (request.method === 'HEAD') {
        response.writeHead(200, headers);
        response.end();
        return;
      }

      const body = await readFile(filePath);
      response.writeHead(200, headers);
      response.end(body);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Not Found');
    }
  });
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const server = createStaticServer();

  server.on('error', (error) => {
    const portHint = process.platform === 'win32'
      ? `$env:PORT='8080'; npm start`
      : 'PORT=8080 npm start';

    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use on ${HOST}. Stop the other server or use another port: ${portHint}`);
    } else {
      console.error(`Could not start the server: ${error.message}`);
    }

    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    console.log(`Profile card running at http://${HOST}:${PORT}`);
  });
}
