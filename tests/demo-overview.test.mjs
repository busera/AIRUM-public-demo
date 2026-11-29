import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const digest = path => createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex');
const folder = 'previews/demo-overview/';
const page = read(`${folder}index.html`);
const baseline = JSON.parse(read('docs/evidence/demo-overview-2026-11-29/before.json'));
const sources = JSON.parse(read('docs/evidence/demo-overview-2026-11-29/sources.json'));
const original = read('docs/evidence/demo-overview-2026-11-29/source-overview.html');

// Source contracts; browser records separately establish layout and real journeys.
test('The new overview preserves the full detailed narrative and assurance boundary', () => {
  assert.equal(digest('docs/evidence/demo-overview-2026-11-29/source-overview.html'), baseline.tracked_sha256['index.html']);
  const sections = original.match(/<section\b[^>]*>[\s\S]*?<\/section>/g);
  const retained = [...page.matchAll(/<details data-original-section="(\d+)"><summary>[^<]+<\/summary><div>([\s\S]*?)<\/div><\/details>/g)];
  assert.equal(retained.length, sections.length - 1);
  for (const [i, match] of retained.entries()) {
    const expected = sections[i + 1].replace(/^<section[^>]*>|<\/section>$/g, '').trim();
    const actual = match[2].replace(/(href|src)="\.\.\/\.\.\//g, '$1="');
    assert.equal(actual, expected, `original section ${i + 1}`);
  }
  const boundary = sections[0].match(/<p>[\s\S]*?<\/p>/)[0];
  assert.ok(page.includes(boundary));
  assert.ok(page.indexOf(boundary) < page.indexOf('id="principles"'));
  assert.match(page, /Reduced AIRUM Public Demo: v3\.2\.1/);
});

test('Three accepted native figures, an outside auditor gate and the existing four-stage method remain explicit', () => {
  assert.deepEqual([...page.matchAll(/data-airum-visual="([^"]+)"/g)].map(m => m[1]), ['method', 'audit-use', 'review']);
  assert.equal((page.match(/data-visual-node=/g) || []).length, 13);
  assert.equal(digest(`${folder}visuals.css`), sources.source_hashes['visuals.css']);
  assert.match(page, /class="review-loop"[\s\S]*?class="feedback-return"[\s\S]*?<\/div>\s*<div class="auditor-gate"/);
  assert.match(page, /Retain<\/li><li>Amend<\/li><li>Escalate<\/li><li>Defer<\/li><li>Remove/);
  assert.equal((page.match(/class="overview-steps"/g) || []).length, 1);
  for (const step of ['Start with context', 'Map likely risks', 'Group by audit use', 'Challenge the output']) assert.ok(page.includes(step), step);
});

test('The overview adds no runtime, remote styling, private mechanism or broken local reference', () => {
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  const ids = [...page.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  assert.deepEqual([...page.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m => m[1]), ['../../explore/js/theme.js?v=20260527-svg-theme-toggle']);
  assert.doesNotMatch(read(`${folder}overview.css`), /@import|url\(/);
  for (const [, ref] of page.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^https?:/.test(ref)) continue;
    const [path, fragment] = ref.split('#');
    const target = new URL(path || 'index.html', new URL(`${folder}index.html`, root));
    target.search = '';
    assert.ok(existsSync(target), ref);
    if (fragment) assert.ok(readFileSync(target, 'utf8').includes(`id="${fragment}"`), ref);
  }
  assert.doesNotMatch(page, /<iframe|<canvas|<form|<input|RiskSelectionEngine|StableRiskId|production.ready|generally available|validated release/i);
  assert.match(page, /controlId=ctl-ai-strategy-feasibility-readiness-review&amp;riskId=demo-risk-01/);
});

test('App/theme scripts, data, images and hosting stay byte-identical outside the declared overview/explorer/docs contract', () => {
  for (const [path, sha] of Object.entries(baseline.tracked_sha256)) {
    if (['README.md', 'index.html', 'explore/index.html', 'tests/demo-design-check.mjs', 'tests/public-demo-boundary-check.mjs'].includes(path)) continue;
    assert.equal(digest(path), sha, path);
  }
});

test('The canonical overview is the exact reviewed preview with resource relocation and identical local CSS', () => {
  const expected = page.replaceAll('../../', '').replace('href="visuals.css"', 'href="assets/overview-visuals.css"').replace('href="overview.css"', 'href="assets/overview.css"');
  assert.equal(read('index.html'), expected);
  assert.equal(read('assets/overview.css'), read(`${folder}overview.css`));
  assert.equal(read('assets/overview-visuals.css'), read(`${folder}visuals.css`));
  assert.equal(digest('_backups/demo-before-overview-2026-11-29/index.html'), baseline.tracked_sha256['index.html']);
});
