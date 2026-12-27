// PLASMODE v2 — les mutations du lot T2b-20, « les fiches au doigt » (décision 254 b du cahier du J3 ; docs/v2/s1/lot-t2b-20.md), sur le modèle de mutations-t2b17.mjs.
// H : la hauteur et la place d'une fiche au téléphone (point 1).
// Relevé : docs/v2/s1/releves/t2b20-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b20.mjs <copie> [--json] [--seules=H1,H2…]
//         node tools/sondes/mutations-t2b20.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FD = 'src/interface/feuille-doigt.js', VF = 'src/interface/vue-feuille.js', HU = 'src/interface/hud.js', EC = 'src/interface/ecran-j2.js', PR = 'src/jeu/principal.js', CT = 'src/interface/controle.js';
const fiches = ['tests/fiches-t2b20.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // H : au téléphone, une fiche montre ses boutons (254 b 1)
  ['H1', 'une fiche trop longue reste sous la rangée, comme avant', FD, 'if (q.contenu <= sous) {', 'if (true) {', fiches],
  ['H2', 'elle couvre la rangée des boutons à moitié', FD, 'sur = Z.bas - Z.haut;', 'sur = sous + 20;', fiches],
  ['H3', 'elle ne monte pas pour ses boutons', FD, 'q.boutons > 0 ? q.boutons + TETE + suite : 0, ', '', fiches],
  ['H4', 'ses boutons passent sous la pause', FD, "e.setAttribute('data-trou', y === null ? '0' : '1');", "e.setAttribute('data-trou', '0');", fiches],
  ['H5', 'elle s\'ouvre où le doigt avait laissé l\'autre', FD, 'e.scrollTop = 0; ', '', fiches],
  ['H6', 'elle saute de part et d\'autre de la rangée quand une ligne change', FD, 'mesurer, F.trou !== null, R)', 'mesurer, false, R)', fiches],
  ['H7', 'sa hauteur se cherche à chaque image', FD, 'if (!neuve && q.contenu === contenu && q.boutons === dernier) return F;', '', fiches],
  ['H8', 'elle couvre la pause', FD, '${HAUTE} > .temps { z-index: 2; }', '${HAUTE} > .temps { z-index: 0; }', fiches],
  ['H9', 'elle passe devant la carte de fin', FD, ":not(:has(> .cartePleine:not([hidden])))', TROU", "', TROU", fiches],
  ['H10', 'le texte passe avant les boutons', FD, 'feuille.insertBefore(titre, vu); feuille.insertBefore(decisions, vu);', '', fiches],
  ['H11', 'plus grande que ce qu\'il lui faut', FD, 'if (faut(v) <= v) { h = v; break; }', 'if (false) { h = v; break; }', fiches],
  ['H12', 'le second toucher confirme', VF, 'neuve !== lue && fait !== acte)', 'false)', fiches],
  ['H13', 'la garde prend aussi la pause', VF, "racine.setAttribute('data-garde', '1');", '', fiches],
  ['H14', 'les puces restent sous la fiche haute', VF, 'd.places.puces.y = Math.min(T.puces, F.y - PUCES_SUR);', '', fiches],
  ['H15', 'le reste de l\'écran la croit à sa place d\'avant', VF, 'else { F.y = q.y; F.h = q.h; }', '', fiches],
  ['H16', 'une bulle s\'écrit sur les choix de la question', HU, ' : m.question ? d.places.question ?? d.places.feuille : null;', ' : null;', fiches],
  ['H17', 'une bulle sans autre place s\'écrit sur la fiche', VF, ' || (fiche !== null && surFiche(fiche, m.bulle))', '', fiches],
  ['H18', 'un refus s\'écrit sur les puces', EC, ' || refusPuces !== d.places.puces.y', '', fiches],
  ['H19', 'le titre d\'une fiche se tait', EC, "if (auDoigt) texte(ficheTitre, m.feuille.vu[0]);", '', fiches],
  ['H20', 'une fiche sans bouton ne montre que ce que la rangée laisse', FD, 'Math.min(q.contenu, FICHE_BASSE)', '0', fiches],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b20.mjs <copie> [--json] [--seules=H1,H2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b20 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
