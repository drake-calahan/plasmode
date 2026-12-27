// PLASMODE v2 — les mutations du lot T2b-15 (décisions 237 et 238 d du cahier du J3, § 0.119 et 0.120 ; docs/v2/s1/lot-t2b-15.md), sur le modèle de mutations-t2b13.mjs.
// C : la croix d'un corps coupé suit sa part, porte « Bras coupé », et se touche ; L : un bras lent ; J : les sondes qui les jugent.
// Relevé : docs/v2/s1/releves/t2b15-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b15.mjs <copie> [--json] [--seules=C1,L2,…]
//         node tools/sondes/mutations-t2b15.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SI = 'src/interface/signes.js', RE = 'src/interface/ressenti.js', CX = 'src/interface/croix-coupe.js', RO = 'src/interface/route.js', NO = 'src/interface/noms-carte.js', CT = 'src/interface/controle.js', AR = 'src/interface/arret.js';
const TR = 'src/interface/textes/ressenti.js', TS = 'src/interface/textes/signes.js', HU = 'src/interface/hud.js';
const croix = ['tests/croix-237.test.mjs'], lent = ['tests/lent-237.test.mjs'];

const MUTATIONS = [
  ['C1', 'la croix d\'une rupture ne suit pas sa part', RE, 'dit: ligneRupture(cause, souche, reste), t0: t, soi: true, coupe: true', 'dit: ligneRupture(cause, souche, reste), t0: t, soi: true', croix],
  ['C2', 'celle d\'un passage fermé non plus', RE, 'texte: passageFerme(souche), dit, t0: t, soi: true, coupe: true', 'texte: passageFerme(souche), dit, t0: t, soi: true', croix],
  ['C3', 'aucune croix ne suit la sienne', RE, ' suivreCroix(vue, modele.ruptures);', '', croix],
  ['C4', 'une croix qui ne dit pas une coupe part aussi', CX, 'if (o.coupe !== true) continue;', '', croix],
  ['C5', 'la part se cherche toujours autour de la croix', CX, 'o.part ?? autour(vue, o.x, o.y)', 'autour(vue, o.x, o.y)', croix],
  ['C6', 'une part est toute part détachée', CX, 'for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) L.push(v * W + u);', 'for (let c = 0; c < W * H; c++) L.push(c);', croix],
  ['C7', 'seule la cellule de la croix compte à sa naissance', CX, 'for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++)', 'for (let v = y; v <= y; v++) for (let u = x; u <= x; u++)', croix],
  ['C8', 'sa grosseur est le nombre de ses cellules, additionné d\'un tic à l\'autre', CX, ' o.masse = 0;\n', ' o.masse ??= 0;\n', croix],
  ['C9', 'une part qui vit d\'un second cœur est reliée', RO, 'debut = corpsRelieDans(vue, t, false)', 'debut = corpsRelieDans(vue, t, true)', croix],
  ['C10', 'une part ne se répand pas : ses seules cellules gardées', RO, ' n = repandre(vue, t, n, n + 1); }\n  return t.corps.slice(debut, n);', ' n++; }\n  return t.corps.slice(debut, n);', croix],
  ['C11', 'la croix d\'une rupture ne garde pas sa place', SI, 'const q = s.ressenti.croix[k]; reserves.ajouter(q.x, q.y, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e); }   // (237 b)', 'const q = s.ressenti.croix[k]; }   // (237 b)', croix],
  ['C12', 'une flèche naît sur une croix', SI, 'touche(o, x, y, panneaux) || surCroix(x, y, l, l)) return false; const R', 'touche(o, x, y, panneaux)) return false; const R', croix],
  ['C13', 'une flèche attend sa seconde sur une croix qui naît', SI, ' && !surCroix(x, y, o.l, o.h) && Math.hypot', ' && Math.hypot', croix],
  ['C14', 'l\'épingle bleue se pose sur une croix', SI, 'if (o.montree && surCroix(o.x, o.y, o.l, o.h)) o.montree = false; ', '', croix],
  ['C15', 'une croix se touche moins loin que son dessin', SI, 'Math.abs(x - R[4 * k]) < (l + R[4 * k + 2]) / 2 && Math.abs(y - R[4 * k + 1]) < (h + R[4 * k + 3]) / 2) return true; return false; }', 'Math.abs(x - R[4 * k]) < R[4 * k + 2] / 2 && Math.abs(y - R[4 * k + 1]) < R[4 * k + 3] / 2) return true; return false; }', croix],
  ['C16', 'la croix d\'une rupture n\'a pas de mot', SI, 'porteuse = c; if (c !== null) ecrireCoupe(', 'porteuse = c; if (c !== null && false) ecrireCoupe(', croix],
  ['C17', 'elle a son mot même quand un Appel porte le sien', SI, 'q.coupe.x, q.coupe.y); return; }\n    const X', 'q.coupe.x, q.coupe.y); }\n    const X', croix],
  ['C18', 'une croix qui ne dit pas une coupe porte « Bras coupé »', SI, 'const o = X[k]; if (o.coupe !== true) continue; ecran(', 'const o = X[k]; ecran(', croix],
  ['C19', 'le mot va à la première croix, non à la plus grosse part', SI, 'if (c === null || n > gros) { gros = n; c = o; } }\n    porteuse', 'if (c === null) { gros = n; c = o; } }\n    porteuse', croix],
  ['C20', 'le mot passe à l\'autre pour une cellule', SI, 'o.masse * (o === porteuse ? AVANCE_BRAS : 1)', 'o.masse', croix],
  ['C21', 'le mot d\'une rupture n\'a pas de phrase', SI, 'q.x === o.wx && q.y === o.wy) return q.dit; } return null; }   // (238 d)', 'q.x === o.wx && q.y === o.wy) return null; } return null; }   // (238 d)', croix],
  ['C22', 'le mot d\'une rupture se touche comme celui d\'un Appel', SI, 'o.genre === \'brasCoupe\' && o.numero < 0 ? \'rupture\' : o.genre', 'o.genre', croix],
  ['C23', 'toucher le mot n\'ouvre pas la feuille de la rupture', CT, 'if (m !== null && m.e.genre === \'rupture\') {', 'if (m !== null && false) {', croix],
  ['C24', 'le nom d\'une structure se pose sur la croix d\'une rupture', NO, 'X !== null && k < X.length', 'X !== null && false && k < X.length', croix],
  ['L1', 'lent dès une demi-seconde', AR, '(tic - l.t0 >= ARRET_PAS || (p.lent', '(tic - l.t0 >= 5 || (p.lent', lent],
  ['L2', 'lent un tic trop tard', AR, '(tic - l.t0 >= ARRET_PAS || (p.lent', '(tic - l.t0 > ARRET_PAS || (p.lent', lent],
  ['L3', 'il ne l\'est plus à la première cellule', AR, '|| (p.lent && (l.g < LENT_CELLULES', '|| (false && (l.g < LENT_CELLULES', lent],
  ['L4', 'une fois lent, il le reste', AR, 'l.g < LENT_CELLULES || tic', 'true || tic', lent],
  ['L5', 'deux cellules par pouls suffisent', AR, 'export const LENT_CELLULES = 3;', 'export const LENT_CELLULES = 2;', lent],
  ['L6', 'il en faut quatre', AR, 'export const LENT_CELLULES = 3;', 'export const LENT_CELLULES = 4;', lent],
  ['L7', 'une rivale, un mur, une plaie en font un bras lent', AR, 'p.lent = duSucre(p.cause) &&', 'p.lent = p.cause !== null &&', lent],
  ['L8', 'arrivé, il est lent', AR, 'duSucre(p.cause) && S.tete !== 0 && (tic', 'duSucre(p.cause) && (tic', lent],
  ['L9', 'trois cellules d\'un coup n\'en font qu\'une', AR, 'Math.min(LENT_CELLULES, Math.ceil(', 'Math.min(1, Math.ceil(', lent],
  ['L10', 'une cellule de plus sur son flocon ne compte pas', AR, ' / PAS_DROIT) + Math.max(0, tenues - l.tenues));', ' / PAS_DROIT));', lent],
  ['L11', 'le premier tic d\'une épingle compte pour une avance', AR, 'if (!neuve) for (let n = Math.min(', 'for (let n = Math.min(', lent],
  ['L12', 'la goutte d\'un bras lent ne paraît pas', SI, ' : lent(o, a) ? \'goutte\' : null);', ' : null);', lent],
  ['L13', 'derrière une autre épingle, un bras lent porte la pause', SI, ' : lent(o, a) ? \'goutte\' : null);', ' : lent(o, a) ? enFond(causeDe(o)) : null);', lent],
  ['L14', 'le signe d\'un bras lent passe avant celui d\'un bras arrêté', SI, 'bras(0); bras(1); bras(2);', 'bras(0); bras(2); bras(1);', lent],
  ['L15', 'la souris n\'en dit rien', TS, 'fond !== null && fond.lent === true ? PHRASE_LENT : ', '', lent],
  ['L16', 'elle dit déjà le mot fort', TS, 'fond.lent === true ? PHRASE_LENT :', 'fond.lent === true ? phraseArret(fond, tic, souche, enSecondes) :', lent],
  ['L17', 'sa feuille n\'en dit rien', HU, 'if (peu !== undefined) base.pourquoi = [phraseLent(', 'if (false) base.pourquoi = [phraseLent(', lent],
  ['L18', 'sa feuille ne dit pas quoi faire', HU, 'phraseLent(peu.cause === \'dabord\' ? peu.rang : 0,', 'phraseLent(0,', lent],
  ['L19', 'elle nomme [D\'abord] sans le bouton', HU, 'decisions.some(x => x.nom === \'dabord\' && !x.inactif)), ...base.pourquoi];\n      else', 'true), ...base.pourquoi];\n      else', lent],
  ['L20', 'elle dit deux fois qu\'une autre passe d\'abord', HU, 'cause?.cause === \'dabord\' || peu?.cause === \'dabord\' ? null', 'cause?.cause === \'dabord\' ? null', lent],
  ['L21', 'le mot fort venu, la feuille garde le faible', HU, 'const peu = arret === undefined && !court ?', 'const peu = !court ?', lent],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b15.mjs <copie> [--json] [--seules=C1,L2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b15 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
