import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { buildSprite, collectIcons, extractSvg, formatIndex } from '../src/svg.ts';

const SAMPLE = '<svg viewBox="0 0 16 16" fill="none"><path d="M0 0h16v16H0z"/></svg>';

test('extractSvg reads viewBox and root attributes', () => {
  const icon = extractSvg(SAMPLE, '/tmp/arrow.svg');
  assert.equal(icon.id, 'arrow');
  assert.equal(icon.viewBox, '0 0 16 16');
  assert.equal(icon.attrs.fill, 'none');
  assert.match(icon.inner, /<path/);
});

test('extractSvg falls back to a 24 unit viewBox', () => {
  const icon = extractSvg('<svg><circle cx="12" cy="12" r="10"/></svg>', 'dot.svg');
  assert.equal(icon.viewBox, '0 0 24 24');
});

test('buildSprite emits symbols and applies a prefix', () => {
  const icons = [
    extractSvg(SAMPLE, '/tmp/arrow-left.svg'),
    extractSvg('<svg viewBox="0 0 24 24"><path d="M4 4h16"/></svg>', '/tmp/close.svg'),
  ];
  const sprite = buildSprite(icons, { prefix: 'ui-' });
  assert.match(sprite, /<symbol id="ui-arrow-left"/);
  assert.match(sprite, /viewBox="0 0 16 16"/);
  assert.match(sprite, /display:none/);
});

test('collectIcons walks nested directories and sorts paths', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'sprite-'));
  try {
    writeFileSync(path.join(dir, 'a.svg'), SAMPLE, 'utf8');
    mkdirSync(path.join(dir, 'nested'));
    writeFileSync(path.join(dir, 'nested', 'b.svg'), SAMPLE, 'utf8');
    const icons = collectIcons(dir);
    assert.deepEqual(icons.map((icon) => icon.id), ['a', 'b']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('formatIndex prints a stable numbered index', () => {
  const line = formatIndex([extractSvg(SAMPLE, '/tmp/icon.svg')]);
  assert.match(line, /1\. icon  0 0 16 16/);
});
