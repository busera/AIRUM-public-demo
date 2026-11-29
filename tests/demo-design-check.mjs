import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const backup = '_backups/demo-design-2026-11-29/';
const manifest = JSON.parse(read(`${backup}manifest.json`));
const pages = ['index.html', 'explore/index.html', 'explore/control-info.html', 'examples/reduced-discovery-working-paper.html'];
const stylesheet = read('assets/demo-theme.css');
const digest = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');

// Source-preservation contracts, not browser-rendering or accessibility qualification.
test('Retained app pages and frozen prior overview/explorer preserve the original design-adapter delta', () => {
  const frozen = {
    'index.html': 'docs/evidence/demo-overview-2026-11-29/source-overview.html',
    'explore/index.html': 'docs/evidence/explore-refresh-2026-11-29/source-explorer.html',
  };
  for (const path of pages) {
    const text = read(frozen[path] || path);
    assert.equal((text.match(/class="demo-masthead"/g) || []).length, 1, path);
    const original = text
      .replace(/  <link rel="stylesheet" href="(?:\.\.\/)?assets\/demo-theme\.css">\n/, '')
      .replace('<body class="airum-demo">', '<body>')
      .replace(/  <div class="demo-masthead">\n    <a class="demo-brand"[^\n]+\n    (<button[^\n]+)\n  <\/div>/, '  $1');
    assert.equal(original, read(`${backup}${path}`), path);
    assert.equal(digest(`${backup}${path}`), manifest.sha256[path], `${path} before-image`);
    const href = text.match(/<link rel="stylesheet" href="([^"]*assets\/demo-theme\.css)">/)[1];
    assert.ok(existsSync(new URL(href, new URL(path, root))), path);
  }
});

test('Risk data, application/theme code, legacy CSS, images and publication settings retain baseline bytes', () => {
  for (const [path, expected] of Object.entries(manifest.sha256)) {
    if (pages.includes(path) || ['README.md', 'DESIGN.md', 'tests/public-demo-boundary-check.mjs'].includes(path)) continue;
    assert.equal(digest(path), expected, path);
  }
});

test('The local presentation layer uses AIRUM tokens, responsive geometry and no external asset or script dependency', () => {
  for (const token of ['--canvas: #ffffff', '--ink: #202a32', '--body: #42515e', '--blue: #21658c', '--line: #d3dce3', "--sans: 'Avenir Next', Avenir, 'Segoe UI', sans-serif", '--canvas: #111a23', '--blue: #87c8ed']) assert.ok(stylesheet.includes(token), token);
  assert.match(stylesheet, /:root\[data-theme='dark'\]/);
  assert.match(stylesheet, /prefers-reduced-motion/);
  assert.match(stylesheet, /@media print/);
  assert.match(stylesheet, /\.theme-toggle\s*\{[^}]*position: static[^}]*width: 44px[^}]*height: 44px/s);
  assert.match(stylesheet, /max-width: 600px/);
  assert.doesNotMatch(stylesheet, /@import|url\(|!important[^;]*http/i);
});
