// main.ts — the entry program for The Ember Drift (Node 22, stdlib only).
// Copies this repo's game/ (plain static files: index.html + ES modules,
// no libraries, no network requests) and screenshots/ into the output
// directory and writes dossier.json, the summary the judge reads, using
// the vendored make.fun library. Run it twice and it writes identical
// bytes both times. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080 (or open game/index.html directly).

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the other caps refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + join(out, 'dossier.json'));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written — buildDossier refused this entry:');
  console.error('  ' + err.message + (err.limit ? ` (limit: ${err.limit})` : ''));
  for (const line of listRefusals(out, caps)) console.error('  ' + line);
  process.exitCode = 1;
}

// Every refusal buildDossier would make of `dir` under `caps`, one line
// each; buildDossier itself stops at the first it meets, so this walk
// reports them all at once for a local run.
function listRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      entries++;
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) bytes += lstatSync(p).size;
      else found.push(`dossier: game/${p.slice(gameDir.length + 1)} is a link or special file`);
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing (it holds the static files, index.html at its root)');
  } else {
    walk(gameDir);
    if (entries > 993) found.push(`dossier cap: game/ has ${entries} entries (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/ files total ${bytes} bytes (max 50331648)`);
    if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  }
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing (it holds the PNG/JPEG screenshots)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  }
  return found;
}
