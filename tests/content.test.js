'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (relativePath) => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
const html = read('index.html');
const css = read('styles.css');
const script = read('script.js');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function captureAll(pattern, text) {
  return [...text.matchAll(pattern)].map((match) => match[1]);
}

function captureMatches(pattern, text) {
  return [...text.matchAll(pattern)].map((match) => match[0]);
}

test('page metadata and primary identity are personalized', () => {
  assert.match(html, /<html lang="en" data-theme="light">/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1\.0">/);
  assert.match(html, /<title>Mahesh Shinde — Software Engineer<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]*Java and Spring Boot[^"]*React[^"]*">/);

  assert.equal(captureAll(/<h1\b/g, html).length, 1);
  const heading = html.match(/<h1 class="hero__name" id="profile-name">([\s\S]*?)<\/h1>/);
  assert.ok(heading, 'profile heading is present');
  assert.match(heading[1], /class="hero__name-first">Mahesh</);
  assert.match(heading[1], /class="hero__name-last">Shinde</);
  assert.match(html, /class="hero__role-badge">Software Engineer</);

  assert.match(html, /class="avatar__photo" src="assets\/profile\.webp"/);
  assert.doesNotMatch(html, /avatar__letter|avatar__spark/);
});

test('profile photo is a real local WebP asset', () => {
  const photoPath = path.join(ROOT, 'assets', 'profile.webp');
  assert.equal(fs.existsSync(photoPath), true);

  const bytes = fs.readFileSync(photoPath);
  assert.ok(bytes.length > 10_000, 'photo should be a full-size asset');
  assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WEBP');
});

test('exactly three technical skills reflect the Java, JavaScript, and React stack', () => {
  const skillItems = captureAll(/<li class="skill" data-skill[\s\S]*?<\/li>/g, html);
  assert.equal(skillItems.length, 3);

  const skillNames = captureAll(/class="skill__name">([^<]+)</g, html);
  assert.deepEqual(skillNames, ['Java &amp; Spring Boot', 'JavaScript', 'React.js']);

  const skillMeta = captureAll(/class="skill__meta">([^<]+)</g, html);
  assert.deepEqual(skillMeta, ['Backend · APIs', 'Web · Tooling', 'Interfaces · Systems']);

  assert.equal(captureAll(/class="skill__icon"/g, html).length, 3);
  assert.doesNotMatch(html, /C# &amp; \.NET|UI Engineering/);
});

test('project spotlight presents CryptEnv, MS-UI-KIT, and ShellReq API Client', () => {
  const slides = captureMatches(/<article class="project" data-slide[\s\S]*?<\/article>/g, html);
  assert.equal(slides.length, 3);

  const titles = captureAll(/class="project__title">([^<]+)</g, html);
  assert.deepEqual(titles, ['CryptEnv', 'MS-UI-KIT', 'ShellReq API Client']);

  const slideLabels = captureAll(/aria-label="(\d of 3: [^"]+)"/g, html);
  assert.deepEqual(slideLabels, [
    '1 of 3: CryptEnv',
    '2 of 3: MS-UI-KIT',
    '3 of 3: ShellReq API Client'
  ]);

  assert.doesNotMatch(slides[0], /\sinert[\s>]/);
  assert.match(slides[1], /\sinert[\s>]/);
  assert.match(slides[2], /\sinert[\s>]/);
  assert.match(slides[1], /aria-hidden="true"/);
  assert.match(slides[2], /aria-hidden="true"/);

  const projectTypes = captureAll(/class="project__type">([^<]+)</g, html);
  assert.deepEqual(projectTypes, ['Security platform', 'React library', 'Developer tool']);

  for (const tag of [
    'Java',
    'Spring Boot',
    'React',
    'Tailwind CSS',
    'Framer Motion',
    'JavaScript',
    'Node.js',
    'VS Code API'
  ]) {
    assert.match(html, new RegExp(`<li>${escapeRegExp(tag)}</li>`));
  }

  assert.match(html, /data-spotlight-dot="0" aria-label="Show project 1: CryptEnv" aria-current="true"/);
  assert.match(html, /data-spotlight-dot="1" aria-label="Show project 2: MS-UI-KIT"/);
  assert.match(html, /data-spotlight-dot="2" aria-label="Show project 3: ShellReq API Client"/);
  assert.match(html, /data-spotlight-status>Project 1 of 3: CryptEnv</);
  assert.equal(captureAll(/class="spotlight__dot\b/g, html).length, 3);
});

test('each featured project uses a custom local SVG icon thumbnail', () => {
  const thumbnails = captureAll(/class="project__thumb" src="([^"]+)"/g, html);
  assert.deepEqual(thumbnails, [
    'assets/thumbnails/cryptenv.svg',
    'assets/thumbnails/ms-ui-kit.svg',
    'assets/thumbnails/shellreq.svg'
  ]);

  for (const relativePath of thumbnails) {
    const absolutePath = path.join(ROOT, relativePath);
    assert.equal(fs.existsSync(absolutePath), true, `${relativePath} exists`);

    const svg = fs.readFileSync(absolutePath, 'utf8');
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 128 128">/);
    assert.match(svg, /<linearGradient id="bg"/);
    assert.match(svg, /<\/svg>\s*$/);
  }
});

test('contact and social destinations come from the resume', () => {
  const email = 'maheshshinde9100@gmail.com';
  assert.match(html, new RegExp(`href="mailto:${escapeRegExp(email)}\\?subject=`));
  assert.match(html, new RegExp(`data-copy-email data-email="${escapeRegExp(email)}"`));

  const footer = html.match(/<nav class="site-footer__links"[\s\S]*?<\/nav>/);
  assert.ok(footer, 'footer social nav is present');

  const links = [...footer[0].matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(links, [
    'https://github.com/maheshshinde9100',
    'https://www.linkedin.com/in/maheshshinde9100',
    'https://shindemahesh.vercel.app'
  ]);
  assert.equal(captureAll(/target="_blank"/g, footer[0]).length, 3);
  assert.equal(captureAll(/rel="noopener noreferrer"/g, footer[0]).length, 3);
});

test('every local asset referenced by the page exists on disk', () => {
  const references = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((value) => !/^(?:https?:|mailto:|tel:|#|data:)/.test(value));

  assert.ok(references.includes('styles.css'));
  assert.ok(references.includes('script.js'));
  assert.ok(references.includes('assets/profile.webp'));

  for (const reference of references) {
    const absolutePath = path.join(ROOT, reference.split(/[?#]/)[0]);
    assert.equal(fs.existsSync(absolutePath), true, `${reference} exists`);
  }
});

test('document ids are unique and accessibility hooks are wired', () => {
  const ids = captureAll(/\sid="([^"]+)"/g, html);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('main-content'));
  assert.ok(ids.includes('profile-name'));
  assert.ok(ids.includes('theme-toggle'));
  assert.ok(ids.includes('spotlight-track'));

  assert.match(html, /class="skip-link" href="#main-content"/);
  assert.equal(captureMatches(/<main\b/g, html).length, 1);
  assert.equal(captureMatches(/<header class="topbar">/g, html).length, 1);
  assert.equal(captureMatches(/<footer\b/g, html).length, 1);

  assert.match(html, /id="theme-toggle" data-theme-toggle aria-label="Switch to dark theme" aria-pressed="false"/);
  assert.match(html, /role="group" aria-roledescription="carousel"/);
  assert.match(html, /aria-roledescription="slide"/);
  assert.match(html, /data-spotlight-prev aria-label="Previous project" aria-controls="spotlight-track"/);
  assert.match(html, /data-spotlight-next aria-label="Next project" aria-controls="spotlight-track"/);
  assert.match(html, /data-spotlight-status>/);
  assert.match(html, /data-spotlight-status[^>]*aria-live="polite"|aria-live="polite"[^>]*data-spotlight-status/);
  assert.match(html, /data-toast role="status" aria-live="polite" aria-atomic="true"/);
});

test('theme bootstrap prevents a flash before first paint', () => {
  assert.match(html, /const storageKey = 'avefold-theme';/);
  assert.match(html, /localStorage\.getItem\(storageKey\)/);
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(html, /root\.dataset\.theme = theme;/);
  assert.match(html, /theme === 'dark' \? '#090a0f' : '#f2eee4'/);

  const bootstrapIndex = html.indexOf('root.dataset.theme = theme;');
  const bodyIndex = html.indexOf('<body>');
  const externalScriptIndex = html.indexOf('<script src="script.js" defer>');
  assert.ok(bootstrapIndex > -1, 'inline theme bootstrap is present');
  assert.ok(bootstrapIndex < bodyIndex, 'theme is applied before the body renders');
  assert.ok(bootstrapIndex < externalScriptIndex, 'theme runs before deferred app code');
});

test('styles provide both themes, thumbnail art, and motion safeguards', () => {
  assert.match(css, /html\[data-theme="dark"\]\s*\{/);
  assert.match(css, /\.avatar__photo\s*\{/);
  assert.match(css, /\.project__art--cryptenv\s*\{/);
  assert.match(css, /\.project__art--ms-ui-kit\s*\{/);
  assert.match(css, /\.project__art--shellreq\s*\{/);
  assert.match(css, /\.project__thumb\s*\{/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /::view-transition-new\(root\)/);
  assert.match(css, /@media \(max-width: 1060px\)/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.match(css, /@media \(max-width: 360px\)/);

  assert.ok(
    captureAll(/html\[data-theme="light"\]|html\[data-theme="dark"\]/g, css).length >= 2
  );
  assert.doesNotMatch(css, /\.mock\b|mock--|avatar__letter|avatar__spark|sparkle/);
  assert.doesNotMatch(css, /ledgerly|pulseboard|paperplane/i);
});

test('no placeholder identity or sample project content remains', () => {
  const source = `${html}\n${css}\n${script}`;
  assert.doesNotMatch(
    source,
    /Ledgerly|Pulseboard|Paperplane|hello@mahesh\.dev|WinForms|SQLite|C# &amp; \.NET|\.NET backends/i
  );
});
