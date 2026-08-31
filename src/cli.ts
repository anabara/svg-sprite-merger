#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';
import { buildSprite, collectIcons, formatIndex } from './svg.ts';

const HELP = `Usage: sprite <icons-dir> [options]

Merge SVG files into a symbol sprite and print an index.

Options:
  --out <file>       output sprite path (default: sprite.svg)
  --prefix <text>    prefix every symbol id
  --quiet            write the file without printing the index
  --help, -h         show this help
  --version          print the version
`;

export function run(argv: string[]): number {
  try {
    const parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: 'string', default: 'sprite.svg' },
        prefix: { type: 'string', default: '' },
        quiet: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        version: { type: 'boolean', default: false },
      },
    });

    if (parsed.values.help) {
      console.log(HELP.trimEnd());
      return 0;
    }

    if (parsed.values.version) {
      console.log('0.1.0');
      return 0;
    }

    const inputDir = parsed.positionals[0];
    if (inputDir === undefined) {
      console.error('missing icons directory');
      console.error(HELP.trimEnd());
      return 2;
    }

    try {
      const icons = collectIcons(inputDir);
      if (icons.length === 0) {
        console.error(`no SVG files found in ${inputDir}`);
        return 1;
      }

      const outPath = path.resolve(parsed.values.out ?? 'sprite.svg');
      const prefix = parsed.values.prefix ?? '';
      writeFileSync(outPath, buildSprite(icons, { prefix }), 'utf8');

      if (!parsed.values.quiet) {
        console.log(`wrote ${icons.length} symbols to ${outPath}`);
        console.log(formatIndex(icons));
      }
      return 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(message);
      return 1;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return 2;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2));
}
