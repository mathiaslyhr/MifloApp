// Re-sort footballers.ts, moreFootballers.ts and deepCuts/ alphabetically by `id`,
// preserving each entry's exact text. Lets new players be appended in bulk and
// then ordered in one pass. Idempotent.
//
//   node scripts/sort-footballers.mjs
import {readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = resolve(root, 'src/data/football');
const files = [
  'footballers.ts',
  'moreFootballers.ts',
  ...readdirSync(resolve(data, 'deepCuts'))
    .filter(f => /^[a-z]\.ts$/.test(f))
    .map(f => `deepCuts/${f}`),
];

const START = '= [\n';
const END = '\n];';

const idOf = block => {
  const m = block.match(/^ {4}id: '((?:[^'\\]|\\.)*)'/m);
  if (!m) throw new Error('entry without id:\n' + block.slice(0, 80));
  return m[1];
};

const seen = new Set(); // across ALL files: an id may exist only once
for (const name of files) {
  const file = resolve(data, name);
  const src = readFileSync(file, 'utf8');
  const startIdx = src.indexOf(START) + START.length;
  const endIdx = src.indexOf(END, startIdx);

  // Each entry is a 2-space-indented object ending at a 2-space `},`.
  const blocks =
    src.slice(startIdx, endIdx).match(/ {2}\{\n[\s\S]*?\n {2}\},/g) ?? [];
  for (const b of blocks) {
    const id = idOf(b);
    if (seen.has(id)) throw new Error(`duplicate id: ${id} (${name})`);
    seen.add(id);
  }

  const sorted = [...blocks].sort((a, b) =>
    idOf(a).localeCompare(idOf(b), 'en', {sensitivity: 'base'}),
  );
  writeFileSync(file, src.slice(0, startIdx) + sorted.join('\n') + src.slice(endIdx));
}
console.log(`✓ sorted ${seen.size} footballers in ${files.length} files`);
