# svg-sprite-merger

Merge a folder of SVG icon files into one symbol sprite and print a stable index of the symbols that were written.

## Quick start

```sh
git clone https://github.com/anabara/svg-sprite-merger
cd svg-sprite-merger
node --experimental-strip-types src/cli.ts icons --out public/sprite.svg
```

Given `icons/arrow-left.svg`, `icons/close.svg`, and `icons/search.svg`:

```text
wrote 3 symbols to /work/public/sprite.svg
 1. arrow-left  0 0 24 24  icons/arrow-left.svg
 2. close       0 0 24 24  icons/close.svg
 3. search      0 0 24 24  icons/search.svg
```

## How it works

The CLI walks the input directory, including nested folders, and sorts SVG paths before parsing. Each file must contain one `<svg>` root. The `viewBox` is copied to the generated `<symbol>`; if it is missing, `0 0 24 24` is used. Root attributes such as `fill` and `stroke` are preserved, while `width`, `height`, and `xmlns` are dropped.

- Symbol ids come from file names, lowercased and slugged.
- A `--prefix` value is prepended before the id is slugged.
- Duplicate ids get `-2`, `-3`, and so on.
- The output is deterministic for the same file set.

## Options

| Flag | Default | Description |
| --- | --- | --- |
| `--out` | `sprite.svg` | Output sprite path. |
| `--prefix` | empty | Prefix for every symbol id. |
| `--quiet` | off | Write the file without printing the index. |
| `--help` | | Print usage. |
| `--version` | | Print the version. |

The only positional argument is the input directory.

## Output format

The sprite is a hidden SVG containing one `<symbol>` per icon:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" style="display:none">
  <symbol id="arrow-left" viewBox="0 0 24 24">
    <path d="M19 12H5"/>
  </symbol>
</svg>
```

Use the symbols with `<use href="sprite.svg#arrow-left" />`.

## Project layout

```text
src/cli.ts          argument parsing and file output
src/svg.ts          SVG extraction, collection, and sprite builder
tests/svg.test.ts   node:test coverage for the library
package.json        scripts and metadata
tsconfig.json       editor and type-check settings
```

## Development and tests

```sh
node --experimental-strip-types --test tests/*.test.ts
node --experimental-strip-types --check src/cli.ts
node --experimental-strip-types --check src/svg.ts
```

## Limitations and license

The parser expects well-formed SVG files and does not resolve `<use>` references, gradients with external files, or CSS imports. It is intended for icon folders, not full illustrations. Released under the MIT license.
