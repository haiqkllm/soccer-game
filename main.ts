// main.ts — Harbour City Soccer's hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ beside it into the
// output directory (/output in the grader, or $MAKEFUN_OUTPUT_DIR locally) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// the summary the judge reads. It runs twice and both runs write identical
// bytes: every copy is a plain file copy and the dossier is built from the
// files alone, so nothing in the output depends on the time or the run.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for a game entry: the dossier text is capped at 160 KiB,
// screenshots at 4 files of 256 KiB, game/ at 993 entries and 48 MiB, and no
// path under game/ over 1,000 bytes. buildDossier refuses anything over them.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    console.error('main.ts: fix the file the message names, then run it again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
