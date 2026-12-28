// PLASMODE v2 : décision 254 (b) 3 du cahier du J3 (§ 0.136), lot T2b-20, la seconde passe : la fiche qui s'ouvre est-elle celle de ce que le doigt touche ? Les mêmes touchers que bras-254.mjs, sur les mêmes
// cellules : ton corps relié à ton cœur, la carte entière à l'écran, aux trois tailles de téléphone, à `ecart` px près. Pour chacun :
// - la cellule visée, et celle qui est sous le doigt (à 4 px près, une voisine, ou le sol) ;
// - ce qui répond, et si l'objet de la fiche porte la cellule : une forme, par son empreinte (champ 4) ; un bras, par les cellules que [Rétracter] rendrait, ou, s'il ne se rétracte pas, à une cellule de celle
//   de sa fiche ; ton cœur, à RAYON_COEUR pas de lui ; le reste (une épingle, une rivale) ne porte pas ton corps ;
// - et, si la fiche offre [Rétracter], les cellules que cet ordre rend, lues dans la règle (rendre.js, branche.js) sur la partie même : la cellule touchée en est-elle ?
//   node tools/sondes/bon-bras-254.mjs [--avant <dossier du dépôt d'avant>] [--lieu contact] [--plans assaut,vivres] [--graines 4471-4474] [--ecarts 0,4] [--pas 200] [--par 6] [--fin 6000]     une ligne JSON par partie
//   node tools/sondes/bon-bras-254.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import * as ici from './doigt-236.mjs';
import { TELEPHONES, estQuoi, pasDe } from './bras-254.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { brancheRendre } from '../../src/logique/rendre.js';
import { brancheMorte as morteRegle, brancheVive as viveRegle } from '../../src/logique/branche.js';
import { RAYON_COEUR, brancheMorte, brancheVive } from '../../src/interface/branche.js';
import { ligneStructure } from '../../src/interface/selection.js';
import { pointVise } from '../../src/interface/camera.js';
import { CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, JOUEUR } from '../../src/interface/lecteur-trame.js';

