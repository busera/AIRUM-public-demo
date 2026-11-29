import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const digest = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');
const folder = 'previews/explore-refresh/';
const page = read(`${folder}index.html`);
const original = read('docs/evidence/explore-refresh-2026-11-29/source-explorer.html');
const before = JSON.parse(read('docs/evidence/explore-refresh-2026-11-29/before.json'));

function relocate(text) {
  for (const [from, to] of [
    ['href="css/', 'href="../../explore/css/'], ['src="js/', 'src="../../explore/js/'],
    ['href="../assets/', 'href="../../assets/'], ['href="../examples/', 'href="../../examples/'],
    ['href="../"', 'href="../../"'], ['href="assets/', 'href="../../explore/assets/'],
    ['src="assets/', 'src="../../explore/assets/'],
  ]) text = text.replaceAll(from, to);
  return text;
}

test('The preview retains every application hook, input option, module and original deep-link ID', () => {
  const ids = text => [...text.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const actual = ids(page);
  assert.equal(actual.length, new Set(actual).size);
  for (const id of ids(original)) assert.ok(actual.includes(id), id);
  const forms = text => text.match(/<form\b[\s\S]*?<\/form>/g);
  assert.deepEqual(forms(page), forms(relocate(original)));
  const inputs = text => text.match(/<(?:input|select)\b[^>]*>/g);
  assert.deepEqual(inputs(page), inputs(original));
  const scripts = text => text.match(/<script\b[^>]*>[\s\S]*?<\/script>/g);
  assert.deepEqual(scripts(page), scripts(relocate(original)));
  assert.equal(digest(`${folder}data/demo-risk-universe.json`), before.tracked_sha256['explore/data/demo-risk-universe.json']);
  assert.equal(read(`${folder}control-info.html`), relocate(read('explore/control-info.html')));
});

test('Every original main paragraph and boundary list item remains, with only the declared section label changed', () => {
  const main = original.split('<main>')[1].split('</main>')[0];
  const blocks = [...main.matchAll(/<(p|li)\b[^>]*>[\s\S]*?<\/\1>/g)].map(m => m[0]);
  assert.ok(blocks.length > 20);
  for (const block of blocks) assert.ok(page.includes(relocate(block).replace('Part 2 - Risk Scoping', '03 / Frame')), block);
  assert.match(page, /class="panel public-boundary-panel assurance-boundary"/);
  assert.ok(page.indexOf('Selected risks and representative controls.') < page.indexOf('class="planning-path"'));
  assert.match(page, /<summary id="assurance-boundary-title">Assurance Boundary<\/summary>/);
  assert.match(page, /<noscript>[\s\S]*?interactive map and selectors need JavaScript[\s\S]*?static example pack/);
});

test('Four linked planning entries and every local resource resolve without a new runtime', () => {
  const path = page.match(/<nav class="planning-path"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...path.matchAll(/href="#([^"]+)"/g)].map(m => m[1]), ['honeycomb-title', 'explorer-title', 'context-title', 'results-title']);
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  for (const [, ref] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https?:/.test(ref)) continue;
    const [path, fragment] = ref.split('#');
    const target = new URL(path || 'index.html', new URL(`${folder}index.html`, root));
    target.search = '';
    assert.ok(existsSync(target), ref);
    if (fragment) assert.ok(readFileSync(target, 'utf8').includes(`id="${fragment}"`), ref);
  }
  const css = read(`${folder}explorer.css`);
  assert.doesNotMatch(css, /@import|url\(|--[a-z-]+\s*:|position:\s*fixed/);
  assert.match(css, /body\.explore-page/);
  assert.match(css, /\.hex-label\s*\{[^}]*font-size:\s*11px/);
  assert.match(css, /@media print/);
});

test('Application, shared theme, data and hosting remain untouched outside the declared explorer/docs contracts', () => {
  assert.equal(digest('docs/evidence/explore-refresh-2026-11-29/source-explorer.html'), before.tracked_sha256['explore/index.html']);
  for (const [path, expected] of Object.entries(before.tracked_sha256)) {
    if (['README.md', 'explore/index.html', 'tests/demo-design-check.mjs', 'tests/demo-overview.test.mjs', 'tests/public-demo-boundary-check.mjs'].includes(path)) continue;
    assert.equal(digest(path), expected, path);
  }
});

test('The canonical explorer exactly promotes the reviewed preview, with identical CSS and preserved prior HTML', () => {
  let expected = page;
  for (const [from, to] of [
    ['href="../../explore/css/', 'href="css/'], ['src="../../explore/js/', 'src="js/'],
    ['href="../../assets/', 'href="../assets/'], ['href="../../examples/', 'href="../examples/'],
    ['href="../../explore/assets/', 'href="assets/'], ['src="../../explore/assets/', 'src="assets/'],
    ['href="../../"', 'href="../"'], ['href="explorer.css"', 'href="../assets/explorer.css"'],
  ]) expected = expected.replaceAll(from, to);
  assert.equal(read('explore/index.html'), expected);
  assert.equal(read('assets/explorer.css'), read(`${folder}explorer.css`));
  assert.equal(digest('_backups/explore-before-refresh-2026-11-29/index.html'), before.tracked_sha256['explore/index.html']);
});
