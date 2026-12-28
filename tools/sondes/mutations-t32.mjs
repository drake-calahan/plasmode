// PLASMODE v2 — les mutations du lot T3-2 (décision 242 b ; docs/v2/s1/lot-t3-2.md), sur le modèle de mutations-t31.mjs.
// B : un bras rendu par sa structure part par le bout ; P : la cellule touchée et son côté du cœur, dans la règle ; F : l'aperçu ; E : la cellule touchée à l'écran ; H : la feuille et ses phrases.
// Relevé : docs/v2/s1/releves/t32-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t32.mjs <copie> [--json] [--seules=B1,E2,…]
//         node tools/sondes/mutations-t32.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RE = 'src/logique/rendre.js', CR = 'src/logique/croissance.js', BR = 'src/logique/branche.js', FA = 'src/jeu/fantome.js', BE = 'src/interface/branche.js', CL = 'src/interface/controle.js', HU = 'src/interface/hud.js', TX = 'src/interface/textes/ordres.js',
  bout = ['tests/rendre-bout-t32.test.mjs'], ecran = ['tests/rendre-ecran-t32.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // B : par le bout
  ['B1', 'rang 1 partout, comme avant : le bras fond partout à la fois', RE, 'rendue[i] = pas[i] < 0 ? 1 : Math.min(RANG_MAX, pas[i] - fourche + 1);', 'rendue[i] = 1;', bout],
  ['B2', 'les pas d\'une autre recherche', RE, 'pas = cellule ? monde.travail.branche.pas : pasDuCoeur(monde, org);', 'pas = monde.travail.branche.pas;', bout],
  ['B3', 'il part par la racine', RE, 'Math.min(RANG_MAX, pas[i] - fourche + 1)', 'Math.max(1, 200 - pas[i] + fourche)', bout],
  ['B4', 'les rangs comptent depuis le cœur, pas depuis la fourche', RE, 'pas[i] - fourche + 1)', 'pas[i] + 1)', bout],
  ['B5', 'à rang égal, elles meurent ensemble', CR, ' | ((rendue[j] === r) & ouverte(monde, i, d) & seule));', ');', bout],
  ['B6', 'à rang égal, sans appui, elles s\'attendent pour toujours', CR, 'seule = appui & (1 - basse(', 'seule = (1 - basse(', bout],
  ['B7', 'un pas fermé compte pour un appui', CR, '(rendue[j] < r) & ouverte(monde, i, d); }', '(rendue[j] < r); }', bout],
  ['B8', 'l\'aperçu promet le sucre d\'une part coupée du cœur', RE, 'if (dansBranche(marque[i]) !== 1 || monde.tDelie[i] >= 0) continue;', 'if (dansBranche(marque[i]) !== 1) continue;', bout],
  // P : la cellule touchée, dans la règle
  ['P1', 'la règle ignore la cellule touchée', RE, 'const cote = s === null ? null : coteTouche(monde, org, s, c.x, c.y);', 'const cote = null;', bout],
  ['P2', 'la branche estimée ignore la cellule touchée', RE, 'touchee ? structure.structure : structure), cote = s !== null && touchee ? coteTouche(monde, org, s, structure.x, structure.y) : null;', 'touchee ? structure.structure : structure), cote = null;', bout],
  ['P3', 'l\'aperçu ignore la cellule touchée', RE, '  const cote = s !== null && touchee ? coteTouche(monde, org, s, structure.x, structure.y) : null;', '  const cote = null;', bout],
  ['P4', 'une cellule hors de la structure en donne aussi le côté', RE, 'let sienne = false;', 'let sienne = true;', bout],
  ['P5', 'une racine contre le cœur compte pour un autre côté', RE, ' && (pas[j] === 0 || pas[j] > RAYON_COEUR)) return cote;', ') return cote;', bout],
  ['P6', 'une structure qui porte le cœur sans autre côté se refuse', RE, '(pas[j] === 0 || pas[j] > RAYON_COEUR)', 'pas[j] > RAYON_COEUR', bout],
  ['P7', 'un côté commence contre le cœur', BR, 'export const RAYON_COEUR = 2;', 'export const RAYON_COEUR = 0;', ecran],
  ['P8', 'le côté fait le tour par le cœur', BR, 'vu[j] === 0 && pas[j] > RAYON_COEUR && ouvert(', 'vu[j] === 0 && ouvert(', bout],
  ['P9', 'une structure qui porte le cœur se refuse, où qu\'on la touche', RE, 'if (s !== null && cote === null && porteCoeur(monde, org, s))', 'if (s !== null && porteCoeur(monde, org, s))', bout],
  ['P10', 'la branche marquée ne regarde pas le côté', RE, '(cote === null || cote[i] === 1)', 'true', bout],
  // F : l'aperçu
  ['F1', 'l\'aperçu ne dit jamais qu\'un seul côté se rend', FA, 'brancheRendre(src, 1, c.structure, ENTIERE) !== RENDU[0] ? 1 : 0;', 'brancheRendre(src, 1, c.structure, ENTIERE) !== RENDU[0] ? 0 : 0;', ecran],
  ['F2', 'il le dit toujours', FA, 'brancheRendre(src, 1, c.structure, ENTIERE) !== RENDU[0] ? 1 : 0;', '1;', ecran],
  ['F3', 'le champ 45 ne le porte pas', FA, 'a[3] = F.acteX; a[4] = F.acteK2; a[5] = F.acteY; a[7] = F.refus;\n    if (F.gainSu)', 'a[3] = F.acteX; a[5] = F.acteY; a[7] = F.refus;\n    if (F.gainSu)', ecran],
  ['F4', 'l\'aperçu marque la structure entière', FA, 'const n = brancheRendre(m, 1, c, C.file);', 'const n = brancheRendre(m, 1, c.structure, C.file);', ecran],
  ['F5', 'l\'aperçu ne sait pas que le bras mange', RE, 'if (absorbe[i] > 0) mange = 1;', '', ecran],
  ['F6', 'tout bras passe pour un bras qui mange', RE, 'if (absorbe[i] > 0) mange = 1;', 'mange = 1;', ecran],
  // E : la cellule touchée, à l'écran
  ['E1', 'la première cellule de la forme, pas la plus proche du doigt', BE, 'if (d < dm) { dm = d; m = i; }', 'if (m < 0) { dm = d; m = i; }', ecran],
  ['E2', 'touchée contre le cœur, la forme a quand même un côté', BE, 'loin: pas[m] > RAYON_COEUR, ailleurs };', 'loin: true, ailleurs };', ecran],
  ['E3', 'une forme sans rien plus loin en a quand même un', BE, 'dm = Infinity, ailleurs = false;', 'dm = Infinity, ailleurs = true;', ecran],
  ['E4', 'l\'écran compte un pas de trop', BE, 'export const RAYON_COEUR = 2;', 'export const RAYON_COEUR = 3;', ecran],
  ['E5', 'la cellule touchée ne part pas avec la forme', CL, ', ...(part === null ? {} : { x: part.x, y: part.y }) });', ' });', ecran],
  ['E6', 'ton cœur sur la forme refuse encore [Rétracter]', CL, 'if (r < 0 || (coeurDans(r) && part?.loin !== true)) return false;', 'if (r < 0 || coeurDans(r)) return false;', ecran],
  ['E7', 'le doigt n\'est pas gardé', CL, 'doigt = { x: w.x, y: w.y }; poserPart();', 'poserPart();', ecran],
  ['E8', 'ton cœur marche sous la feuille, rien n\'y change', CL, '(feuille.branche ?? null) === null) poserPart();', '(feuille.branche ?? null) === null) ;', ecran],
  // H : la feuille et ses phrases
  ['H1', 'ton cœur sur la forme : pas de [Rétracter], comme avant', HU, 'if (ouverte(\'rendre\') && (!dessus || part?.loin === true)) decisions.push(', 'if (ouverte(\'rendre\') && !dessus) decisions.push(', ecran],
  ['H2', '[Rétracter] offert sur ton cœur, et refusé', HU, 'if (ouverte(\'rendre\') && (!dessus || part?.loin === true)) decisions.push(', 'if (ouverte(\'rendre\')) decisions.push(', ecran],
  ['H3', 'les deux phrases échangées', HU, 'part.loin ? UN_COTE : SUR_TON_COEUR', 'part.loin ? SUR_TON_COEUR : UN_COTE', ecran],
  ['H4', 'où toucher se dit même quand il n\'y a rien plus loin', HU, 'part !== null && (part.loin || part.ailleurs)', 'part !== null', ecran],
  ['H5', 'l\'aperçu ne dit pas le côté', HU, 'R[AA_K1] / 1000, retrait.cote)', "R[AA_K1] / 1000, '')", ecran],   // (motif refondu, T2b-20)
  ['H6', 'la phrase de l\'aperçu l\'oublie', TX, '${COTES[cote]}, ${Math', ', ${Math', ecran],   // (motif refait, décision 257 b : le côté se nomme toujours)
  ['H7', 'les termes du premier pouls reviennent avant ce qui est rendu', HU, '${rentre || `${tete}${termes}`}', '${tete}${termes}${rentre ? `\\n${rentre}` : \'\'}', ecran],
  ['H8', 'l\'aperçu ne prévient pas que le Revenu baissera', HU, '(mange ? `\\n${BRAS_NOURRIT}` : \'\')', '\'\'', ecran],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t32.mjs <copie> [--json] [--seules=B1,E2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t32 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
