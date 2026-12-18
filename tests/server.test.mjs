import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

import { createStaticServer } from '../server.mjs';

async function withServer(run) {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    await run({ port, baseUrl: `http://127.0.0.1:${port}` });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function rawRequest(port, { method = 'GET', path = '/' } = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request({ host: '127.0.0.1', port, method, path }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => {
        resolve({
          body: Buffer.concat(chunks),
          headers: response.headers,
          status: response.statusCode
        });
      });
    });

    request.on('error', reject);
    request.end();
  });
}

test('serves the profile page at the root', async () => {
  await withServer(async ({ baseUrl }) => {
    const response = await fetch(`${baseUrl}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/html; charset=utf-8/);
    assert.equal(response.headers.get('cache-control'), 'no-cache');

    const html = await response.text();
    assert.match(html, /<h1 class="hero__name" id="profile-name">/);
    assert.match(html, /CryptEnv/);
    assert.match(html, /assets\/profile\.webp/);
  });
});

test('serves local styles, scripts, photos, and SVG thumbnails with correct MIME types', async () => {
  await withServer(async ({ baseUrl }) => {
    const textAssets = [
      ['/styles.css', /^text\/css; charset=utf-8/, /--accent:/],
      ['/script.js', /^text\/javascript; charset=utf-8/, /avefold-theme/],
      ['/assets/thumbnails/cryptenv.svg', /^image\/svg\+xml/, /<svg/],
      ['/assets/thumbnails/ms-ui-kit.svg', /^image\/svg\+xml/, /<svg/],
      ['/assets/thumbnails/shellreq.svg', /^image\/svg\+xml/, /<svg/]
    ];

    for (const [path, contentType, marker] of textAssets) {
      const response = await fetch(`${baseUrl}${path}`);
      assert.equal(response.status, 200, path);
      assert.match(response.headers.get('content-type'), contentType, path);
      assert.equal(response.headers.get('cache-control'), 'no-cache', path);
      assert.match(await response.text(), marker, path);
    }

    const photo = await fetch(`${baseUrl}/assets/profile.webp`);
    assert.equal(photo.status, 200);
    assert.equal(photo.headers.get('content-type'), 'image/webp');

    const bytes = Buffer.from(await photo.arrayBuffer());
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
    assert.equal(Number(photo.headers.get('content-length')), bytes.length);
  });
});

test('HEAD returns headers without a body', async () => {
  await withServer(async ({ port }) => {
    const response = await rawRequest(port, { method: 'HEAD', path: '/index.html' });
    assert.equal(response.status, 200);
    assert.match(response.headers['content-type'], /^text\/html/);
    assert.ok(Number(response.headers['content-length']) > 1000);
    assert.equal(response.body.length, 0);
  });
});

test('rejects unsupported methods with 405 and an Allow header', async () => {
  await withServer(async ({ port }) => {
    const response = await rawRequest(port, { method: 'POST', path: '/' });
    assert.equal(response.status, 405);
    assert.equal(response.headers.allow, 'GET, HEAD');
    assert.equal(response.body.toString('utf8'), 'Method Not Allowed');
  });
});

test('returns 404 for missing files', async () => {
  await withServer(async ({ baseUrl }) => {
    const missing = await fetch(`${baseUrl}/missing-page.html`);
    assert.equal(missing.status, 404);
    assert.equal(await missing.text(), 'Not Found');

    const directoryWithoutIndex = await fetch(`${baseUrl}/assets/thumbnails/`);
    assert.equal(directoryWithoutIndex.status, 404);
  });
});

test('blocks encoded traversal attempts and malformed paths', async () => {
  await withServer(async ({ port }) => {
    const attempts = [
      '/%2e%2e%2fpackage.json',
      '/assets/..%2f..%2fpackage.json',
      '/..%2f..%2fpackage.json',
      '/%E0%A4%A'
    ];

    for (const path of attempts) {
      const response = await rawRequest(port, { path });
      assert.equal(response.status, 403, path);
      assert.equal(response.body.toString('utf8'), 'Forbidden', path);
    }
  });
});
