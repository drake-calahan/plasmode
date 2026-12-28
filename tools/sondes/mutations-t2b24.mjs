// PLASMODE v2 — les mutations du lot T2b-24, « le bon bras » (la suite de la décision 254 b 3 du cahier du J3 ; docs/v2/s1/lot-t2b-20.md, § 15), sur le modèle de mutations-t2b20.mjs.
// F : quelles formes sont sous le doigt (dispute.js). E : ce qu'une forme emporte (branche.js). L : qui le demande, au toucher, à l'appui long et dans la loupe (controle.js).
// H : une bulle étroite compte ses lignes comme la page (hud.js).
// Relevé : docs/v2/s1/releves/t2b24-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b24.mjs <copie> [--json] [--seules=F1,F2…]
//         node tools/sondes/mutations-t2b24.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const DI = 'src/interface/dispute.js', BR = 'src/interface/branche.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', bulle = ['tests/bulle-lignes-t2b24.test.mjs'], bon = ['tests/bon-bras-t2b24.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // F : une forme est sous le doigt à 4 px, ou à une cellule ; plus loin, l'aimant seul la tient
  ['F1', 'une forme à l\'aimant est sous le doigt, comme avant', DI, 'C.filter(c => c.distance <= 1 || c.distance * echelle <= DESSUS)', 'C', bon],
  ['F2', 'une forme tout contre la cellule touchée ne compte plus', DI, 'c.distance <= 1 || c.distance * echelle', 'c.distance * echelle', bon],
  ['F3', 'une forme à 4 px ne compte plus, carte très petite', DI, 'c.distance <= 1 || c.distance * echelle <= DESSUS', 'c.distance <= 1', bon],
  ['F4', 'le doigt sur une forme passe par la loupe', DI, "  if (dessus.length > 0) return { candidats: viser ? [...dessus, ...pres.filter(c => c.distance > 0)] : pres, loupe: false };\n", '', bon],
  ['F5', 'à la souris, la première forme répond, et non celle sous le pointeur', DI, 'viser ? [...dessus, ...pres.filter(c => c.distance > 0)] : pres', 'pres', bon],
  ['F6', 'la loupe ne demande jamais', DI, 'loupe: pres.length > 0 && siennes.length === 0', 'loupe: false', bon],
  ['F7', 'la loupe demande aussi quand la forme emporte la cellule', DI, 'pres.length > 0 && siennes.length === 0', 'pres.length > 0', bon],
  ['F8', 'la loupe demande sans forme sous le doigt', DI, 'loupe: pres.length > 0 && siennes', 'loupe: siennes', bon],
  ['F9', 'à la souris, une forme d\'à côté répond aussi quand elle n\'emporte pas la cellule', DI, 'viser ? { candidats: siennes, loupe: false }', 'viser ? { candidats: pres, loupe: false }', bon],
  ['F10', 'à la souris, la loupe demande aussi', DI, 'return viser ? { candidats: siennes, loupe: false } : {', 'return {', bon],
  ['F11', 'à la souris, la cellule répond même quand la forme l\'emporte', DI, 'viser ? { candidats: siennes, loupe: false }', 'viser ? { candidats: [], loupe: false }', bon],
  // E : ce qu'une forme emporte avec elle
  ['E1', 'une forme qui porte ton cœur, touchée contre lui, se rend', BR, '  if (porte && !part.loin) return false;', '  ', bon],
  ['E2', 'une forme se rend des deux côtés de ton cœur', BR, 'reste = cellules.some(j => vu[j] === 0 && (pas[j] === 0 || pas[j] > RAYON_COEUR));', 'reste = false;', bon],
  ['E3', 'une forme n\'emporte que ses propres cellules', BR, 'return pas[i] >= 0 && vu[i] === 0;', 'return boule[i] === 1;', bon],
  ['E4', 'une forme emporte aussi une part détachée', BR, 'return pas[i] >= 0 && vu[i] === 0;', 'return vu[i] === 0;', bon],
  ['E5', 'une forme emporte tout ce qui est de son côté', BR, 'if (!reste || vu[j] === 1) boule[j] = 1;\n', 'if (!reste || vu[j] === 1) boule[j] = 1;\n  if (part.loin) return vu[i] === 1;\n', bon],
  ['E6', 'une forme sans cellule à elle arrête le toucher sur une erreur', BR, "  if (part === null) return false;   // toutes ses cellules", '  // toutes ses cellules', bon],
  // L : qui le demande
  ['L11', 'la fiche d\'un bras n\'a pas de puces', CT, 'ouvrirBras(m, w, enPuces(sel, tout, w))', 'ouvrirBras(m, w)', bon],
  ['L12', 'dans la loupe non plus', CT, 'Math.floor(w.x), w, selection.candidats, echelle);', 'Math.floor(w.x), w, [], echelle);', bon],
  ['L14', 'sur le sol, la fiche d\'une forme perd la puce d\'Azur', CT, 'effet(() => ouvrirSous(sx, sy, w, sel, tout))', 'effet(() => ouvrirSous(sx, sy, w, sel))', bon],
  ['L13', 'la puce d\'une forme oublie de quel côté était le doigt', CT, ' if (C.length > 0) garderSol(w, echelle);', '', bon],
  ['L1', 'au toucher, une forme à l\'aimant passe avant ton bras, comme avant', CT, 'return lireFormes(sx, sy, w, sel, tout) ?? (', 'return (', bon],
  ['L2', 'l\'appui long ouvre le bras aussi, et plus la forme', CT, "    if (!sel.candidats.some(c => c.genre === 'structure' || c.genre === 'epingleRivale')) return false;", "    const e = lireFormes(sx, sy, w, sel, sel); if (e !== null) { e.faire(); return true; }\n    if (!sel.candidats.some(c => c.genre === 'structure' || c.genre === 'epingleRivale')) return false;", bon],
  ['L3', 'dans la loupe, la forme d\'à côté répond pour la cellule touchée', CT, " && brasSous(w, echelle, selection)) ouvrirBras", " && false) ouvrirBras", bon],
  ['L4', 'dans la loupe, une part détachée compte pour un bras', CT, "const m = celluleDuBras(w, 0); return m >= 0 && relireBras(vue, m % vue.W, Math.floor(m / vue.W)).refus !== 'part' && ", 'const m = celluleDuBras(w, 0); return m >= 0 && ', bon],
  ['L5', 'la croix passe par la loupe', CT, "m, genre === 'croix' ? true : undefined)", 'm)', bon],
  ['L6', 'un flocon à l\'aimant rend le doigt à une forme plus loin', CT, 'const m = brasPres(w, true);', 'const m = brasPres(w);', bon],
  ['L7', 'une part détachée compte pour un bras', CT, ".refus !== 'part' ? m : -1; }", ".refus !== 'x' ? m : -1; }", bon],
  ['L8', 'une épingle à l\'aimant cède aussi à ton bras', CT, "sel.candidats.length === 0 || !sel.candidats.every(", "sel.candidats.length === 0 || !sel.candidats.some(", bon],
  ['L9', 'sans forme sous le doigt, rien ne s\'ouvre', CT, 'if (q.candidats.length === 0) return effet(() => ouvrirBras(m, w, enPuces(sel, tout, w)));', 'if (q.candidats.length === 0) return effet(() => {});', bon],
  ['L10', 'une forme à l\'aimant seul n\'est plus en puce', CT, 'ouvrirSous(sx, sy, w, { ...sel, candidats: q.candidats }, tout);', 'ouvrirSous(sx, sy, w, { ...sel, candidats: q.candidats }, { ...sel, candidats: q.candidats });', bon],
  ['L15', 'dans la loupe, la cellule touchée se lit comme sur la carte : un flocon montré y appelle', CT, 'ouvrirBras(Math.floor(w.y) * vue.W + Math.floor(w.x), w, selection.candidats, echelle);', 'lireSol(w, echelle).faire();', bon],
  ['L16', 'dans la loupe, le sol gardé pour les puces se lit à l\'échelle de la carte', CT, 'if (C.length > 0) garderSol(w, echelle);', 'if (C.length > 0) garderSol(w, camera.echelle);', bon],
  // H : les lignes d'une bulle étroite
  ['H1', 'les signes seulement, comme avant : une ligne de moins', HU, ", lignesDeMots(texte || '', Math.max(1, l - 40 * e) / (6.8 * e)))", ')', bulle],
  ['H2', 'la place de la croix n\'est pas ôtée', HU, 'Math.max(1, l - 40 * e) / (6.8 * e)', 'Math.max(1, l - 24 * e) / (6.8 * e)', bulle],
  ['H3', 'les mots se coupent', HU, 'if (x > 0 && x + 1 + mot > n) { lignes++; x = mot; }', 'if (x > n) { lignes++; x -= n; }', bulle],
  ['H4', 'un signe garde sa largeur quand l\'écran grossit', HU, '/ (6.8 * e)', '/ 6.8', bulle],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b24.mjs <copie> [--json] [--seules=F1,F2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b24 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
