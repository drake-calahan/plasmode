// PLASMODE v2 — les mutations du lot T2b-29, « le nom d'une forme se pose à côté de ton corps » (docs/v2/s1/lot-t2b-20.md, § 19 ; décision 274 d), sur le modèle de mutations-t2b27.mjs.
// P : la place (nom-a-cote.js). G : ce que la page demande encore, et le grand écran (hud.js). F : le fil (nom-a-cote.js, lentilles.js).
// Relevé : docs/v2/s1/releves/t2b29-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b29.mjs <copie> [--json] [--seules=A1,C2…]
//         node tools/sondes/mutations-t2b29.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const NC = 'src/interface/nom-a-cote.js', HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', cote = ['tests/nom-a-cote-t2b29.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // P : la place
  ['P1', 'il se pose sur ton corps', NC, 'if (vue.proprio[y * W + x] === JOUEUR && vue.revele[y * W + x] === 1) return 2;', '', cote],
  ['P2', 'une case à toi que tu ne vois pas le gêne', NC, ' && vue.revele[y * W + x] === 1) return 2;', ') return 2;', cote],
  ['P3', 'il se pose sur un flocon', NC, 'if (gisementDe(vue, y * W + x) >= 0) return 1;', ';', cote],
  ['P4', 'il se pose sur une épingle à toi', NC, 'p.y - TETE_EPINGLE - RAYON_TETE < b.y + b.h) return 1; }', 'false) return 1; }', cote],
  ['P5', 'des flocons partout, il se tait', NC, 'faute = true; fx = b.x; fy = b.y;', '', cote],
  ['P6', 'il sort de l\'écran', NC, 'b.x >= 0 && b.y >= 0 && b.x + b.l <= camera.largeurEcran && b.y + b.h <= camera.hauteurEcran', 'true', cote],
  ['P7', 'il ne garde pas sa place', NC, 'if (g !== null) { b.x = o.x + g.dx;', 'if (false) { b.x = o.x + g.dx;', cote],
  ['P8', 'il garde sa place sur ton corps', NC, 'couvre(vue, camera) <= g.gene && bonne(b, q)) return finir(o); }', 'bonne(b, q)) return finir(o); }', cote],
  ['P9', 'il commence par le plus loin', NC, 'for (let e = PRES_NOM; e <= LOIN_NOM; e += PAS_NOM)', 'for (let e = LOIN_NOM; e >= PRES_NOM; e -= PAS_NOM)', cote],
  // G : la page
  ['G1', 'le grand écran change aussi', HU, 'd.e === 1 ? t.cote : null', 't.cote', cote],
  ['G2', 'le téléphone garde la place d\'avant', HU, 'd.e === 1 ? t.cote : null', 'null', cote],
  ['G3', 'deux noms l\'un sur l\'autre', HU, ' && !coupePosees(b, q.liste, q.n) && recouvrement(b, q.etiquettes, q.places, q.liste, q.n) === 0', '', cote],
  ['G4', 'le bouton n\'est pas à sa boîte', HU, 'if (p.place === \'cote\') l = aSaBoite(c, p.boite); else { gauche(c, p); haut(c, p); }', 'if (p.place === \'cote\') l = Math.round(p.boite.l) | 0; gauche(c, p); haut(c, p);', cote],
  ['G5', 'rendu à un grand écran, il garde sa largeur', HU, 'c.style.width = l > 0 ? px(l) : \'\';', 'if (l > 0) c.style.width = px(l);', cote],
  ['G6', 'la boîte du bouton n\'est pas la sienne', HU, 'if (p.place === \'cote\') { const b = p.boite;', 'if (false) { const b = p.boite;', cote],
  ['G7', 'il se pose sur un signe, sur ton cœur ou sur un mot de la carte', HU, '(q.garde === null || q.garde.libre(b, q.actives[q.k].x, q.actives[q.k].y, q.n))', 'true', ['tests/noms-228.test.mjs']],
  // F : le fil
  ['F1', 'pas de fil', LE, 'if (noms) tracerFils(ctx, noms);', '', cote],
  ['F2', 'un fil même collé à sa forme', NC, 'if ((x - q.x) ** 2 + (y - q.y) ** 2 <= PRES_NOM ** 2) continue;', '', cote],
  ['F3', 'le fil va au milieu du nom', NC, 'x = Math.max(b.x, Math.min(b.x + b.l, q.x)), y = Math.max(b.y, Math.min(b.y + b.h, q.y))', 'x = b.x + b.l / 2, y = b.y + b.h / 2', cote],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b29.mjs <copie> [--json] [--seules=S1,S2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b29 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
