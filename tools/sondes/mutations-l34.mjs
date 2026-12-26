// PLASMODE v2 — les mutations du lot L3, tâche 4 du J3 (lot-l3-4.md : Carmin, politique écran, LU, J3-81, J3-90, J3-100 ;
// décision 144 d), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3 : chaque mutation dont le rapport
// cite le résultat, sur le modèle de mutations-l24.mjs.
//
// Usage : node tools/sondes/mutations-l34.mjs <copie> [--json] [--seules=L1,V2,…]
//         node tools/sondes/mutations-l34.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Une mutation à la fois : son motif, unique dans son fichier, est remplacé ; les essais nommés tournent (node
//   --test, dans la copie ; --test-name-pattern restreint le fichier à ses essais) ; le fichier est rendu à son texte
//   d'avant. Rend, par mutation, le nombre d'essais et d'échecs, et `prise` (au moins un essai nommé en échec, juger-
//   mutation.mjs). --verifier : sans rien changer, compte chaque motif dans son fichier (1 attendu) et dit si le texte
//   muté se lit ; code 1 si un motif manque ou se répète. Code 1 aussi si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const PC = 'src/interface/automates/politique-carmin.js', PE = 'src/interface/automates/politiques-ecran.js';
const VO = 'src/interface/automates/vue-observee.js', PG = 'src/jeu/page.js', EJ = 'src/interface/ecran-j2.js';
const essai = (motif, fichier) => [`--test-name-pattern=${motif}`, fichier];
const T_LU = essai('J3-81 \\(b\\), carmin|J3-90, Carmin|L3-4', 'tests/donnees-lus.test.mjs');
const T_L34 = essai('L3-4', 'tests/donnees-lus.test.mjs');
const T_VO = essai('vue observée\\), Carmin', 'tests/donnees-lus.test.mjs');
const T_OMBRE = essai('J3-90, Carmin', 'tests/donnees-lus.test.mjs');
const T_FR = essai('livré ou non', 'tests/frontiere.test.mjs');
const T_VE = essai('L3-4', 'tests/verifier-ecran.test.mjs');
const T_144 = essai('144', 'tests/page-acte2.test.mjs');
const T_144E = essai('144', 'tests/ecran-j2.test.mjs');
// (corrections après contre-épreuve, contre-l3-4.md) l'essai de l'option cran 0 (m2) et les deux essais J3-90 de Carmin (M1)
const T_CRAN0 = essai('option cran 0', 'tests/donnees-lus.test.mjs');
const T_D2 = essai('J3-90, Carmin', 'tests/donnees-lus.test.mjs');
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // J3-81 (b) : LU et les commandes émises
  ['L1', 'LU de Carmin sans les sites (champ 41)', PC, "  Object.freeze({ champ: 41, nom: 'sitesOrgane', colonnes: Object.freeze(['SG_PISTE', 'SG_X', 'SG_Y', 'SG_VOCATION', 'SG_ETAT', 'SG_CARTES']) }),\n", '', T_LU],
  ['L2', 'LU de Carmin : un champ faux (la pioche au champ 31)', PC, "champ: 30, nom: 'pioche'", "champ: 31, nom: 'pioche'", T_LU],
  ['C1', 'COMMANDES_CARMIN sans la Morsure', PC, "'pousser', 'mordre', 'rendre'", "'pousser', 'rendre'", T_L34],
  ['E1', 'Carmin ôté de LIEUX_ECRAN_ACTE2', PE, "Object.freeze(['dedale', 'carmin'])", "Object.freeze(['dedale'])", [...T_L34, ...T_FR]],
  // la vue observée (champs 41, 38, 24) et la note des crans décidés
  ['V1', 'vue observée sans les sites', VO, 'for (const s of o.acte2?.sites ?? []) {', 'for (const s of []) {', [...T_VO]],
  ['V2', 'vue observée : le cran de la feuille ignoré', VO, 'if (fg && Number.isInteger(fg.numero) && fg.cran >= 0) crans.set(fg.numero, fg.cran);', 'void fg;', T_VO],
  ['V3', 'noterRetenue sans effet', VO, 'function noterRetenue(gisement, cran) { crans.set(gisement, cran); }', 'function noterRetenue(gisement, cran) { void gisement; void cran; }', [...T_VO]],
  ['V4', 'vue observée : le genre des épingles des rivales perdu', VO, 'IA[b + IA_GENRE] = GENRES_INTENTION[e.genre] ?? 0;', 'IA[b + IA_GENRE] = 0;', T_VO],
  ['N1', 'la politique écran ne note plus les Retenues décidées', PE, "for (let k = 0; k < n; k++) if (sortie[k].type === 'retenue') vo.noterRetenue(sortie[k].gisement, sortie[k].cran);", 'void vo;', T_OMBRE],
  // J3-100 : la politique dans l'outil, le geste de la Retenue
  ['P1', 'la politique écran de Carmin ôtée de POLITIQUES_ECRAN_ACTE2', 'tools/verifier-ecran.mjs', "  carmin: () => { const p = creerPolitiqueEcran('carmin'); return (o, sortie) => p.decider(o, sortie); },\n", '', T_VE],
  ['G1', 'le geste de la Retenue ôté de jouerJ2', 'src/interface/automates/ecran.js', '        return bouton(nom);\n', '        return false && bouton(nom);\n', T_VE],
  // J3-81 (a) : la frontière
  ['F1', 'politique-carmin.js importe la logique', PC, "} from '../lecteur-trame.js';\nimport { decide, jetonsLibres", "} from '../lecteur-trame.js';\nimport { CRAN_DEPART } from '../../logique/retenue.js';\nimport { decide, jetonsLibres", T_FR],
  // décision 144 (d) : la séance et l'écran
  ['S1', '[Continuer] après La lampe sans Carmin livré', PG, "const boutons = suivantLivre(LIEUX_ACTE_I.length) ? ['continuer', 'rejouerActe'] : ['rejouerActe'];", "const boutons = !!lieux[LIEUX_CAMPAGNE[LIEUX_ACTE_I.length]] ? ['continuer', 'rejouerActe'] : ['rejouerActe'];", T_144],
  ['S2', '[Continuer] après La lampe dès qu\'un lieu de l\'acte II est livré (un rang sauté)', PG, 'suivantLivre(LIEUX_ACTE_I.length) ?', 'livres.length > 0 ?', T_144],
  ['S3', 'la carte « à suivre » ôtée', PG, 'const aSuivre = victoire && !suite && c.rang !== seul;', 'const aSuivre = false;', T_144],
  ['S4', 'la carte « à suivre » au Dédale joué seul', PG, 'const aSuivre = victoire && !suite && c.rang !== seul;', 'const aSuivre = victoire && !suite;', T_144],
  ['A1', '[Continuer] jamais montré sur la carte « Fin de l\'acte I »', EJ, "if (Array.isArray(carte.boutons) && carte.boutons.includes('continuer')) bouton(null, 'continuer', boutons, ETIQUETTES.continuer, () => A.continuer());", 'void ETIQUETTES;', T_144E],
  // (corrections après contre-épreuve, contre-l3-4.md) m2 : la valeur du cran noté (X4 de la contre-épreuve) ; M1 :
  // l'exception D2 (LU_HORS_ECRAN) et la condition de la ligne `retenue` de la table
  ['N2', 'la politique écran note toujours le cran 1, quel que soit le cran décidé', PE, 'vo.noterRetenue(sortie[k].gisement, sortie[k].cran);', 'vo.noterRetenue(sortie[k].gisement, 1);', T_CRAN0],
  ['H1', 'LU_HORS_ECRAN vide (le champ 38 lu hors de l\'écran sans être nommé)', PC, "  Object.freeze({ champ: 38, nom: 'retenue', raison:", "  // Object.freeze({ champ: 38, nom: 'retenue', raison:", T_D2],
  ['H2', 'LU_HORS_ECRAN nomme les sites (champ 41) au lieu de la Retenue', PC, "  Object.freeze({ champ: 38, nom: 'retenue', raison:", "  Object.freeze({ champ: 41, nom: 'sitesOrgane', raison:", T_D2],
  ['R1', 'la ligne `retenue` de la table montrée sans condition (chemin acte2)', 'src/interface/grandeurs-affichees.js', "condition: 'feuille du gisement', chemin: 'acte2.feuille.gisement'", "condition: 'feuille du gisement', chemin: 'acte2'", T_D2],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-l34.mjs <copie> [--json] [--seules=L1,V2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-l34 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
