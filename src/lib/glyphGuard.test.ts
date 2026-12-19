/// <reference types="node" />
/**
 * Guard against "tofu" boxes: UI text may only use characters every system font has
 * (Basic Latin, Latin-1, Latin Extended and common punctuation). Icons are SVG paths
 * (components/Icon.svelte) and music symbols come from Bravura outlines (music/glyphs.ts).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(svelte|ts)$/.test(name) && !name.endsWith('.test.ts') && name !== 'glyphs.ts' ? [p] : [];
  });
}

function safe(cp: number): boolean {
  return (
    cp < 0x250 || // Latin, Latin-1, Latin Extended A/B
    (cp >= 0x2010 && cp <= 0x2027) // dashes, quotes, ellipsis
  );
}

describe('glyph coverage', () => {
  it('source files only use characters every font can draw', () => {
    const problems: string[] = [];
    for (const f of files(ROOT)) {
      readFileSync(f, 'utf8')
        .split('\n')
        .forEach((line, i) => {
          for (const ch of line) {
            const cp = ch.codePointAt(0)!;
            if (!safe(cp)) problems.push(`${f.replace(ROOT, 'src')}:${i + 1} U+${cp.toString(16).toUpperCase()} "${ch}"`);
          }
        });
    }
    expect(problems).toEqual([]);
  });
});
