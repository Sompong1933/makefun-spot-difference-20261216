// LANTERN MARKET — Spot the Seven, for make.fun's "Make the best spot the
// difference game" bounty (Node 22, standard library only).
//
// The game is this directory's game/ folder: one static index.html that a
// desktop browser loads offline — no library, no images, no network request.
// Three scenes are drawn procedurally on canvas (a night market, a harbor at
// dawn, a glasshouse at noon); each is rendered twice from the same routine
// and the twin flips seven small details: a crescent moon, a repainted
// lantern, a rewritten sign, a cat that slipped away… Click either picture
// to ring a difference; wrong clicks cost points, hints are limited, and a
// keyboard ring (arrows + Tab + Enter) plays the whole game without a mouse.
// Every sound is synthesized with WebAudio.
//
// This program hands the entry in: it sanity-checks the game, copies game/
// and screenshots/ beside this file to /output, and writes /output/
// dossier.json with the vendored make.fun library.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Outside the grader:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/* ---- sanity checks: fail loudly here rather than in the grader ---- */
const indexHtml = readFileSync(join(here, 'game', 'index.html'), 'utf8');
const problems: string[] = [];
if (/https?:\/\//.test(indexHtml.replace(/<!--[\s\S]*?-->/g, ''))) problems.push('game/index.html mentions a network URL');
for (const scene of ['drawMarket', 'drawHarbor', 'drawGlasshouse']) {
  if (!indexHtml.includes(`function ${scene}`)) problems.push(`missing scene painter ${scene}`);
}
const labels = indexHtml.match(/\{ x: \d+, y: \d+, r: \d+, label: '/g)?.length ?? 0;
if (labels !== 21) problems.push(`expected 21 differences (3 scenes × 7), found ${labels}`);
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter(f => /\.(png|jpe?g)$/i.test(f)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) problems.push(`expected 3–4 screenshots, found ${shots.length}`);
for (const s of shots) {
  const bytes = statSync(join(here, 'screenshots', s)).size;
  if (bytes > 262144) problems.push(`screenshot ${s} is ${bytes} bytes, over the 256 KiB cap`);
}
if (problems.length) {
  console.error('entry is not ready:\n' + problems.map(p => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log(`spot-the-seven: 3 scenes, 21 differences, ${shots.length} screenshots (${shots.join(', ')})`);

/* ---- hand in game/ + screenshots/ + dossier.json ---- */
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
