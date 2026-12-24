// PLASMODE v2 — les mutations du lot R3 du J3 (le Lichen ; lot-r3.md), versées au dépôt par les décisions 78 (f) et 86 (j)
// du cahier du J3, sur le modèle de tools/sondes/mutations-r2.mjs. La partie 2 § 6.1 nomme pour R3 « Morsure du Lichen
// gardée » (L1) ; L2 à L17 portent chacune sur une autre règle livrée : le sucre de lumière (seuil de biomasse, apport,
// réserve, une fois par tic), Épargner sans calcul et jamais Dévorer, la garde du gué (Pacte, jeton à la décision et à
// l'échéance, départage, seuil de veine, une fois par pouls, sans acceptation), le pouls de 120 tics et le chargeur des
// lieux (lumière, gué). L18 à L21 viennent des corrections de contre-r3 (mutations C2, C5, C7 et défaut M1 de la
// contre-épreuve) : la garde avant le sort, la notion coupe lue à la décision, la case du télégraphe arrondie dans la
// trame, et la commande couper qui ne doit jamais atteindre la coupe du gué ; L10 et L14 suivent l'entrée propre
// couperDuGue (formes d'avant : « { c.gue = false; continue; } » et « if (c.gue !== true && !acceptee(…)) »). L22 à L28
// viennent du lot R34b (décision 107 du cahier) : la garde du gué sans seuil absolu de la décision 104 (a) (seuil de
// coupe 0,25·Dmax, coupe ou entaille, la seule arête visée), le jeton gardé de 104 (b) et le refus d'une lumière
// valeur10 > 10 de 104 (g) ; L12 y est refondue sur la zone du gué (son ancien motif, le seuil de la veine, n'existe plus).
//
// Usage : node tools/sondes/mutations-r3.mjs <copie> [--json] [--seules=L1,L2,…]
//         node tools/sondes/mutations-r3.mjs <dépôt> --verifier [--json]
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

