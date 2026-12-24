// PLASMODE v2 — les mutations de la visée mesurée là où c'est dessiné (décision 157 a) et du toucher sur ce qui est déjà appelé
// (157 b), du recousage d'un toucher (157 d), de la faim dite vraie (157 e) de la Lame qui lit tout le trait (157 g) et de l'Appel noté (157 h ;
// docs/v2/s1/lot-s1-1.md), sur le modèle de mutations-155.mjs.
//
// Usage : node tools/sondes/mutations-157.mjs <copie> [--json] [--seules=V1,T2,…]
//         node tools/sondes/mutations-157.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SE = 'src/interface/selection.js', CT = 'src/interface/controle.js', CA = 'src/interface/camera.js', VE = 'src/interface/vue-ecran.js', CO = 'src/logique/coeur.js', LE = 'src/interface/lentilles.js', TX = 'src/interface/textes/eveil.js', LO = 'src/logique/coupe.js', OF = 'src/interface/offre.js';
const HU = 'src/interface/hud.js', noter = ['tests/ordres-155.test.mjs', 'tests/controle.test.mjs'];
const viser = ['tests/viser-dessin-157.test.mjs'], ordres = ['tests/ordres-155.test.mjs', 'tests/viser-dessin-157.test.mjs'], recoudre = ['tests/recoudre-157.test.mjs'], faim = ['tests/coeur-155.test.mjs', 'tests/lentilles.test.mjs'], lame = ['tests/coupe-etrangere.test.mjs'], lameEcran = ['tests/lame-155.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['V1', 'l\'écart se mesure dans la maille (forme d\'avant)', SE, 'if (vise !== null && vise.versAffiche !== null)', 'if (false)', viser],
  ['V2', 'la tête de l\'épingle n\'est pas grossie dans la loupe', SE, 'vise !== null && vise.echelle > 0 ? echelle / vise.echelle : 1', '1', viser],
  ['V3', 'le cercle dessiné d\'un flocon n\'attire que par l\'aimant', SE, 'if (dessine !== null) return dessine;', '', viser],
  ['V4', 'le toucher simple ne passe pas le point affiché', CT, 'const w = pointVise(camera, sx, sy), sel = choisir(vue, w, camera.echelle, aimant());\n    // (153 e)', 'const w = versMonde(camera, sx, sy), sel = choisir(vue, w, camera.echelle, aimant());\n    // (153 e)', viser],
  ['T1', 'toucher un flocon déjà appelé pose un second Appel', CT, "if (!c || c.typeAppel !== 'gisement') { appel(c); return; }", 'appel(c); return;', viser],
  ['T2', 'un Appel qui part déjà est doublé sans un mot', CT, "{ dire('dejaAppele'); return; }", '{ }', viser],
  ['T3', 'une Morsure plantée sur le flocon compte pour un Appel', CT, '!APPELS_FLOCON.includes(E[b + EP_TYPE]) || ', '', viser],
  ['T4', 'une feuille ouverte, toucher une autre épingle ne fait que fermer', CT, 'if (c.numero !== numero) ouvrirFeuille(c, [c]); return;', 'return;', ordres],
  ['T5', 'toucher l\'épingle de la feuille ouverte la rouvre', CT, 'if (c.numero !== numero) ouvrirFeuille(c, [c]); return;', 'ouvrirFeuille(c, [c]); return;', ordres],
  ['R1', 'l\'Appel qui recoud va sous le doigt, pas sur le bord qui fait face', VE, 'if (libre === 1) return origine.get(c) ?? c; continue;', 'if (libre === 1) return i; continue;', recoudre],
  ['R2', 'toucher deux fois la part détachée pose deux Appels', CT, '(u, v) => bordARecoudre(vue, v * W + u) >= 0', '() => false', recoudre],
  ['R3', 'le trou étroit entre deux bras n\'attire pas le toucher', CT, 'if (t === null || Math.hypot', 'if (true || Math.hypot', recoudre],
  ['R4', 'toucher une part détachée ouvre la feuille de sa structure', CT, 'if (vue.delieN >= 1 && sel.gisement < 0', 'if (false && sel.gisement < 0', recoudre],
  ['F1', 'une marche se date alors que le cœur est à sa cible', CO, '&& cibleMigration(monde, org, monde.corps[c], c) !== c;', ';', faim],
  ['F2', 'l\'alerte se dit sur un corps qui gagne', VE, '? FAIM_MUETTE : -1) : null;', '? -1 : -1) : null;', faim],
  ['F3', 'le cœur qui va partir est dit en marche, sans délai', VE, 'T[b + EC_ETAT] >= 3 && C[c + CO_CIBLE_X] >= 0 ? 0', 'T[b + EC_ETAT] >= 3 ? 0', faim],
  ['F4', 'la feuille dit « Cœur affamé » sur un corps qui gagne', TX, 'faim >= 3 && !(rnd(surplus) > 0) ? ETIQUETTES', 'faim >= 3 ? ETIQUETTES', faim],
  ['F5', 'la flèche ne nomme plus où va le cœur', LE, ': trouvee ? TEXTE_FAIM_VERS : TEXTE_FAIM;', ': TEXTE_FAIM;', faim],
  ['L1', 'la commande ne lit que le premier bout du trait', LO, 's <= n; s += pas) {', 's <= 0; s += pas) {', lame],
  ['L2', 'l\'écran ne lit que le premier bout du trait', OF, 's <= n; s += pas) if (pointChezToi', 's <= 0; s += pas) if (pointChezToi', lameEcran],
  ['L3', 'la règle du trait entier vaut aussi dans un lieu d\'avant la pousse choisie', LO, 'const tout = o === 1 && monde.etatJ2.lieu.pousseChoisie === 1,', 'const tout = true,', lame],
  ['H1', 'la question propose l\'épingle déjà levée', HU, 'if (numero === VIDE || levee(attendus, E[b + EP_X], E[b + EP_Y])) continue;', 'if (numero === VIDE) continue;', noter],
  ['H2', 'toucher l\'épingle levée répond à la question et perd l\'Appel', CT, 'if (c && c.genre === \'epingle\' && enLevee(c.numero)) { question = q; return; }', '', noter],
  ['H3', 'l\'Appel noté ne part jamais', CT, 'if (libres() > 0) { soumettre({ type: \'appeler\', ...c }); enVol++; compte.appels++; }\n      else if', 'if', noter],
  ['H4', 'le même jeton est promis à deux Appels', CT, 'let n = -appelsDus.length - (morsureDue !== null ? 1 : 0);', 'let n = 0;', noter],
  ['H5', 'l\'épingle levée ne compte pas pour un jeton qui revient', CT, 'for (const a of attendus) if (a.genre === \'lever\') n++;', '', noter],
  ['H6', 'l\'Appel noté s\'abandonne sans un mot', CT, 'dire(\'appelAbandonne\');', ';', noter],
  ['H7', 'la feuille d\'une épingle levée ne se ferme plus', CT, 'if (feuille && feuille.leve && feuille.genre === \'epingle\' && (', 'if (false && (', noter],
  ['H8', 'la ligne d\'état ne dit pas l\'Appel noté', CT, ': appelsDus.length > 0 ? { cle: \'appelDu\' } : null', ': null', noter],
  ['H9', '[Lever] deux fois sur la même épingle', CT, 'feuille.leve || enLevee(feuille.numero)) return false;', 'feuille.leve) return false;', noter],
  ['H10', 'une Morsure demandée après [Lever] ouvre la question', CT, 'if (aRevenir() > 0) { feuille = null;', 'if (false) { feuille = null;', noter],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-157.mjs <copie> [--json] [--seules=V1,T2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-157 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