const melange = g => { let a = g >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };   // la suite de bras-254.mjs
/** La fiche `f` porte-t-elle la cellule i de ton corps ? `pas` : pasDe. */
export function porte(vue, f, i, pas) {
  const x = i % vue.W, y = (i - x) / vue.W;
  if (f.genre === 'structure') return vue.structure[i] === ligneStructure(vue, f.numero, f.t) + 1;
  if (f.genre === 'coeur') return pas[i] >= 0 && pas[i] <= RAYON_COEUR;
  if (f.genre !== 'branche') return false;
  const c = brancheMorte(vue, f.x, f.y) ?? brancheVive(vue, f.x, f.y).cellules;
  return c === null ? Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= 1 : c.includes(i);
}
/** À combien de cellules de la cellule i est la plus proche des cellules `R` (en pas de roi). */
const ecartDe = (vue, i, R) => { const x = i % vue.W, y = (i - x) / vue.W; let d = Infinity; for (const j of R) { const u = j % vue.W; d = Math.min(d, Math.max(Math.abs(u - x), Math.abs((j - u) / vue.W - y))); } return d; };
/** À combien de cellules de ton cœur le plus proche est la cellule i (en pas de roi). */
const coeurLoin = (vue, i) => { const C = []; for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR; if (vue.coeurs[b + CO_X] >= 0) C.push(vue.coeurs[b + CO_Y] * vue.W + vue.coeurs[b + CO_X]); } return ecartDe(vue, i, C); };
const SORTIE = new Int32Array(1 << 16);
/** Les cellules que l'ordre `c` rendrait, par la règle ; null si elle le refuse. Rien ne change dans la partie. */
export function rendues(monde, c) {
  if (c.structure !== undefined) { const n = brancheRendre(monde, JOUEUR, { structure: c.structure, x: c.x, y: c.y }, SORTIE); return n < 0 ? null : new Set(SORTIE.subarray(0, n)); }
  const org = monde.organismes[JOUEUR], i = c.y * monde.L + c.x, n = morteRegle(monde, org, i) || viveRegle(monde, org, i); return n === 0 ? null : new Set(monde.travail.branche.cellules.subarray(0, n));
}
/** Un toucher qui vise la cellule i, à `ecart` px près : { dit, doigt, fiche, bonne, sienne, acte }, voir l'en-tête ; `S` : le module doigt-236.mjs dont vient la main. */
export function toucherBras(vue, monde, lieu, taille, ecart, i, pas, depart = 0, S = ici) {
  const x = i % vue.W, m = S.main(vue, lieu, taille, ecart, depart), q = m.vise(x, (i - x) / vue.W), w = pointVise(m.camera, q.x, q.y), d = Math.floor(w.y) * vue.W + Math.floor(w.x); m.toucherEcran(q);
  const e = m.ctl.etat(), f = m.soumis.length > 0 || e.question ? null : e.feuille, doigt = vue.proprio[d] === JOUEUR && pas[d] >= 0 ? d : -1;
  const r = { dit: m.soumis.length > 0 || e.question ? 'ordre' : f ? f.genre : e.loupe ? 'loupe' : 'mot', doigt, structure: vue.structure[i], fiche: null, bonne: null, sous: null, rendue: null, renduSous: null };
  if (f === null) return r;
  r.fiche = f.genre === 'structure' ? [f.genre, f.t] : [f.genre]; if (f.genre === 'structure') { const k = ligneStructure(vue, f.numero, f.t) + 1, F = []; for (let j = 0; j < vue.N; j++) if (vue.structure[j] === k) F.push(j); r.forme = ecartDe(vue, i, F); } r.bonne = porte(vue, f, i, pas); r.sous = doigt < 0 ? null : porte(vue, f, doigt, pas);
  if ((f.genre !== 'structure' && f.genre !== 'branche') || m.ctl.bouton('retracter') !== true) return r;
  const c = m.lances.at(-1), R = c?.type === 'rendre' ? rendues(monde, c) : null; if (R === null) return { ...r, rendue: 'refus', renduSous: 'refus' };
  r.rendue = R.has(i); r.renduSous = doigt < 0 ? null : R.has(doigt); if (!r.rendue) r.loin = ecartDe(vue, i, R); return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 200, par = 6, ecarts = [0], avant = null, tailles = TELEPHONES } = {}) {
  const c = {}, alea = melange(graine), cas = [], versions = [['apres', ici], ...(avant === null ? [] : [['avant', avant]])]; let monde = null;
  const plus = (q, k) => { q[k] = (q[k] ?? 0) + 1; };
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), suivre: P => { monde = mondeDe(P); }, voir: vue => {
    if (vue.tic % pas !== 7) return; const P = pasDe(vue), corps = []; for (let i = 0; i < vue.N; i++) if (P[i] > 0) corps.push(i);
    for (let k = 0; k < par && corps.length > 0; k++) {
      const i = corps[Math.floor(alea() * corps.length)], est = estQuoi(vue, i, P);
      for (const t of tailles) for (const ecart of ecarts) for (const [v, S] of versions) {
        const r = toucherBras(vue, monde, lieu, t, ecart, i, P, k, S), q = c[`${v} ${est} ${ecart}`] ??= { n: 0 }; q.n++; plus(q, `dit ${r.dit}`);
        if (r.doigt >= 0) plus(q, 'doigt'); if (r.fiche === null) continue; const g = r.fiche[0], sienne = r.structure === 0 ? 'sans forme' : 'forme';
        plus(q, `fiche ${g}`); if (g === 'coeur' && !r.bonne) { plus(q, `coeur a ${Math.min(12, coeurLoin(vue, i))}`); plus(q, `coeur ${t[0]} a ${Math.min(12, coeurLoin(vue, i))}`); } if (g === 'structure' && !r.bonne) plus(q, `forme a ${Math.min(12, r.forme)}`); if (!r.bonne) plus(q, `autre ${g} ${sienne}`); if (r.sous !== null) { plus(q, `sous ${g}`); if (!r.sous) plus(q, `sous autre ${g}`); }
        if (g === 'structure' && !r.bonne && r.rendue === null) plus(q, 'muette structure'); if (r.rendue !== null) { plus(q, 'apercu'); if (r.rendue === 'refus') plus(q, 'apercu refus'); else { if (!r.rendue) { plus(q, `apercu sans ${g}`); plus(q, `apercu a ${Math.min(r.loin, 9)} ${g}`); } if (r.renduSous !== null) { plus(q, 'apercu sous'); if (!r.renduSous) plus(q, `apercu sous sans ${g}`); } } }
        if ((g === 'structure' || g === 'branche') && (!r.bonne || r.rendue === false) && cas.length < 30) cas.push([v, vue.tic, t[0], ecart, i % vue.W, Math.floor(i / vue.W), est, r.structure, ...r.fiche, r.bonne, r.rendue]);
      }
    }
  } });
  return { lieu, plan, graine, compte: c, cas };
}
export function resumer(lignes) {
  const r = {}; for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const [v, , e] = k.split(' '); for (const cle of [k, `${v} tout ${e}`, `${v} ${p.lieu} ${e}`]) { const c = r[cle] ??= {}; for (const [d, n] of Object.entries(q)) c[d] = (c[d] ?? 0) + n; } }
  return Object.fromEntries(Object.entries(r).sort());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; };
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) console.log(`${k} px (${q.n}) : ${Object.entries(q).filter(([d]) => d !== 'n').sort().map(([d, n]) => `${d} ${n}`).join(' ; ')}`);
  else {
    const avant = A.includes('--avant') ? await import(pathToFileURL(resolve(lire('avant', '.'), 'tools/sondes/doigt-236.mjs')).href) : null, [a, b = a] = lire('graines', '4471').split('-').map(Number);
    const lieu = lire('lieu', 'contact');
    for (const plan of lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null]) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, avant, fin: +lire('fin', '6000'), pas: +lire('pas', '200'), par: +lire('par', '6'), ecarts: lire('ecarts', '0').split(',').map(Number) })));
  }
}
