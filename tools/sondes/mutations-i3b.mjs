// PLASMODE v2 — les mutations du lot I3b du J3 (lot-i3b.md), versées au dépôt par les décisions 78 (f) et 86 (j) du
// cahier du J3 : chaque mutation dont le rapport cite le résultat (n1 de contre-i3-b, décisions 96 g et 106 d, rendu du
// Phage, glyphe du site, observer() et tools/grandeurs.mjs des lignes 40 et 41 et de la décision 96 f, les cas de
// jouerJ2), sur le modèle de mutations-i3.mjs.
//
// Usage : node tools/sondes/mutations-i3b.mjs <copie> [--json] [--seules=X1,A1,…]
//         node tools/sondes/mutations-i3b.mjs <dépôt> --verifier [--json]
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

const GESTES = ['tests/gestes-acte2.test.mjs'], REFUS = ['tests/refus-acte2.test.mjs'], ECRAN = ['tests/phage-site-ecran.test.mjs'];
const OBS = ['tests/phage-site-ecran.test.mjs', 'tests/observer-acte2.test.mjs'], AUTO = ['tests/automate-ecran-sites.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; A1, A2 : cibleCoeur passe par celluleDuCoeur, qui prend celluleCorpsAimantee d'abord)
  // [id, nom, fichier, motif, remplacement, essais]
  // paire A : n1, décision 96 (g), décision 106 (d)
  ['X1', 'n1 : la feuille d\'un site mûr passe à l\'organe', 'src/interface/controle.js',
    "else { const g = l.etat <= ETATS_SITE.mur ? 'site' : 'organe';", "else { const g = l.etat < ETATS_SITE.mur ? 'site' : 'organe';", GESTES],
  // (lot P1, 122 d : cibleCoeur passe la cellule du cœur, `depuis`) motifs d'avant : 'celluleCorpsAimantee(vue, w.x, w.y,
  // camera.echelle, aimant())' → '…, 0)' (A1) et '…, 3)' (A2)
  // (lot S1-2c3, 163 a : cibleCoeur lit l'aimant de ton corps, `aimantCorps` ; motif d'avant : « camera.echelle, aimant() »)
  ['A1', '96 g : la cible de Déplacer le cœur sans aimant', 'src/interface/controle.js',
    'celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis)', 'celluleDuCoeur(vue, w.x, w.y, camera.echelle, 0, depuis)', GESTES],
  ['A2', '96 g : l\'aimant de la cible à 3 px (souris) au doigt', 'src/interface/controle.js',
    'celluleDuCoeur(vue, w.x, w.y, camera.echelle, aimantCorps(camera.echelle, aimant()), depuis)', 'celluleDuCoeur(vue, w.x, w.y, camera.echelle, 3, depuis)', GESTES],
  ['T1', '106 d : a3 des refus 29 à 32 resté l\'épingle', 'src/logique/trame.js',
    // (lot S1-1b du sprint S1 : la raison 34 aussi porte l'organisme ; motif d'avant : 'r >= REFUS_ORGANISME_MIN && r <=
    // REFUS_ORGANISME_MAX ? org | 0 : e.epingle | 0')
    // (tâche S1-2a1 : 33 porte le rang du jalon ; motif d'avant : '… || r === REFUS_ORDRE ? org | 0 : e.epingle | 0', remplacé
    // par 'e.epingle | 0')
    // (tâche S1-2a2 : 34 porte aussi la cause d'un Relier ; motif d'avant : '(r >= REFUS_ORGANISME_MIN && r <= REFUS_ORGANISME_MAX) ||
    // r === REFUS_ORDRE ? org | 0 : r === REFUS_JALON', remplacé par 'r === REFUS_JALON')
    '(r >= REFUS_ORGANISME_MIN && r <= REFUS_ORGANISME_MAX ? e.org | 0 : r === REFUS_ORDRE ? (e.org | 0) + PAR_CAUSE * (e.cause | 0)\n  : r === REFUS_LONGUEUR', '(r === REFUS_LONGUEUR', REFUS],
  // (lot I4 : refusDuTic lit a1 et a3 pour les refus 21 à 28 et 32 ; motif d'avant : ' && v.evenements[b + EV_A3] ===
  // JOUEUR) {', remplacé par ') {')
  ['T2', '106 d : l\'écran annonce aussi les refus d\'un autre organisme', 'src/interface/controle.js',
    // (tâche S1-2a2 : les 4 bits bas de a3 ; motif d'avant : le même avec 'a3 === JOUEUR')
    'RAISONS_ORGANISME.includes(raison) ? (a3 & 15) === JOUEUR :', 'RAISONS_ORGANISME.includes(raison) ? true :', REFUS],
  // paire B : rendu du Phage, glyphe du site, observer(), tools/grandeurs.mjs
  ['P1', 'voile du Phage à 0,6·ι', 'src/interface/ecran-j2.js',
    'ctx.globalAlpha = c.opacite; ctx.fillStyle = COULEURS.voilePhage;', 'ctx.globalAlpha = 0.6 * c.opacite; ctx.fillStyle = COULEURS.voilePhage;', ECRAN],
  ['P2', 'clignotement ôté', 'src/interface/lentilles.js',
    'o.opacite = clignote && iota > SEUIL_CLIGNOTEMENT_PHAGE ? 1 : iota;', 'o.opacite = iota;', ECRAN],
  ['P3', 'clignotement sur tout le pouls', 'src/interface/lentilles.js',
    'const clignote = vue.tic % POULS_TICS < CLIGNOTEMENT_PHAGE;', 'const clignote = true;', ECRAN],
  ['P4', 'clignotement sans seuil (toute cellule à ι > 0)', 'src/interface/lentilles.js',
    'clignote && iota > SEUIL_CLIGNOTEMENT_PHAGE ? 1', 'clignote && iota > 0 ? 1', ECRAN],
  ['G1', 'glyphe : le germe en trait plein', 'src/interface/ecran-j2.js',
    "ctx.setLineDash(g.genre === 'germe' ? TIRETS : PLEIN);", 'ctx.setLineDash(PLEIN);', ECRAN],
  ['G2', 'glyphe : l\'organe non rempli', 'src/interface/ecran-j2.js',
    "if (g.genre === 'organe') { ctx.fillStyle = COULEURS.organe; ctx.fill(); }", '', ECRAN],
  ['G3', 'glyphe : rayon fixe de 4 px', 'src/interface/lentilles.js',
    'r = Math.max(4, RAYON_SITE * camera.echelle);', 'r = 4;', ECRAN],
  ['O1', 'observer : ι lu en octet (sans PH_ECHELLE)', 'src/interface/observer.js',
    'iota[i] = Ph[i] / PH_ECHELLE;', 'iota[i] = Ph[i];', OBS],
  // (O2, « les cartes du site partagées, non copiées », ôtée : mutation équivalente, 0 échec sur 9 au premier passage ;
  // siteDe et feuilleDe rendent un objet et des listes neufs à chaque appel d'observer(), la copie n'a rien à défaire)
  ['Q1', 'comparerActe2 ignore le Phage', 'tools/grandeurs.mjs',
    'if (pa !== null && pg !== null) {', 'if (false) {', ECRAN],
  ['Q2', 'comparerActe2 ignore les sites', 'tools/grandeurs.mjs',
    'if (sa !== null && sg !== null) {', 'if (false) {', ECRAN],
  ['Q3', 'comparerActe2 ignore les Besoins', 'tools/grandeurs.mjs',
    'if (ba !== null && bg !== null) for', 'if (false) for', ECRAN],
  ['Q4', 'comparerActe2 ignore le tissu', 'tools/grandeurs.mjs',
    'if (ta !== null && tg !== null) {', 'if (false) {', ECRAN],
  ['Q5', 'comparerActe2 ignore la feuille du gisement', 'tools/grandeurs.mjs',
    'if (gi !== null && gm !== null) for', 'if (false) for', ECRAN],
  ['W1', 'grandeurs : le stock de P sans la provision', 'tools/grandeurs.mjs',
    '* monde.phi[1][i] + monde.provision[1][i];', '* monde.phi[1][i];', ECRAN],
  ['W2', 'grandeurs : ι du Phage sur les cases cachées aussi', 'tools/grandeurs.mjs',
    'if (org.revele[i] !== 0 && proprio[i] !== 0) iota[i] = monde.iota[i];', 'if (proprio[i] !== 0) iota[i] = monde.iota[i];', ECRAN],
  // (W3, « N de la colonie pris au reste du gisement », ôtée : mutation équivalente, 0 échec sur 4 ; le reste d'un
  // gisement est recompté comme la somme de sa réserve, la même valeur que N (sol.js, ajouterReserve : « écrit la somme
  // dans fiche.reste »))
  ['W4', 'grandeurs : le bit d\'attente du tissu oublié', 'tools/grandeurs.mjs',
    'tissus[i] = c !== 255 && c !== t ? t | TI_ATTENTE : t;', 'tissus[i] = t;', ECRAN],
  ['L1', 'GRANDEURS_AFFICHEES : la ligne du Phage sans chemin', 'src/interface/grandeurs-affichees.js',
    "chemin: 'acte2.phage.iota', lot: 'I3b'", "chemin: null, lot: 'I3b'", ['tests/observer-acte2.test.mjs']],
  // paire C : jouerJ2
  ['J1', 'notion de vouer prise à « citerne » quelle que soit la carte', 'src/interface/automates/ecran.js',
    "    : c.type === 'vouer' && typeof c.carte === 'string' ? c.carte\n", '', AUTO],
  ['J2', 'le Soin gardé sous la notion appel', 'src/interface/automates/ecran.js',
    "      : c.type === 'appeler' && c.typeAppel === 'soin' ? 'soin' : notionDe(c.type));", '      : notionDe(c.type));', AUTO],
  ['J3', 'vouer : la première carte du site, quel que soit son nom', 'src/interface/automates/ecran.js',
    's.cartes.findIndex(c => NOMS_CARTES[c] === d.carte)', '(s.cartes.length > 0 ? 0 : -1)', AUTO],
  ['J4', '[Passer] remplacé par [Prendre]', 'src/interface/automates/ecran.js',
    "if (d.passer === true) return bouton('passer');", "if (d.passer === true) return bouton('prendre');", AUTO],
  ['J5', 'le cas fermer et ouvrir ôté', 'src/interface/automates/ecran.js',
    "case 'fermer': case 'ouvrir': {", "case 'fermerX': case 'ouvrirX': {", AUTO],
  ['J6', 'le Soin joué comme un Appel ordinaire', 'src/interface/automates/ecran.js',
    "if (d.typeAppel === 'soin') {", "if (false) {", AUTO],
  ['J7', 'le Soin sans site : le premier site, non le plus proche', 'src/interface/automates/ecran.js',
    'if (e < dm) { dm = e; m = s; }', 'if (m === null) { dm = e; m = s; }', AUTO],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-i3b.mjs <copie> [--json] [--seules=X1,A1,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-i3b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
