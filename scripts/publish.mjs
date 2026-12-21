// Replaces the previous production build in the repo root with the fresh one in dist/,
// because GitHub Pages serves this repository straight from the root of `main`.
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);
const manifest = new URL('../.published.json', import.meta.url);

if (!existsSync(dist)) throw new Error('dist/ not found. Run vite build first.');

// Remove only the files the last publish created.
const previous = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : [];
for (const p of previous) rmSync(new URL(p, root), { recursive: true, force: true });

const entries = readdirSync(dist);
for (const name of entries) cpSync(new URL(name, dist), new URL(name, root), { recursive: true });
writeFileSync(manifest, JSON.stringify(entries, null, 2) + '\n');
console.log(`Published ${entries.length} entries to the repo root.`);
