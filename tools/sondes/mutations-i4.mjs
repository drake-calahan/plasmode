// PLASMODE v2 — les mutations du lot I4 du J3 (lot-i4.md), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (la mutation nommée de la décision 106 f, le contrôle
// du Troc, les refus 21 à 28 et 32, le Front commun sous Besoins, les annonces du raid et du Troc proposé, la feuille de
// la rivale de l'acte II, la décision 116 e), sur le modèle de mutations-i3b.mjs.
//
// Usage : node tools/sondes/mutations-i4.mjs <copie> [--json] [--seules=N1,C1,…]
//         node tools/sondes/mutations-i4.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie) ; le fichier est rendu à son texte d'avant. Rend, par mutation, le nombre d'essais et
//   d'échecs, et `prise` (au moins un échec). --verifier : sans rien changer, compte chaque motif dans son fichier (1
//   attendu) ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CONTROLE = ['tests/controle-acte2.test.mjs'], REFUS = ['tests/refus-acte2.test.mjs'], LENTILLES = ['tests/lentilles-acte2.test.mjs'];
const RIVALE = ['tests/rivale-acte2.test.mjs'], PAGE = ['tests/contres-page.test.mjs'], PIOCHE = ['tests/controle-acte2.test.mjs', 'tests/pioche-acte2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // la mutation nommée (décision 106 f) : « un toucher hors de la feuille à l'étape 3 qui garde la saisie doit faire
  // échouer le test » (tests/controle-acte2.test.mjs)
  ['N1', '106 f : un toucher hors de la feuille de Troc garde la saisie', 'src/interface/controle.js',
    // (S1-1d : le motif suit le double toucher d'une épingle ; forme d'avant : « if (feuille) { feuille = null; return; } »)
    // (155 b : la feuille fermée, un flocon touché s'appelle ; forme d'avant : « feuille = null; return; }\n toucherRien(x, y); »)
    "feuille = null; appelerEnFermant(x, y, 'feuilleFermee', n); return;", "if (feuille.genre !== 'troc') feuille = null; appelerEnFermant(x, y, 'feuilleFermee', n); return;", CONTROLE],
  ['C1', '[Confirmer] du Troc sans l\'aperçu du champ 45 (y pris à 0)', 'src/interface/controle.js',
    '          const y = yApercu(c);\n          if (y === null) return false;', '          const y = yApercu(c) ?? 0;', CONTROLE],
  ['C2', 'la pioche n\'attend pas la fin du fantôme du Troc (T4)', 'src/interface/controle.js',
    'if (!pioche && fantomeTroc()) { piochePassable = false; return; }', '', PIOCHE],
  ['C3', 'un acte d\'échange au refus prévu reste confirmable', 'src/interface/controle.js',
    '        if (refusPrevuEchange(c)) return false;\n', '', CONTROLE],
  // les refus 21 à 28 et 32
  ['R1', 'refus 21 à 28 annoncés de toute commande', 'src/interface/controle.js',
    'a3 === 0 && (a1 === COMMANDES.traiter || a1 === COMMANDES.accepter)', 'a3 === 0', REFUS],
  ['R2', 'refus 21 à 28 non annoncés (la liste du lot I3)', 'src/interface/textes/acte2.js',
    // (lot S1-1b du sprint S1 : la raison 34 à la liste ; motif d'avant : la même liste finissant à 32)
    'export const RAISONS_ANNONCEES = gele([21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 34]);', 'export const RAISONS_ANNONCEES = gele([29, 30, 31, 32, 34]);', REFUS],
  ['R3', 'refus 32 annoncé d\'une rivale (a3 non lu)', 'src/interface/controle.js',
    // (tâche S1-2a2 : les 4 bits bas de a3 ; motif d'avant : le même avec 'a3 === JOUEUR')
    'RAISONS_ORGANISME.includes(raison) ? (a3 & 15) === JOUEUR :', 'RAISONS_ORGANISME.includes(raison) ? true :', REFUS],
  // le Front commun sous Besoins (J3-87)
  ['F1', 'l\'alerte du Front commun au seuil plein (sans les 0,05)', 'src/interface/lentilles.js',
    'Math.round(f.seuil * 1000) - ALERTE_FRONT_COMMUN', 'Math.round(f.seuil * 1000)', LENTILLES],
  ['F2', 'le Front commun écrit sans contact', 'src/interface/lentilles.js',
    '    if (i < 0) continue;\n    const f = g.f', '    const f = g.f', LENTILLES],
  ['F3', 'la ligne du Front commun au ton ordinaire en alerte', 'src/interface/ecran-j2.js',
    'S2.frontCommun.alerte ? COULEURS.menace : COULEURS.texte', 'COULEURS.texte', LENTILLES],
  // les annonces du raid et du Troc proposé
  ['E1', 'l\'épingle du Troc proposé sans pastille', 'src/interface/lentilles.js',
    "o.pastille = o.genre === 'trocPropose';", 'o.pastille = false;', LENTILLES],
  ['M1', 'le marqueur de menace sans le raid', 'src/interface/hud.js',
    'if (I.lignes[k].genre === GENRES_INTENTION.raid) return', 'if (false) return', LENTILLES],
  // la feuille de la rivale de l'acte II (J3-88)
  ['H1', 'la feuille de la rivale sans la ligne du Front commun', 'src/interface/textes/acte2.js',
    'if (r.frontCommun.actif) pourquoi.push(', 'if (false) pourquoi.push(', RIVALE],
  // la décision 116 (e) : la page passe `contres`
  ['P1', '116 e : la campagne neuve de la séance sans contres', 'src/jeu/page.js',
    '    c = creerCampagne({ graine, lieux, contres });', '    c = creerCampagne({ graine, lieux });', PAGE],
  ['P2', '116 e : la partie du rang sans contres', 'src/jeu/page.js',
    ', journal: j, contres: c.contres ?? null };', ', journal: j };', PAGE],
  ['P3', '116 e : la campagne relue d\'un bloc sans contres', 'src/jeu/page.js',
    '    c.contres = contres;   //', '    //', PAGE],
  // (lot I4b) les mutations X4, X8 et X10 de contre-i4.md, qui survivaient (m1 à m3), et H2, l'Humeur du champ 31
  // laissée à 0 (m5) ; chacune a son essai depuis I4b
  ['X4', 'm1 : ticEnvoi non posé à l\'envoi du Troc (un refus du tic de l\'envoi pris pour l\'issue)', 'src/interface/controle.js',
    'issue: null, ticEnvoi: vue.tic }', 'issue: null }', CONTROLE],
  ['X8', 'm2 : coeurQuiTraite ne saute plus le cœur provisoire', 'src/interface/vue-ecran.js',
    'if (C[b + CO_X] < 0 || (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;', 'if (C[b + CO_X] < 0) continue;', CONTROLE],
  ['X10', 'm3 : l\'issue du Troc lit un refus sans regarder a3', 'src/interface/controle.js',
    '\n        && (v.evenements[b + EV_A3] === 0 || v.evenements[b + EV_A3] === JOUEUR)) {', ') {', CONTROLE],
  ['H2', 'm5 : l\'effet sur l\'Humeur du fantôme (champ 31) laissé à 0', 'src/jeu/fantome.js',
    'r[7] = F.humeur;', 'r[7] = 0;', ['tests/fantome-acte2.test.mjs']],
  // (lot I4b, D1) J3-93, première passe sur trames fabriquées (tests/touchers-acte2.test.mjs)
  ['S1', 'J3-93 : les épingles des rivales sans aimant', 'src/interface/selection.js',
    'if (d <= a + RAYON_EPINGLE) rivales.push', 'if (d <= RAYON_EPINGLE) rivales.push', ['tests/touchers-acte2.test.mjs']],
  ['S2', 'J3-93 : [Troc] de la feuille de la rivale refusé', 'src/interface/controle.js',
    "      case 'troc':\n        if (fantome ||", "      case 'troc':\n        if (true ||", ['tests/touchers-acte2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i4.mjs <copie> [--json] [--seules=N1,C1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i4 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
