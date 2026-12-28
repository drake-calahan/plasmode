// PLASMODE v2 : décision 254 (b) 2 du cahier du J3 (§ 0.136), lot T2b-20 : fermer une fiche n'envoie pas un bras où le joueur n'a rien visé. À des instants de vraies parties, un doigt ouvre une fiche (une épingle à
// toi, ton cœur, le panneau Pouls), puis touche une cellule du disque tirée au sort (la même suite à chaque relevé), aux trois tailles de téléphone, à `ecart` px près. Rien n'est joué : chaque toucher se fait
// sur la trame, par le contrôle de la page. On note ce que fait le second toucher : l'ordre parti ou demandé, et où il va (flocon montré, flocon vide, tache floue, ton corps, sol nu), ou ce qui répond à la place.
//   node tools/sondes/fermer-254.mjs [--avant <dossier du dépôt d'avant>] [--plans assaut] [--graines 4481-4484] [--ecarts 0,8] [--pas 200] [--par 4] [--fin 6000]     une ligne JSON par partie ; `avant` : le contrôle de ce dépôt-là, sur les mêmes trames
//   node tools/sondes/fermer-254.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import * as ici from './doigt-236.mjs';
import { TELEPHONES } from './bras-254.mjs';
import { gisementDe, tacheDe } from '../../src/interface/vue-ecran.js';
import { CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, GI_LARGEUR, GI_RESTE, JOUEUR, PROPRIO_MUR } from '../../src/interface/lecteur-trame.js';

const melange = g => { let a = g >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };   // toujours la même suite
/** Où va l'Appel `c`, parti ou demandé ; pour un autre ordre, son type. */
function vers(vue, c) {
  if (c.type !== undefined && c.type !== 'appeler') return c.type; const i = c.y * vue.W + c.x, g = gisementDe(vue, i);
  return g >= 0 ? (vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0 ? 'flocon' : 'flocon vide') : tacheDe(vue, i) >= 0 ? 'tache' : vue.proprio[i] === JOUEUR ? 'corps' : 'sol';
}
const OUVRIR = Object.freeze({
  epingle: (m, vue) => { for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (vue.epingles[b + EP_NUMERO] > 0) { m.toucher(vue.epingles[b + EP_X], vue.epingles[b + EP_Y]); return; } } },
  coeur: (m, vue) => m.toucher(vue.coeurs[CO_X], vue.coeurs[CO_Y]),
  pouls: m => { m.ctl.bouton('pouls'); },
});
/** La fiche `quoi` ouverte, puis un toucher sur (x, y) : ce qu'il fait, ou null si rien ne s'est ouvert. `S` : le module doigt-236.mjs dont vient la main. */
export function fermer(vue, lieu, taille, ecart, quoi, x, y, depart = 0, S = ici) {
  const m = S.main(vue, lieu, taille, 0, depart); OUVRIR[quoi](m, vue); if (m.ctl.etat().feuille === null || m.soumis.length > 0) return null;
  const a = 2.4 * (depart + 1), q = m.vise(x, y); m.toucherEcran({ x: q.x + ecart * Math.cos(a), y: q.y + ecart * Math.sin(a) }); const e = m.ctl.etat();
  return m.soumis.length > 0 ? `ordre ${vers(vue, m.soumis[0])}` : e.question ? `question ${vers(vue, e.question)}` : e.feuille ? 'feuille' : e.loupe ? 'loupe' : e.message?.cle ?? 'fermée';
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 200, par = 4, ecarts = [0], avant = null } = {}) {
  const c = {}, alea = melange(graine), versions = [['apres', ici], ...(avant === null ? [] : [['avant', avant]])];
  partieEcranJ2(lieu, graine, { duree: fin, decider: joueurDePlan(plan), voir: vue => {
    if (vue.tic % pas !== 9 || vue.coeurs[CO_X] < 0) return;
    for (let k = 0; k < par; k++) {
      let i = -1; for (let n = 0; n < 200; n++) { const j = Math.floor(alea() * vue.N); if (vue.proprio[j] !== PROPRIO_MUR) { i = j; break; } } if (i < 0) continue; const x = i % vue.W, y = (i - x) / vue.W;
      for (const quoi of Object.keys(OUVRIR)) for (const t of TELEPHONES) for (const ecart of ecarts) for (const [v, S] of versions) { const r = fermer(vue, lieu, t, ecart, quoi, x, y, k, S); if (r === null) continue; const q = c[`${v} ${quoi} ${ecart}`] ??= { n: 0, dit: {} }; q.n++; q.dit[r] = (q.dit[r] ?? 0) + 1; }
    }
  } });
  return { lieu, plan, graine, compte: c };
}
export function resumer(lignes) {
  const r = {}; for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const c = r[k] ??= { n: 0, dit: {} }; c.n += q.n; for (const [d, n] of Object.entries(q.dit)) c.dit[d] = (c.dit[d] ?? 0) + n; }
  return Object.fromEntries(Object.entries(r).sort());
}
/** Les touchers d'un compte `{ n, dit }` qui envoient ou demandent un Appel hors d'un flocon montré. */
export const nonVises = q => Object.entries(q.dit).filter(([d]) => /^(ordre|question) (flocon vide|tache|corps|sol)$/.test(d)).reduce((s, [, n]) => s + n, 0);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; };
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) console.log(`${k} px (${q.n}), non visés ${nonVises(q)} : ${Object.entries(q.dit).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${n}`).join(' ; ')}`);
  else {
    const avant = A.includes('--avant') ? await import(pathToFileURL(resolve(lire('avant', '.'), 'tools/sondes/doigt-236.mjs')).href) : null, [a, b = a] = lire('graines', '4481').split('-').map(Number);
    for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { avant, fin: +lire('fin', '6000'), pas: +lire('pas', '200'), par: +lire('par', '4'), ecarts: lire('ecarts', '0').split(',').map(Number) })));
  }
}
