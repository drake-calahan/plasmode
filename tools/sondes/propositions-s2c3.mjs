// Sonde des propositions de l'écran (tâche S1-2c3 ; décisions 161 h et 168 e du cahier du J3 ; docs/v2/s1/lot-s1-2c3.md ; sa fumée :
// tests/sondes-s2c3.test.mjs) : quand paraissent-elles dans une partie jouée, combien de temps, sur quoi, et combien coûte une lecture ?
//   node tools/sondes/propositions-s2c3.mjs [--lieux detour,dedale,contact,lampe] [--graines 1-5] [--joueurs ecran,neuf] [--duree <tics>] [--json]
//     `ecran` : la politique d'écran du lieu (partieEcranJ2), dont les gestes ne gardent rien d'ouvert ; `neuf` : les parties du joueur neuf
//     rejouées de ses ordres (Premier contact, graines 13 et 14 : tests/donnees/neuf-d-contact-*.json). Le joueur est supposé au repos :
//     c'est la borne haute, une visée ou une feuille les retarde. Pour chacune : `id`, le tic où elle paraît, `s`, ses secondes à l'écran,
//     [x, y] ce qu'elle désigne. Au résumé : combien par partie, et le prix d'une lecture (ms, sous charge).
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { creerPropositions, PROPOSITIONS, PAS_PROPOSITION } from '../../src/interface/propositions.js';
import { rejouerNeuf, lecteurDuMonde } from '../../tests/aides/rejeu-neuf.mjs';

const REPOS = Object.freeze({ jusquici: null });
/** Suit une partie, vue par vue : `{ voir(vue), fin() }`, fin() rend `{ dites, lectures, ms, pire }`. */
export function suivre(notions) {
  const P = creerPropositions({ notions }), dites = [], ctx = { etat: REPOS, rencontre: false, carte: false };
  let lectures = 0, ms = 0, pire = 0, courante = null;
  return {
    voir(vue) {
      const t = vue.tic / 10, t0 = performance.now(), lit = vue.tic % PAS_PROPOSITION === 0;
      P.avancer(t, ctx); P.trame(vue, t, ctx);
      const dt = performance.now() - t0, p = P.proposition();
      if (lit) { lectures++; ms += dt; if (dt > pire) pire = dt; }
      if (p === null) courante = null;
      else if (courante === null || courante.id !== p.id) dites.push(courante = { id: p.id, tic: vue.tic, s: 0, ici: [p.ancre.x, p.ancre.y] });
      if (courante !== null) courante.s = Math.round((vue.tic - courante.tic) / 10 * 10) / 10;
    },
    fin: () => ({ dites, lectures, ms: Math.round(ms / Math.max(1, lectures) * 100) / 100, pire: Math.round(pire * 10) / 10 }),
  };
}
/** Une partie de `lieu` à la graine `graine`, jouée par `joueur`. */
export function propositionsDe(lieu, graine, joueur = 'ecran', { duree = null } = {}) {
  const L = lireLieu(lieu), S = suivre([...L.notions, ...(L.aides ?? [])]);
  if (joueur === 'neuf') { let lire = null; rejouerNeuf(graine, { fin: duree, suivre: m => { lire ??= lecteurDuMonde(m); S.voir(lire()); return true; } }); }
  else partieEcranJ2(lieu, graine, { duree, voir: v => S.voir(v) });
  return { lieu, graine, joueur, ...S.fin() };
}
/** Le résumé : par lieu et par ligne de la table, dans combien de parties elle a paru ; le nombre par partie ; le prix d'une lecture. */
export function resumer(l) {
  const parLieu = {};
  for (const o of l) {
    const r = parLieu[`${o.lieu} ${o.joueur}`] ??= { parties: 0, parPartie: 0, ...Object.fromEntries(PROPOSITIONS.map(p => [p.id, 0])), ms: 0, pire: 0 };
    r.parties++; r.parPartie += o.dites.length; for (const id of new Set(o.dites.map(d => d.id))) r[id]++; r.ms = Math.max(r.ms, o.ms); r.pire = Math.max(r.pire, o.pire);
  }
  for (const r of Object.values(parLieu)) r.parPartie = Math.round(r.parPartie / r.parties * 10) / 10;
  return { resume: true, ...parLieu };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, json = args.includes('--json');
  const [a, b] = opt('graines', '1-5').split('-').map(Number), duree = opt('duree', null), l = [];
  const faire = (...q) => { const o = propositionsDe(...q, { duree: duree === null ? null : Number(duree) }); l.push(o); if (json) console.log(JSON.stringify(o)); };
  for (const j of opt('joueurs', 'ecran,neuf').split(',')) {
    if (j === 'neuf') { for (const g of [13, 14]) faire('contact', g, j); continue; }
    for (const lieu of opt('lieux', 'detour,dedale,contact,lampe').split(',')) for (let g = a; g <= (b ?? a); g++) faire(lieu, g, j);
  }
  console.log(JSON.stringify(resumer(l)));
}
