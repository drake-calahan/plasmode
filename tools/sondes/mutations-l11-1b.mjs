// PLASMODE v2 — les mutations de la tâche 1b du lot L11 du J4 (docs/v2/j4/lot-l11-1b.md, « Mesures »), sur le modèle de
// mutations-l11-1a.mjs et jugées par le juge commun (décision 120 h du J3) : les mutations nommées dans les en-têtes des
// essais écrits à cette tâche — la décision 52 (c) (un cœur hors de V_M ne prélève pas de M, tests/j4-mineraux.test.mjs),
// les champs 61 à 64 (J4-16 c, tests/j4-trame.test.mjs), le noir (J4-02, tests/j4-noir.test.mjs : vue du lieu, pas de
// tache au Noir ni dans les zones cachées, lentille tracesOdeurs). La numérotation suit celle de la tâche 1a (M1 à M17).
// M30 et M31 (décision 54 c du cahier du J4) viennent au début de la tâche L11-2 : les bornes des zones cachées et la portée
// de relevesActes34, prises par les essais neufs des corrections de L11-1b.
//
// Usage : node tools/sondes/mutations-l11-1b.mjs <copie> [--json] [--seules=M18,M19,…]
//         node tools/sondes/mutations-l11-1b.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint un fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et le verdict du juge commun (prise, SURVIT, MUTATION
//   INVALIDE) ; code 1 si une mutation n'est pas prise.
//   --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte muté se lit ;
//   code 1 sinon.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const essais = (fichier, motif) => [`--test-name-pattern=${motif}`, fichier];
const C52 = essais('tests/j4-mineraux.test.mjs', 'J4-01 \\(c\\), décision 52');
const CHAMPS_61_64 = essais('tests/j4-trame.test.mjs', 'J4-16 \\(c\\), champs 61 à 64');
const NOIR = m => essais('tests/j4-noir.test.mjs', m);
const DIAL = NOIR('J4-02 \\(a\\) : vue 6, la cellule'), DIJKSTRA = NOIR('J4-02 \\(a\\) : à bruitLongueur');
const VERIF = NOIR('J4-02 : verifierLieu'), TACHE_NOIR = NOIR('J4-02 \\(b\\) : au Noir'), ZONES = NOIR('J4-02 \\(b\\) : dans zonesCachees');
const BORNE = NOIR('J4-02 \\(b\\) : un gisement dont le centre est sur une borne'), ACTES_I_II = NOIR('J4-02 : un lieu de l\'acte I ou II qui donne vue');
const TRAME_J4 = 'src/logique/trame-j4.js', SOL = 'src/logique/sol.js', C34 = 'src/logique/lieux/charger-actes34.js';
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['M18', 'décision 52 (c) ôtée : le cœur hors de V_M prélève du M', 'src/logique/transport.js',
    'hKi = (on === 1 ? hKH[hh] : 0) * (k === 2 ? T.facteurM[a] : 1);', 'hKi = on === 1 ? hKH[hh] : 0;', C52],
  ['M19', 'l\'odeur du champ 61 aux bits 0 à 3 (décalage MJ_ODEUR oublié)', TRAME_J4,
    'mj[i] = (o < 15 ? o : 15) << MJ_ODEUR;', 'mj[i] = o < 15 ? o : 15;', CHAMPS_61_64],
  ['M20', 'un gisement épuisé dit extractible au champ 64', TRAME_J4,
    'gj[o + GJ_EXTRACTIBLE] = f.epuise ? 0 : 1;', 'gj[o + GJ_EXTRACTIBLE] = 1;', CHAMPS_61_64],
  ['M21', 'le plafond de la calcite absent du champ 64', TRAME_J4,
    'gj[o + GJ_PLAFOND] = nature === CALCITE ? Math.round(6000 * PLAFOND_CALCITE) : 0;', 'gj[o + GJ_PLAFOND] = 0;', CHAMPS_61_64],
  ['M22', 'revelerDial lit la constante RAYON_REVELATION au lieu du rayon du lieu', SOL,
    '(nd > R) | (nd >= de[j])) continue;', '(nd > RAYON_REVELATION) | (nd >= de[j])) continue;', DIAL],
  ['M23', 'revelerDijkstra lit la constante RAYON_REVELATION au lieu du rayon du lieu', SOL,
    'if ((nd >= dj) | (nd > R)) continue;', 'if ((nd >= dj) | (nd > RAYON_REVELATION)) continue;', DIJKSTRA],
  // M24 et M25 visent tacheCachee (charger-actes34.js) depuis la correction D1 de la contre-épreuve de L11-1b ; forme
  // d'avant (sol.js, tache()) : M24 « if (monde.sansTaches === 1 || dansZoneCachee( » → « if (dansZoneCachee( », M25
  // « || dansZoneCachee(monde.zonesCachees, f.x, f.y)) { » → « ) { »
  ['M24', 'des taches au Noir (le drapeau sansTaches ignoré)', C34,
    'if (monde.sansTaches === 1) return true;', '', TACHE_NOIR],
  ['M25', 'les zones cachées ignorées par tache()', C34,
    'const Z = monde.zonesCachees;', 'const Z = undefined;', ZONES],
  ['M26', 'une tache vide publiée au champ 8 (la ligne de trame.js ôtée)', 'src/logique/trame.js',
    'if (sortieTache.rayon === 0) continue;', '', TACHE_NOIR],
  ['M27', 'le rayon du lieu non posé par le chargeur (vue sans effet)', C34,
    'monde.rayonRevelation = 5 * d.vue; ', '', DIAL],
  ['M28', 'la borne haute de vue ôtée (vue 13 admise)', C34,
    'd.vue >= 1 && d.vue <= VUE_MAX', 'd.vue >= 1', VERIF],
  ['M29', 'la lentille tracesOdeurs retirée de LENTILLES', 'src/logique/lieux/charger.js',
    "'tracesComplete', 'tracesOdeurs']);", "'tracesComplete']);", VERIF],
  // M30 et M31 : décision 54 (c) du cahier du J4 (§ 0.7), n1 de la seconde contre-épreuve de L11-1b (X4 et X5,
  // docs/v2/j4/contre-l11-1b-b.md), ajoutées au début de la tâche L11-2
  ['M30', 'les bornes des zones cachées exclues de tacheCachee (lecture A2, « bornes comprises », décision 54 d)', C34,
    'if (x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1) return true;', 'if (x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1) return true;', BORNE],
  ['M31', 'la ligne neuve de relevesActes34 ôtée (un lieu des actes I ou II qui donne vue ou des zones cachées)', C34,
    'if (d.vue !== undefined || (Array.isArray(d.zonesCachees) && d.zonesCachees.length > 0)) return true;', '', ACTES_I_II],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-l11-1b.mjs <copie> [--json] [--seules=M1,M2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l11-1b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essaisDe] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais: essaisDe, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essaisDe], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais: essaisDe, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: j.lignes.map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
