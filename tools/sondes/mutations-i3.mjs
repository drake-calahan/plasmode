// PLASMODE v2 — les mutations du lot I3 du J3 (lot-i3.md), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (feuilles et gestes du site et de l'organe, fantôme des
// actes de site, pioche passable, cartes de greffe, refus 29 à 31, décision 96 d), sur le modèle de mutations-i2b.mjs ;
// après la contre-épreuve (contre-i3.md), C4, C5, C6, C9, C10 et N1.
//
// Usage : node tools/sondes/mutations-i3.mjs <copie> [--json] [--seules=S1,P1,…]
//         node tools/sondes/mutations-i3.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// (lot L2-5, décision 120 h) le juge commun : une mutation est prise si un essai nommé échoue ; un fichier d'essais qui ne
// se charge pas la dit invalide (code 1) ; --verifier dit si le texte muté se lit. Forme d'avant : la prise lue sur le
// seul « # fail » de node --test, qui compte aussi l'échec d'un fichier.
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // paire 2 : site, organe, vouer, Sphincter, Soin, fantôme des actes de site
  ['S1', 'vouer : une carte dont la notion est fermée acceptée', 'src/interface/controle.js',
    'if (!carte || !ouverte(carte)) return false;', 'if (!carte) return false;', ['tests/gestes-acte2.test.mjs']],
  ['S2', 'vouer : un germe accepté', 'src/interface/controle.js',
    'if (l === null || l.etat !== ETATS_SITE.mur || k < 0 || k >= l.cartes.length) return false;', 'if (l === null || k < 0 || k >= l.cartes.length) return false;', ['tests/gestes-acte2.test.mjs']],
  ['S3', 'Sphincter : [Fermer] d\'un Sphincter déjà fermé accepté', 'src/interface/controle.js',
    "|| l.ferme === (nom === 'fermerSphincter')) return false;", ') return false;', ['tests/gestes-acte2.test.mjs']],
  ['S4', 'Soin : accepté sans jeton libre', 'src/interface/controle.js',
    "feuille.genre !== 'site' || libres() <= 0) return false;", "feuille.genre !== 'site') return false;", ['tests/gestes-acte2.test.mjs']],
  ['S5', 'siteDe : une ligne à piste 0 lue comme un site', 'src/interface/vue-ecran.js',
    'if (G[b + SG_PISTE] === 0) return null;', '', ['tests/feuilles-acte2.test.mjs']],
  ['S6', 'fantôme de fermer et ouvrir : l\'effet lu à l\'envers', 'src/jeu/fantome.js',
    '(S[b + S_DRAPEAUX] & DR_FERME) !== 0 ? 1 : 0;', '(S[b + S_DRAPEAUX] & DR_FERME) !== 0 ? 0 : 1;', ['tests/fantome-acte2.test.mjs']],
  // paire 3 : pioche passable, greffes, refus 29 à 31
  ['P1', '[Passer] accepté à la pioche ouverte (état 1)', 'src/interface/controle.js',
    'if (!pioche || !piochePassable) return false;', 'if (!pioche) return false;', ['tests/pioche-acte2.test.mjs']],
  ['P2', 'la pioche passable (état 3) n\'ouvre pas l\'écran de la pioche', 'src/interface/controle.js',
    'if (e === PI_OUVERTE || e === PI_PASSABLE) {', 'if (e === PI_OUVERTE) {', ['tests/pioche-acte2.test.mjs']],
  ['P3', '[Passer] montré à toute pioche', 'src/interface/hud.js',
    "passer: p.etat === PI_PASSABLE ? { texte: texteBouton('passer') } : null,", "passer: { texte: texteBouton('passer') },", ['tests/pioche-acte2.test.mjs']],
  ['P4', 'exclusion : les allèles visibles lus à 1 bit par locus', 'src/interface/hud.js',
    'if (((alleles >> (2 * l)) & 3) === a) return [l, a];', 'if (((alleles >> l) & 3) === a) return [l, a];', ['tests/pioche-acte2.test.mjs']],
  ['P5', '[Prendre] actif sur une greffe exclue', 'src/interface/hud.js',
    '&& !exclueFocus(p, focus, alleles) },', '},', ['tests/pioche-acte2.test.mjs']],
  ['P6', 'table d\'exclusion de l\'écran : la Symbiose sans le Phototrophe', 'src/interface/textes/acte2.js',
    '3: gele({ alleles: gele([gele([4, 3])]), greffes: gele([]) }),', '3: gele({ alleles: gele([]), greffes: gele([]) }),', ['tests/pioche-acte2.test.mjs']],
  ['R1', 'l\'annonce d\'un refus ne se retire jamais', 'src/interface/controle.js',
    'if (refus && (v.tic - refus.tic >= DUREE_REFUS || v.tic < refus.tic)) refus = null;', '', ['tests/refus-acte2.test.mjs']],
  ['R2', 'la ligne du refus en 12 px', 'src/interface/ecran-j2.js',
    "refusLigne.style.fontSize = '16px';", "refusLigne.style.fontSize = '12px';", ['tests/refus-acte2.test.mjs']],
  ['R3', 'la ligne du refus jamais montrée (montrer oublié)', 'src/interface/ecran-j2.js',
    // (S1-1e : la ligne se tait sous une carte pleine ; motif suivi, forme d'avant : « montrer(refusLigne, dit !== null); »)
    'montrer(refusLigne, dit !== null && montree === null);', '', ['tests/refus-acte2.test.mjs']],
  // décision 96 (d)
  ['D1', 'k2 du déplacement : le rang au lieu du rang + 1', 'src/jeu/fantome.js',
    'F.acteK2 = c.coeur + 1;', 'F.acteK2 = c.coeur;', ['tests/fantome-acte2.test.mjs']],
  ['D2', 'la feuille du cœur ne nomme pas le cœur déplacé', 'src/interface/textes/acte2.js',
    'apercu.coeur > 0 ?', 'apercu.coeur > 9 ?', ['tests/feuilles-acte2.test.mjs']],
  // corrections après contre-épreuve (contre-i3.md) : les mutations de la contre-épreuve qui survivaient (C4, C5, C6, C9,
  // C10), prises par les essais ajoutés ensuite ; N1, le nom du Phototrophe (m3)
  // (lot I3b, décision 106 d : la ligne gagne la garde « a3 = joueur » ; motif suivi, forme d'avant :
  //   'RAISONS_ANNONCEES.includes(v.evenements[b + EV_A2])) {' → '… && !(refus && refus.tic === v.tic)) {')
  // (lot I4 : refusDuTic lit a1 et a3 pour les refus 21 à 28 et 32 ; motif d'avant : 'RAISONS_ANNONCEES.includes(v.evenements[b
  // + EV_A2]) && v.evenements[b + EV_A3] === JOUEUR) {', remplacé par le même suivi de ' && !(refus && refus.tic === v.tic)) {')
  ['C4', 'l\'annonce garde le premier refus du tic, pas le dernier', 'src/interface/controle.js',
    // (tâche S1-2a2 : l'organisme tient dans les 4 bits bas de a3 ; motif d'avant : le même avec 'a3 === JOUEUR')
    'if (RAISONS_ORGANISME.includes(raison) ? (a3 & 15) === JOUEUR : a3 === 0 && (a1 === COMMANDES.traiter || a1 === COMMANDES.accepter)) {', 'if ((RAISONS_ORGANISME.includes(raison) ? (a3 & 15) === JOUEUR : a3 === 0 && (a1 === COMMANDES.traiter || a1 === COMMANDES.accepter)) && !(refus && refus.tic === v.tic)) {', ['tests/refus-acte2.test.mjs']],
  ['C5', 'la feuille ne passe plus de « site » à « organe » quand le site est voué', 'src/interface/controle.js',
    "else { const g = l.etat <= ETATS_SITE.mur ? 'site' : 'organe'; if (g !== feuille.genre) feuille = { ...feuille, genre: g }; }", 'else { }', ['tests/gestes-acte2.test.mjs']],
  ['C6', 'la feuille ne se ferme plus quand la piste de sa ligne change', 'src/interface/controle.js',
    'if (l === null || l.piste !== feuille.piste) feuille = null;', 'if (l === null) feuille = null;', ['tests/gestes-acte2.test.mjs']],
  ['C9', '[Fermer] ou [Ouvrir] permis sur un Sphincter qui n\'est pas actif', 'src/interface/controle.js',
    '|| l.etat !== ETATS_SITE.actif ||', '||', ['tests/gestes-acte2.test.mjs']],
  ['C10', '[Nourrir d\'abord] permis sur un site déjà soigné', 'src/interface/controle.js',
    'if (l === null || l.soin) return false;', 'if (l === null) return false;', ['tests/gestes-acte2.test.mjs']],
  ['N1', 'le Phototrophe sans nom de carte (« Exclue avec Métabolisme »)', 'src/interface/textes/acte1.js',
    '4: gele([null, AL[12], AL[14], AL[13]]),', '4: gele([null, AL[12], AL[14]]),', ['tests/pioche-acte2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i3.mjs <copie> [--json] [--seules=S1,P1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i3 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 600000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
