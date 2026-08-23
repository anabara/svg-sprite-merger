import { readdirSync, readFileSync } from 'node:fs';
import * as path from 'node:path';

export type IconSource = {
  filePath: string;
  id: string;
  viewBox: string;
  attrs: Record<string, string>;
  inner: string;
};

export type SpriteOptions = {
  prefix?: string;
};

const DEFAULT_VIEW_BOX = '0 0 24 24';

function parseAttributes(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[3] ?? match[4] ?? '';
    attrs[name] = value;
  }
  return attrs;
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function indent(text: string, spaces: number): string {
  const pad = ' '.repeat(spaces);
  return text
    .split('\n')
    .map((line) => (line.length > 0 ? pad + line : line))
    .join('\n');
}

export function slugify(value: string): string {
  const cleaned = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.length > 0 ? cleaned : 'icon';
}

export function extractSvg(content: string, filePath: string): IconSource {
  const root = /<svg\b([^>]*)>([\s\S]*?)<\/svg>/i.exec(content);
  if (root === null) {
    throw new Error(`missing <svg> root in ${filePath}`);
  }

  const attrs = parseAttributes(root[1]);
  const inherited: Record<string, string> = {};
  for (const [name, value] of Object.entries(attrs)) {
    if (name === 'viewbox' || name === 'width' || name === 'height') continue;
    if (name === 'xmlns' || name.startsWith('xmlns:')) continue;
    if (name === 'version' || name === 'id') continue;
    inherited[name] = value;
  }

  const baseName = path.basename(filePath, path.extname(filePath));
  return {
    filePath,
    id: slugify(baseName),
    viewBox: attrs.viewbox ?? DEFAULT_VIEW_BOX,
    attrs: inherited,
    inner: root[2].trim(),
  };
}

export function collectIcons(inputDir: string): IconSource[] {
  const root = path.resolve(inputDir);
  const files: string[] = [];

  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.svg')) {
        files.push(fullPath);
      }
    }
  };

  walk(root);
  files.sort((left, right) => left.localeCompare(right));
  return files.map((filePath) => extractSvg(readFileSync(filePath, 'utf8'), filePath));
}

function makeSymbolId(prefix: string, id: string): string {
  return slugify(`${prefix}${id}`);
}

export function buildSprite(icons: IconSource[], options: SpriteOptions = {}): string {
  const prefix = options.prefix ?? '';
  const used = new Set<string>();
  const symbols = icons.map((icon) => {
    const baseId = makeSymbolId(prefix, icon.id);
    let symbolId = baseId;
    let suffix = 2;
    while (used.has(symbolId)) {
      symbolId = `${baseId}-${suffix}`;
      suffix += 1;
    }
    used.add(symbolId);
    const inherited = Object.entries(icon.attrs)
      .map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`)
      .join('');
    return [
      `  <symbol id="${escapeAttribute(symbolId)}" viewBox="${escapeAttribute(icon.viewBox)}"${inherited}>`,
      indent(icon.inner, 4),
      '  </symbol>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">',
    symbols.join('\n'),
    '</svg>',
    '',
  ].join('\n');
}

export function formatIndex(icons: IconSource[]): string {
  return icons
    .map((icon, index) => {
      const relative = path.relative(process.cwd(), icon.filePath);
      return `${String(index + 1).padStart(2, ' ')}. ${icon.id}  ${icon.viewBox}  ${relative}`;
    })
    .join('\n');
}
