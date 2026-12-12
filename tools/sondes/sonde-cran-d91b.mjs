// PLASMODE v2 — la sonde du cran pour l'objectif « relie » (J2-07 au Détour, variante avec `rendre`), que lot-d91b.md
// (majeur 1 des corrections, point 7) cite et dont le patch d'objectifs.js n'était gardé nulle part (contre-d91b-
// corrections.md, mineur 1). Versée au dépôt par la décision 78 (f) du cahier du J3, pour la dette du premier lot
// d'interface (décision 93 c du J2 ; tâche I1b) : le patch est celui que la contre-épreuve a reconstruit (bloc-notes de la
// session, ccorr/poser-sondes.py, sa partie « sonde ») et le lanceur celui de ccorr/sonde-cran-moi.mjs, mêmes motifs, même
// boucle. La sonde fait valoir à `estimerRelie` le cran plus haut (le Pont F3 tenu relié au prélèvement annoncé, avec la
// part (P(c) − P(c'))/P(c) des Ponts de l'estimateur) et compte, par graine, les estimations vues, celles où le cran gagne
// (utiles) et le plus grand gain (millièmes).
//
// Usage : node tools/sondes/sonde-cran-d91b.mjs <copie> [--graines=1-20] [--json]
//   <copie> : une copie jetable du dépôt à 4ba0478 (git worktree add --detach <copie> 4ba0478) ; le dépôt de la sonde lui-
//   même est refusé (code 2), comme une copie à un autre commit (git rev-parse HEAD). Le patch est posé dans <copie>/src/logique/lieux/objectifs.js (s'il n'y est pas déjà), puis
//   J2-07 (Détour, variante avec) se joue graine par graine (tools/arene-j2-suite.mjs de la copie) ; une ligne par graine :
//   { g, gagne, e (empreinte), sonde: { vus, utiles, maxGain } }. Code 1 si un motif manque dans la copie.
//   Sortie de la contre-épreuve (graines 1 à 20, sur 4ba0478) : ccorr/sonde-cran-moi.txt du bloc-notes ; contre-d91b-
//   corrections.md en tire sa conclusion.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

/** Le commit où la sonde se pose (lot-d91b.md, corrections ; objectifs.js a changé depuis : le cran y est valu). */
export const BASE_SONDE = '4ba0478e409afa926dea90a1c0c2fee822335cb7';

/** Les deux motifs du patch, chacun une fois dans objectifs.js à 4ba0478 : l'en-tête d'estimerRelie, la fin du scalpel. */
export const MOTIFS_SONDE = Object.freeze(['function estimerRelie(monde, L, ob, o, c, H) {\n', '    tScalpel = z.tEffet;\n  }\n']);

const ENTETE = `// sonde de contre-épreuve (jetable) : le cran plus haut garde F3 relié au prélèvement annoncé avec la part (P(c) − P(c'))/P(c)
function estimerRelie(monde, L, ob, o, c, H) {
  const a0 = estimerRelieBase(monde, L, ob, o, c, H, false);
  if (!(c && c.type === 'regler' && c.parametre === 'cran')) return a0;
  const P = DONNEES_RIVALES.estimateurs.partPonts, r0 = rangCran(monde.organismes[o].etat.cran), r1 = rangCran(c.valeur);
  const q = (P[r0] - P[r1]) / P[r0];
  if (!(q > 0)) return a0;
  const a1 = estimerRelieBase(monde, L, ob, o, c, H, true);
  const S = globalThis.__sonde; if (S) { S.vus++; if (a1 > a0) { S.utiles++; S.maxGain = Math.max(S.maxGain, 1000 * q * (a1 - a0)); } }
  return (1 - q) * a0 + q * a1;
}
function estimerRelieBase(monde, L, ob, o, c, H, forcer) {
`;

/**
 * Pose le patch de la sonde dans le texte d'objectifs.js ; une Error (« motif … ») si un motif n'y est pas une fois, ou si
 * la sonde y est déjà posée (son en-tête garde la signature d'estimerRelie : une seconde pose la doublerait).
 */
export function poserSonde(texte) {
  if (texte.includes('globalThis.__sonde')) throw new Error('sonde-cran-d91b : sonde déjà posée (motif déjà remplacé)');
  for (const m of MOTIFS_SONDE) {
    const n = texte.split(m).length - 1;
    if (n !== 1) throw new Error(`sonde-cran-d91b : motif trouvé ${n} fois (1 attendu) : ${JSON.stringify(m)}`);
  }
  return texte.replace(MOTIFS_SONDE[0], ENTETE).replace(MOTIFS_SONDE[1], `${MOTIFS_SONDE[1]}  if (forcer) apres = 1;\n`);
}

async function principal() {
  const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
  const opts = { graines: [1, 20], json: false };
  let ok = pos.length === 1;
  for (const a of args.filter(x => x.startsWith('--'))) {
    const m = /^--graines=(\d+)-(\d+)$/.exec(a);
    if (a === '--json') opts.json = true;
    else if (m && Number(m[1]) >= 1 && Number(m[2]) >= Number(m[1])) opts.graines = [Number(m[1]), Number(m[2])];
    else ok = false;
  }
  if (!ok) { console.error('usage : node tools/sondes/sonde-cran-d91b.mjs <copie à 4ba0478> [--graines=1-20] [--json]'); process.exit(2); }
  const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
  if (R === MOI) { console.error('sonde-cran-d91b : le dépôt lui-même est refusé ; donner une copie jetable à 4ba0478 (git worktree add --detach …)'); process.exit(2); }
  const tete = spawnSync('git', ['-C', R, 'rev-parse', 'HEAD'], { encoding: 'utf8' });
  if (tete.status === 0 && tete.stdout.trim() !== BASE_SONDE) { console.error(`sonde-cran-d91b : la copie est à ${tete.stdout.trim().slice(0, 7)}, la sonde se pose à 4ba0478`); process.exit(2); }
  const f = join(R, 'src/logique/lieux/objectifs.js');
  if (!existsSync(f)) { console.error(`sonde-cran-d91b : ${f} introuvable`); process.exit(2); }
  const texte = readFileSync(f, 'utf8');
  if (!texte.includes('globalThis.__sonde')) {
    try { writeFileSync(f, poserSonde(texte)); } catch (e) { console.error(e.message); process.exit(1); }
  }
  const S = await import(pathToFileURL(join(R, 'tools/arene-j2-suite.mjs')).href);
  for (let g = opts.graines[0]; g <= opts.graines[1]; g++) {
    globalThis.__sonde = { vus: 0, utiles: 0, maxGain: 0 };
    await S.jouerTrancheSuite({ critere: 'J2-07', lieu: 'detour', variante: 'avec', graines: [g, g] }, l => {
      const o = { g: l.graine, gagne: l.gagne, e: l.empreinte, sonde: { ...globalThis.__sonde } };
      console.log(opts.json ? JSON.stringify(o) : `graine ${o.g}\t${o.gagne ? 'gagnée' : 'perdue'}\tempreinte ${o.e}\tvus ${o.sonde.vus}\tutiles ${o.sonde.utiles}\tgain max ${o.sonde.maxGain}`);
    });
  }
}

if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await principal();
