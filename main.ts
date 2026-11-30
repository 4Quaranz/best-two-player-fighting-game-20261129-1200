// Ember Clash — the make.fun hand-in program (Node 22, standard library only).
// It gathers the entry and writes the dossier the judge reads:
//   1. copy game/ and screenshots/ from beside this file into the output dir
//   2. write output/dossier.json with the kit's vendored buildDossier
// The grader runs this twice and both runs must write identical bytes, so
// nothing here depends on time, randomness, or the network. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse anyway (too many screenshots,
// a screenshot over 256 KiB, game/ over 993 entries or 48 MiB, a path over
// 1000 bytes). Passing them here makes a local run fail the same way.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, scorerCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`Ember Clash handed in: ${outputDir} (dossier ${dossier.length} bytes)`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
