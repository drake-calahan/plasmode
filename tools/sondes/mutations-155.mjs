// PLASMODE v2 — les mutations des corrections de S1-1 après le joueur neuf (décision 155 ; docs/v2/s1/lot-s1-1.md, « Corrections après
// contre-épreuve »), sur le modèle de mutations-s1e.mjs. Chaque numéro est celui du défaut : D1 un ordre par-dessus un état ouvert,
// D2 le cœur en place, D3 l'offre qui lit le refus, D4 les étiquettes, D5 la part déliée et le trou dit, D6 la Lame, D7 le cercle
// d'Azur, D8 et D9 la fin du Détour, H le remède d'une rupture, N le nom que la page ne déclarait pas.
//
// Usage : node tools/sondes/mutations-155.mjs <copie> [--json] [--seules=D1a,D4c,…]
//         node tools/sondes/mutations-155.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', OF = 'src/interface/offre.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js', VE = 'src/interface/vue-ecran.js';
const IN = 'src/logique/intention.js', CO = 'src/logique/coeur.js', TR = 'src/logique/trame.js', T1 = 'src/interface/textes/acte1.js', TX = 'src/interface/textes/ressenti.js', CA = 'src/interface/carnet.js';
const ordres = ['tests/ordres-155.test.mjs'], coeur = ['tests/coeur-155.test.mjs'], marche = ['tests/coeur-191.test.mjs'], offres = ['tests/offres-155.test.mjs'], etiquettes = ['tests/etiquettes-155.test.mjs'], arrivee = ['tests/arrivee-155.test.mjs'];
const lame = ['tests/lame-155.test.mjs'], cercle = ['tests/cercle-azur-155.test.mjs'], fin = ['tests/fin-detour-155.test.mjs'], mots = ['tests/ressenti-s1.test.mjs'], noms = ['tests/noms-libres-155.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['D1a', 'un flocon touché sous une feuille ne fait que la fermer', CT, 'if (v.nette) appelTouche(v.cible); else dire(mot);', 'dire(mot);', ordres],
  ['D1b', 'un glisser du corps laisse l\'état ouvert', CT, 'consomme = false; if (ouvert()) fermerTout();', 'consomme = false;', ordres],
  ['D1c', 'l\'Appel retenu par la pioche se perd sans un mot', CT, "        else if (consomme && pioche) dire('piocheDabord');\n", '', ordres],   // (S1-2c3 : le relâcher a sa fonction ; avant, la fin de son bloc)
  ['D1d', 'une lecture qui finit sur une cible ne dit rien', CT, "viseeSous(lecture.x, lecture.y) !== null) dire('lecture');", 'viseeSous(lecture.x, lecture.y) !== null) ;', ordres],
  ['D2a', 'le cœur du joueur marche malgré coeurFixe', CO, 'const marche = coeurFixe(monde, org) ? 0 : 1;', 'const marche = 1;', coeur],
  ['D2b', 'le cœur d\'une rivale reste en place aussi', CO, 'return org.id === 1 && monde.etatJ2.lieu.coeurFixe === 1;', 'return monde.etatJ2.lieu.coeurFixe === 1;', coeur],
  ['D2c', 'la trame date une marche qui n\'aura pas lieu', TR, 'coeurIrait(monde, org, coeurs[h]) ? effet : -1, x,', 'effet, x,', coeur],
  ['D2d', 'la page parle d\'un cœur en place comme d\'un cœur qui marche', VE, ' ? FAIM_MUETTE : -1) : null;', ' ? null : null) : null;', coeur],
  // (décision 191) la marche de faim va au bout
  ['D2e', 'la cible de la marche se choisit à chaque pas', CO, 'return garde === 1 ? q : neuve < 0 ? c : neuve;', 'return neuve < 0 ? c : neuve;', marche],
  ['D2f', 'une cible sortie du corps est gardée', CO, '& (q !== c ? 1 : 0) & (corps[q] === corps[c] ? 1 : 0);', '& (q !== c ? 1 : 0);', marche],
  ['D2g', 'une cible atteinte est gardée', CO, '& (q !== c ? 1 : 0) & (corps[q] === corps[c] ? 1 : 0);', '& (t >= 0 ? 1 : 0) & (corps[q] === corps[c] ? 1 : 0);', marche],
  ['D2h', 'une rivale garde sa cible aussi', CO, 'const garde = (org.id === 1 ? 1 : 0) & ', 'const garde = ', marche],
  ['D2i', 'la flèche montre le chemin du nouveau milieu', CO, 'const cible = cibleFaim(monde, org, H), voisin', 'const cible = cibleMigration(monde, org, monde.corps[c], c), voisin', marche],
  ['D2j', 'une marche est promise dans un corps qui n\'absorbe plus', CO, '& (neuve >= 0 ? 1 : 0) & (q', '& (q', marche],
  ['D3a', '[Poussée] offerte sans lire le refus', HU, 'COMMANDES.pousser, refusPoussee(vue, feuille.numero, seuilPoussee)', 'COMMANDES.pousser, 0', offres],
  ['D3b', '[D\'abord] offerte sur une épingle qui n\'attire rien', OF, 'if (b < 0 || !attire(vue, b)) return JAMAIS;\n  if (relierPlein(vue, b)) return REFUS_ECRAN.plein;\n  let n', 'if (b < 0) return JAMAIS;\n  if (relierPlein(vue, b)) return REFUS_ECRAN.plein;\n  let n', offres],   // (motif refondu, décision 163 e ; forme d'avant : « return b < 0 || !attire(vue, b) ? JAMAIS : 0; »)
  ['D3c', 'la cause d\'un bouton grisé n\'est pas écrite', HU, 'if (causes.length > 0) base.pourquoi = [...base.pourquoi, ...causes];', '', offres],
  ['D3d', '[Trancher] offerte sans veine sous la puce', HU, 'vue.structures[r * ST_LARGEUR + ST_Y]) !== null) decisions', 'vue.structures[r * ST_LARGEUR + ST_Y]) !== undefined) decisions', offres],
  ['D3e', '[Rétracter] au numéro que deux structures portent', OF, 'return n > 1 ? PREFIXES_STRUCTURE[t] + numero : numero;', 'return numero;', offres],
  ['D4a', 'une étiquette par cellule mordue', RE, 'export const DISTANCE_COMBAT = 8;', 'export const DISTANCE_COMBAT = 0;', etiquettes],
  ['D4b', 'le bandeau d\'Azur sur une épingle', LE, 'for (let k = 0; k < s.epingles.length; k++) { const o = s.epingles[k]; if (azurCoupe', 'for (let k = 0; k < 0; k++) { const o = s.epingles[k]; if (azurCoupe', etiquettes],
  ['D4c', 'le bandeau d\'Azur sur un flocon', LE, 'if (azurCoupe(E, o.x - r, o.y - r, o.x + r, o.y + r)) return true;', '', etiquettes],
  ['D4d', 'le bandeau d\'Azur sur le combat', LE, 'if (azurCoupe(E, x0, y0, p.x + d, p.y + d)) return true;', '', etiquettes],
  ['D4e', 'les mots du ressenti sur un flocon', RE, 'for (let k = 0; k < EVITES.n; k++) if (coupe(o, t, k) && !(propre', 'for (let k = 0; k < 0; k++) if (coupe(o, t, k) && !(propre', etiquettes],
  ['D5a', 'une part déliée vaut le corps du joueur', IN, 'return org.id === 1 && monde.etatJ2.lieu.pousseChoisie === 1 ? 0 : 1;', 'return 1;', arrivee],
  ['D5b', 'une épingle atteinte ne dit pas le trou qui reste', RE, 'type === EVENEMENTS.intentionAtteinte && a2 === JOUEUR) trou(vue, a3);', 'type === EVENEMENTS.intentionAtteinte && a2 === JOUEUR) ;', arrivee],
  ['D5c', 'un trou comblé reste dit', RE, 'if (o === null) L.splice(k, 1); else', 'if (o !== null)', arrivee],
  ['D6a', 'la coupe hors du territoire n\'est pas refusée au tracé', OF, 'return pasEncorePrise(vue, c) || RAISONS.horsTerritoire;', 'return 0;', lame],   // (motif revu, S1-2e : la portée de la Lame se lit au champ 53)
  ['D6b', 'le trait refusé reste plein', CT, 'return c === null || auCompte(refusCoupe(vue, c), c) === 0; }', 'return true; }', lame],
  ['D6c', 'un mur ne ferme plus la diagonale', 'src/logique/coupe.js', ' || mur[ca] || mur[cb]) continue;', ') continue;', [...lame, 'tests/coupe-etrangere.test.mjs']],   // (motif revu, S1-2e : l'écran n'a plus sa copie de la mesure, la règle seule la fait ; S1-2d, 189 e : elle lit les voisines)
  ['D6d', 'un mur se traverse', 'src/logique/coupe.js', ' || mur[j]) continue;', ') continue;', [...lame, 'tests/coupe-etrangere.test.mjs']],   // (motif revu, S1-2e et S1-2d : de même)
  ['D7a', 'dans le cercle d\'Azur, entre ses fils, un Appel', CT, '=> azurToile !== null && !azurToile.repere && Math', '=> false && Math', cercle],   // (D7a à D7c : motifs refondus, décision 163 a, visee.js décide ; forme d'avant : « if (a === null || a.repere || … > a.r) return null; » ; puis 164 a, dansAnneau : « anneau = a !== null && !a.repere && Math »)
  ['D7b', 'le repère d\'une Azur pas encore vue vaut une cellule', CT, '=> azurToile !== null && !azurToile.repere && Math', '=> azurToile !== null && Math', cercle],
  ['D7c', 'un flocon dans le cercle se mord', 'src/interface/visee.js', 'return v === null || v.flocon >= 0 ? null : v.rivale;', 'return v === null ? null : v.rivale;', cercle],   // (164 a ; avant : « if (dedans && … floconSous(vue, w) >= 0)) return null; »)
  ['D8', 'l\'intervention ne compte pas les coups passés', CA, 'return k >= 1 ? k : null; }', 'return k >= 1 ? 3 : null; }', fin],
  ['D9a', 'le décompte de la fin ne se lit pas', HU, 'if (k === PRELEVEMENTS_DETOUR && reste >= 0) {', 'if (false) {', fin],
  ['D9b', 'le flocon perdu, on lit « Reste relié »', HU, 'p.temps = tenu ? RESTE_RELIE(sec) : RELIE_LE(sec);', 'p.temps = RESTE_RELIE(sec);', fin],
  ['H1', 'la ligne « capillaire trop fin » sans remède', TX, '${cause === 1 ? \' Pose un Appel dessus : ton corps le recoud.\' : \'\'}', '', mots],
  ['N1', 'la page emploie un nom jamais déclaré', 'src/jeu/principal.js', 'seuilPoussee: seuilPoussee(lieu),   //', 'seuilPoussee: seuilPoussee(DONNEES),   //', noms],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-155.mjs <copie> [--json] [--seules=D1a,D4c,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-155 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