const LICHEN = 'src/logique/rivales/lichen.js', RIVALE = 'src/logique/rivales/rivale.js', CHARGER = 'src/logique/lieux/charger.js';
const R3 = ['tests/lichen.test.mjs'];
const MUTATIONS = [
  ['L1', 'Morsure du Lichen gardée (partie 2 § 6.1)', RIVALE,
    "libre && !estLichen(org) && notionOuverte(monde, 'morsure')", "libre && notionOuverte(monde, 'morsure')", R3],
  ['L2', 'le sucre sans seuil de biomasse', LICHEN, 'if (mi < SUCRE.mMin || !(l > 0)) continue;', 'if (!(l > 0)) continue;', R3],
  ['L3', "le sucre n'est pas apporté", LICHEN, '    monde.apporte[0] += total;\n', '', R3],
  ['L4', 'le sucre dans le stock mobile', LICHEN, 'prov = monde.provision[0]', 'prov = monde.phi[0]', R3],
  ['L5', 'le sucre deux fois par tic', 'src/logique/regles.js', '  sucreDeLumiere(monde);\n', '  sucreDeLumiere(monde); sucreDeLumiere(monde);\n', R3],
  ['L6', 'Épargner calculé (la formule du sort pour le Lichen)', RIVALE,
    "  if (estLichen(org)) { sortie[0] = 0; sortie[1] = 0; sortie[2] = 0; return 'epargner'; }\n", '', R3],
  ['L7', 'Dévorer remplace Épargner fermé pour le Lichen', RIVALE,
    "m !== null && !estLichen(org) ? acteOuvert(monde, 'devorer')", "m !== null ? acteOuvert(monde, 'devorer')", R3],
  ['L8', 'la garde du gué sous Pacte', RIVALE, 'if (sousPacte(monde, o) || ', 'if (', R3],
  ['L9', 'la garde sans jeton libre à la décision', RIVALE, 'sousPacte(monde, o) || jetonDans(org, LIBRE) < 0 || ', 'sousPacte(monde, o) || ', R3],
  // (motif refondu à la décision 162 f : l'échéance vit dans jouer(), « continue » y est « return »)
  ['L10', "sans jeton à l'échéance, le refus est publié", RIVALE,
    "      if (jetonDans(org, LIBRE) < 0 || !notionOuverte(monde, 'coupe')) return;\n", '', R3],
  ['L11', 'le départage par indice inversé', LICHEN, '(d === bd && e < best)', '(d === bd && e > best)', R3],
  // (refondue au lot R34b : la décision 104 a retire le seuil absolu de la veine ; forme d'avant : « 'la veine sans seuil
  // de calibre', LICHEN, 'D[e] < seuil) continue;' → 'D[e] < 0) continue;' »)
  ['L12', 'la zone du gué sans bord (la veine prise partout sur la maille)', LICHEN, 'export const RAYON_GUE = 4;', 'export const RAYON_GUE = 1e9;', R3],
  ['L13', 'la garde à chaque décision, et non une fois par pouls', RIVALE,
    'monde.tic % per !== PHASE_RIVALES) return false;', 'monde.tic % 10 !== PHASE_RIVALES) return false;', R3],
  ['L14', 'la coupe du gué soumise à l\'acceptation', 'src/logique/coupe.js',
    'if (!regleDuLieu && !acceptee(monde, T, org, c))', 'if (!acceptee(monde, T, org, c))', R3],
  ['L15', 'le Lichen bat toutes les 60 tics', 'src/logique/rivales/carmin.js', 'const per = DONNEES_RIVALES.lichen.periode;', 'const per = 60;', R3],
  ['L16', 'le chargeur ne pose pas la lumière', CHARGER, '  if (d.lumiere !== undefined) poserLumiereLieu(monde, d.lumiere);\n', '', R3],
  ['L17', 'le chargeur ne pose pas le gué', CHARGER, '  if (d.gue !== undefined) L.gue = { x: d.gue.x, y: d.gue.y };\n', '', R3],
  // corrections de contre-r3 (docs/v2/j3/contre-r3.md) : les mutations C2, C5, C7 de la contre-épreuve, et M1
  ['L18', "le sort d'un cœur à merci passe avant la garde du gué (C2 de contre-r3)", RIVALE,
    '  if (gardeDuGue(monde, o, org, T, ch)) return;', '  if (merciDe(monde, o, 1) === null && gardeDuGue(monde, o, org, T, ch)) return;', R3],
  ['L19', 'la garde ne lit pas la notion coupe à la décision (C5 de contre-r3)', RIVALE,
    "jetonDans(org, LIBRE) < 0 || !notionOuverte(monde, 'coupe') || enAttente", 'jetonDans(org, LIBRE) < 0 || enAttente', R3],
  ['L20', 'la trame lit la case du télégraphe sans arrondi (C7 de contre-r3)', 'src/logique/trame.js',
    'revele[Math.floor(t.y) * W + Math.floor(t.x)] !== 1', 'revele[t.y * W + t.x] !== 1', R3],
  ['L21', 'la commande couper atteint la coupe du gué par un champ gue (M1 de contre-r3)', 'src/logique/coupe.js',
    'export function couperEtranger(monde, c) { coupeEtrangere(monde, c, false); }',
    'export function couperEtranger(monde, c) { coupeEtrangere(monde, c, c.gue === true); }', R3],
  // lot R34b (décision 107) : la garde du gué de la décision 104 (a) et (b), et le chargeur de la décision 104 (g)
  ['L22', 'la garde coupe au seuil de 0,5·Dmax et non 0,25 (décision 104 a)', LICHEN, 'export const SEUIL_COUPE_GUE = 0.25;', 'export const SEUIL_COUPE_GUE = 0.5;', R3],
  ['L23', 'coupe et entaille inversées : entaille si D ≥ 0,25·Dmax, coupe sinon (décision 104 a)', RIVALE,
    '? ACTE_GUE : ACTE_GUE_ENTAILLE;', '? ACTE_GUE_ENTAILLE : ACTE_GUE;', R3],
  ['L24', "la coupe du gué garde l'entaille du J2 (arêtes de D ≥ 0,5·Dmax croisées ; décision 104 a)", 'src/logique/coupe.js',
    '  if (regleDuLieu) {', '  if (false) {', R3],
  ['L25', "l'entaille du gué entaille encore une arête déjà entaillée (décision 104 a)", 'src/logique/coupe.js',
    'ent[eGue] === 0 && 0.5 < tStar', '0.5 < tStar', R3],
  ['L26', 'le Lichen ne réserve aucun jeton au gué (décision 104 b)', RIVALE, 'jetonsDisponibles(org) > 1', 'jetonsDisponibles(org) > 0', R3],
  ['L27', 'la réserve du gué ne compte pas les télégraphes en attente (décision 104 b)', RIVALE,
    'g === G.coupeEtrangere) n--;', 'g === G.coupeEtrangere) n -= 0;', R3],
  ['L28', 'le chargeur accepte une lumière valeur10 > 10 (décision 104 g)', CHARGER,
    'if (z.valeur10 > 10)', 'if (z.valeur10 > 1e9)', ['tests/lieux-acte2.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-r3.mjs <copie> [--json] [--seules=L1,L2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-r3 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
