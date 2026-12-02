// Rainbarrel Cottage — handover program for the make.fun gardening competition.
//
// The playable thing is the game/ folder next to this file: plain static files
// (index.html plus ES modules, no libraries, no network) that a desktop Chrome
// opens offline. This program's only job is to deliver that folder, together
// with screenshots/, into the output directory and to write dossier.json there
// using the vendored make.fun helper, so the judge can read a summary of the
// entry.
//
// Run it locally the same way the grader does, with the output redirected:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const rootHere = fileURLToPath(new URL('.', import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's gate: dossier text budget, at most four screenshots
// of at most 256 KiB each, and the game tree limits (file count, total bytes,
// and the longest allowed relative path).
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(target, { recursive: true });
cpSync(join(rootHere, 'game'), join(target, 'game'), { recursive: true });
mkdirSync(join(target, 'screenshots'), { recursive: true });
if (existsSync(join(rootHere, 'screenshots'))) {
  cpSync(join(rootHere, 'screenshots'), join(target, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(target, 'dossier.json'), buildDossier(target, limits));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier reports only the first problem it meets; list them all so a
  // local run shows everything that would make the scorer refuse this entry.
  console.error(describeRefusals(target, limits, err));
  process.exitCode = 1;
}

// Walk the delivered tree the way buildDossier does and collect every reason
// it could refuse: oversized paths, too many entries, too many bytes, a
// missing or oversized index.html, and screenshot count/size/format issues.
function describeRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const dirOk = (p: string): boolean => {
    try { return lstatSync(p).isDirectory(); } catch { return false; }
  };
  const entriesOf = (p: string, label: string) => {
    try { return readdirSync(p, { withFileTypes: true }); }
    catch { problems.push(`dossier: ${label} cannot be read`); return []; }
  };

  const gameDir = join(dir, 'game');
  if (!dirOk(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const tooLong: string[] = [];
    let count = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      for (const e of entriesOf(rel === '' ? gameDir : join(gameDir, rel), rel === '' ? 'game/' : `game/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) {
          tooLong.push(`dossier cap: game/${path} path is ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)})`);
        }
        count++;
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) { dirs.push(path); pending.push(path); }
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else problems.push(`dossier: game/${path} is a link or special file`);
      }
    }
    problems.push(...tooLong.slice(0, 5));
    if (count > (caps.game_max_files ?? Infinity)) problems.push(`dossier cap: game/ has ${fmt(count)} entries (max ${fmt(caps.game_max_files ?? 0)})`);
    const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) problems.push(`dossier cap: game/ files total ${fmt(totalBytes)} bytes (max ${fmt(caps.game_max_bytes ?? 0)})`);
    const idx = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) problems.push('dossier: game/index.html is a directory');
    else if (!idx) problems.push('dossier: game/index.html is missing');
    else if (idx.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: game/index.html is ${fmt(idx.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  const shotsDir = join(dir, 'screenshots');
  if (!dirOk(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const names = entriesOf(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image');
    if (names.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)})`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const p = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: bad file name`);
      if (lstatSync(p).size > maxBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(p).size)} bytes (max ${fmt(maxBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(p, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither PNG nor JPEG`);
      }
    }
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: ${problems.length} refusal reason(s):`,
    ...problems.map((line) => `  ${line}`),
    `(first refusal met by buildDossier: ${err.message})`,
  ].join('\n');
}
