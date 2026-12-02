/* Lantern Drift — entry program.
   Copies game/ and screenshots/ from this repository to the output
   directory (MAKEFUN_OUTPUT_DIR, or /output) and writes
   /output/dossier.json with buildDossier from vendor/makefun-game.ts.
   Node standard library only; runs twice with identical bytes.
   It refuses when screenshots/ holds no image yet: the gate needs
   3 or 4 real renders of the game, taken by its maker. */

import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The gate's caps for this bounty: text 160 KiB, 4 screenshots of at
// most 256 KiB each, game/ at most 993 entries and 48 MiB, paths at
// most 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function main(): void {
  const shotsDir = join(repoRoot, 'screenshots');
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.'));
  if (shots.length < 1) {
    throw new Error('screenshots/: no screenshots yet — take 3 or 4 real renders of the game first');
  }
  mkdirSync(outDir, { recursive: true });
  // Drop anything a previous run left, so both runs write the same bytes.
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
}

main();
