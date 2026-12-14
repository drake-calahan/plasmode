// PLASMODE v2 — les mutations du lot E4 du J3 (lot-e4.md), versées au dépôt par les décisions 78 (f) et 86 (j) du cahier
// du J3, sur le modèle de tools/sondes/mutations-e2.mjs. M1 est la mutation nommée par la partie 3 § 6.1 (« E4, maturité
// qui baisse sous Nourrir d'abord ») ; M2 à M12, une par règle livrée : naissance à 300 tics, seuil et plancher de la
// maturité, vocation fermée hors des cartes, refus du vœu (site pas mûr, verrou), activation à 80 %, étiolement à 5
// pouls, perte de la Citerne, Citerne mordue, facteur du Sphincter. Lot E4b : M13 à M21 (décision 98 a, g à j ; Citerne
// fu × 1,2 ; Bouche), sur tests/organes-e4b.test.mjs et tests/organes.test.mjs ; M22 à M26, les mutations C2, C3, C6, C7
// et C8 de contre-e2.md (décision 97 i), sur les essais d'E2.
//
// Usage : node tools/sondes/mutations-e4.mjs <copie> [--json] [--seules=M1,M2,…]
//         node tools/sondes/mutations-e4.mjs <dépôt> --verifier [--json]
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

const E4 = ['tests/organes.test.mjs'], E4B = ['tests/organes-e4b.test.mjs', 'tests/organes.test.mjs'];
const E2 = ['tests/expression-acte2.test.mjs', 'tests/greffes.test.mjs'];
const SITES = 'src/logique/organes/sites-organe.js', VOUER = 'src/logique/organes/vouer.js', EXPR = 'src/logique/evolution/expression.js';
const MUTATIONS = [
  ['M1', 'partie 3 § 6.1 : maturité qui baisse sous Nourrir d\'abord', SITES,
    '  else if ((S[b + S_DRAPEAUX] & DR_SOIN) === 0) m = m > 0 ? m - 1 : 0;', '  else m = m > 0 ? m - 1 : 0;', E4],
  ['M2', 'un site naît à 299 tics de suivi', SITES,
    'if (tic - Pi[b + P_T0] < AGE_SITE ||', 'if (tic - Pi[b + P_T0] < AGE_SITE - 1 ||', E4],
  ['M3', 'la maturité monte au-dessus de 0,5 seulement (0,5 compte pour −1)', SITES,
    'if (meilleur >= SEUIL_MATURITE) m =', 'if (meilleur > SEUIL_MATURITE) m =', E4],
  ['M4', 'la maturité sans plancher 0', SITES,
    'm = m > 0 ? m - 1 : 0;', 'm = m - 1;', E4],
  ['M5', 'une vocation fermée reste éligible (cartes, naissance)', SITES,
    'for (let k = 0; k < l.length; k++) if (ouvertes[l[k]] === 1) vocs[n++] = l[k];', 'for (let k = 0; k < l.length; k++) vocs[n++] = l[k];', E4],
  ['M6', 'vouer sur un site pas mûr accepté', VOUER,
    "  if (S[b + S_ETAT] !== ETATS_SITE.mur) return 'site pas mûr';\n", '', E4],
  ['M7', 'le verrou de 5 pouls après un vœu ôté', VOUER,
    "  if (S[b + S_VERROU] > monde.tic) return 'verrou';\n", '', E4],
  ['M8', 'l\'organe actif à 79 % construit', SITES,
    'construit >= 1000 * PART_ACTIF', 'construit >= 1000 * PART_ACTIF - 10', E4],
  ['M9', 'l\'organe étiolé après 4 pouls sous 0,3', SITES,
    'if (S[b + S_SOUS03] >= POULS_ETIOLE)', 'if (S[b + S_SOUS03] >= POULS_ETIOLE - 1)', E4],
  ['M10', 'la Citerne garde la perte de P de l\'organisme', 'src/logique/organes/organes.js',
    'return k === 1 && monde.travail.organes.citerne[i] === 1 ? PERTE_CITERNE : taux;', 'return taux;', E4],
  ['M11', 'la Citerne mordue ne perd que sa part Δm/m', 'src/logique/contact.js',
    'const fc = PART_MORDUE * ciO[j];', 'const fc = 0;', E4],
  ['M12', 'le facteur du Sphincter ôté du transport', 'src/logique/transport.js',
    '* Math.min(fi, fj), bj = pos[j];', ', bj = pos[j];', E4],
  // lot E4b (décision 98 du cahier du J3) : a, g à j, Citerne fu × 1,2, Bouche
  ['M13', '98 g : le plancher mC 0,8 aussi dans un organe actif sans soin', SITES,
    '      if (soin) pl[i] = 1;', '      pl[i] = 1;', E4B],
  ['M14', '98 h : un organe agit sur toute son empreinte, tissu organe ou non', SITES,
    'const organe = actif && proprio[i] === org.id && typeTissu[i] === ORGANE;', 'const organe = actif && proprio[i] === org.id;', E4B],
  ['M15', '98 i : le facteur du Sphincter ôté des veines', 'src/logique/veines.js',
    'g = D[e] * inverseLongueur[e] * Math.min(fi, fj);', 'g = D[e] * inverseLongueur[e];', E4B],
  ['M16', '98 j : la perte de la Citerne seulement par le point d\'appel', 'src/logique/tissu.js',
    't = O !== undefined && O.nCiterne > 0 ? tauxPerteCiterne(monde, k, i, taux) : taux;', 't = taux;', E4B],
  ['M17', '98 a : ρ_src compte tout le flux entrant comme venu des gisements', 'src/logique/structures/scores.js',
    'deGisement += gis[j] !== 0 ? q : 0;', 'deGisement += q;', E4B],
  ['M18', 'Citerne : fu × 1,2 ôté', SITES,
    'T.nCiterne++; fu[i] = FU_CITERNE; }', 'T.nCiterne++; }', E4B],
  ['M19', 'Bouche : absorption × 1,5 ôtée', 'src/logique/transport.js',
    '        xa *= faO[i];', '', E4B],
  ['M20', 'Bouche : paroi × 0,7 ôtée', 'src/logique/contact.js',
    'const paroi = org.etatJ2.paroi * fpO[j];', 'const paroi = org.etatJ2.paroi;', E4B],
  ['M21', 'Bouche : fu × 1,3 ôté', SITES,
    'fu[i] = FU_BOUCHE; ', '', E4B],
  // décision 97 (i) : les mutations C2, C3, C6, C7 et C8 de contre-e2.md, que les essais neufs d'E4b prennent
  ['M22', '97 i, m1 : l\'exclusion revérifiée avant le contrôle du trésor (C2)', EXPR,
    'if (k >= monde.K || !(H.tresor[k] >= q)) continue;',
    "if (exclue(org, X)) { J.expressionEnAttente = null; refuser(monde, EXPRIMER, o, 'greffe exclue'); continue; } if (k >= monde.K || !(H.tresor[k] >= q)) continue;", E2],
  ['M23', '97 i, m2 : porterAcquis ne pose plus greffeOfferte (C3)', 'src/jeu/partie.js',
    '  if (Number.isInteger(porte.greffeOfferte)) o1.greffeOfferte[0] = porte.greffeOfferte;\n', '', E2],
  ['M24', '97 i, m2 : acquisDuPorte ignore les cases de greffe (C6)', 'src/logique/evolution/acquis.js',
    '  if (greffes) for (let c = 0; c < greffes.length; c++) if (greffes[c] > 0) ou(bitCarte({ greffe: greffes[c] }));\n', '', E2],
  ['M25', '97 i, m3 : offrirGreffe met en attente une greffe déjà portée (C7)', EXPR,
    'if (J.expressionEnAttente !== null || org.greffes[0] === n || org.greffes[1] === n) return;', 'if (J.expressionEnAttente !== null) return;', E2],
  ['M26', '97 i, m4 : le trésor n\'est plus débité au paiement (C8)', EXPR,
    '      H.tresor[k] -= q; monde.brule[k] += q;', '      monde.brule[k] += q;', E2],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-e4.mjs <copie> [--json] [--seules=M1,M2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-e4 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
  const mute = avant.replace(motif, () => remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 160)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
