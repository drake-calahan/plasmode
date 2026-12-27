// PLASMODE v2 — décision 240 (c) du cahier du J3 (§ 0.122), lot T2b-17 : la loupe s'ouvre quand deux choses sont sous le doigt. Entre quoi et quoi hésite-t-elle, et son premier choix est-il le bon ?
// À des instants de vraies parties, un doigt touche ce que le joueur vise : la tête d'une épingle à lui (`tete`), sa case (`pointe`), son cœur (`coeur`), la carte entière à l'écran, aux trois tailles, à
// `ecart` px près. Rien n'est joué : chaque toucher se fait sur la trame, par le contrôle de la page. On note ce qui répond :
//   juste : la feuille de ce qu'il visait ; loupe : elle s'ouvre, avec ses candidats dans l'ordre, le rang de ce qu'il visait, et ce que donne un second toucher dans la loupe ; autre : la feuille d'autre
//   chose ; sinon ce que la page montre (refus, lecture, rien, ou un ordre parti : « ordre »).
//
//   node tools/sondes/loupe-240.mjs [--plans assaut,trancher,vivres] [--lieu contact] [--graines 501-520] [--ecarts 0,8,12] [--pas 100] [--fin 6000]     une ligne JSON par partie
//   node tools/sondes/loupe-240.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { TAILLES, main } from './doigt-236.mjs';
import { versEcran } from '../../src/interface/camera.js';
import { TETE_EPINGLE, memeCible, tetesDe, tetesNeuves } from '../../src/interface/selection.js';
import { CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, VIDE } from '../../src/interface/lecteur-trame.js';

/** Ce que le joueur peut viser sur cette trame : `{ geste, cible, x, y, haut }` (`haut` : px au-dessus du centre de la case). */
export function vises(vue) {
  const l = [], T = tetesNeuves();
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, numero = vue.epingles[b + EP_NUMERO]; if (numero === VIDE || tetesDe(vue, r, T).route) continue;   // (une Route a ses jalons, plus grands)
    const cible = { genre: 'epingle', numero }, x = vue.epingles[b + EP_X], y = vue.epingles[b + EP_Y]; l.push({ geste: 'tete', cible, x, y, haut: TETE_EPINGLE }, { geste: 'pointe', cible, x, y, haut: 0 });
  }
  for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR; if (vue.coeurs[b + CO_X] >= 0) l.push({ geste: 'coeur', cible: { genre: 'coeur', rang: r }, x: vue.coeurs[b + CO_X], y: vue.coeurs[b + CO_Y], haut: 0 }); }
  return l;
}
/** Un toucher sur `v`, et ce qui répond. `depart` change la suite des erreurs du doigt d'un instant à l'autre. */
export function toucher(vue, lieu, taille, ecart, v, depart = 0) {
  const m = main(vue, lieu, taille, ecart, depart), but = versEcran(m.camera, v.x + 0.5, v.y + 0.5); m.toucher(v.x, v.y, v.haut);
  const dit = e => (m.soumis.length > 0 ? 'ordre' : e.feuille ? (memeCible(e.feuille, v.cible) ? 'juste' : `autre ${e.feuille.genre}`) : e.loupe ? 'loupe' : e.refus?.raison ?? e.message?.cle ?? 'rien'), e = m.ctl.etat(), r = { geste: v.geste, l: taille[0], ecart, dit: dit(e) };
  if (r.dit === 'loupe') {
    // dans la loupe, la carte est `facteur` fois plus grande ; la tête d'une épingle y garde sa taille et sa hauteur
    const l = e.loupe, C = l.candidats, [ex, ey] = m.erreur(); r.entre = C.map(c => c.genre); r.rang = C.findIndex(c => memeCible(c, v.cible));
    m.toucherEcran({ x: l.cx + (but.x - l.x) * l.facteur + ex, y: l.cy + (but.y - l.y) * l.facteur - v.haut + ey }); r.second = dit(m.ctl.etat());
  }
  return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 100, ecarts = [0, 8, 12], tailles = TAILLES } = {}) {
  const c = {}; let k = 0;
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: vue => {
    if (vue.tic % pas !== 5) return; k++;
    for (const t of tailles) for (const e of ecarts) for (const v of vises(vue)) {
      const r = toucher(vue, lieu, t, e, v, k), q = c[`${r.geste} ${r.l} ${r.ecart}`] ??= { n: 0, dit: {}, loupes: {} }; q.n++; q.dit[r.dit] = (q.dit[r.dit] ?? 0) + 1;
      if (r.dit === 'loupe') { const p = q.loupes[r.entre.join('+')] ??= { n: 0, premier: 0, second: 0 }; p.n++; if (r.rang === 0) p.premier++; if (r.second === 'juste') p.second++; }
    }
  } });
  return { lieu, plan, graine, compte: c };
}
export function resumer(lignes) {
  const r = {}; for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const c = r[k] ??= { n: 0, dit: {}, loupes: {} }; c.n += q.n; for (const [d, n] of Object.entries(q.dit)) c.dit[d] = (c.dit[d] ?? 0) + n; for (const [e, o] of Object.entries(q.loupes)) { const s = c.loupes[e] ??= { n: 0, premier: 0, second: 0 }; for (const w of ['n', 'premier', 'second']) s[w] += o[w]; } }
  return Object.fromEntries(Object.entries(r).sort());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; }, pc = (a, b) => `${(100 * a / b).toFixed(1)} %`;
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) {
    console.log(`${k} (${q.n}) : ${Object.entries(q.dit).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${pc(n, q.n)}`).join(', ')}`);
    for (const [e, o] of Object.entries(q.loupes).sort((a, b) => b[1].n - a[1].n).slice(0, 8)) console.log(`    ${e} : ${o.n}, le premier est le bon ${o.premier}, le second toucher ${o.second}`);
  } else {
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '501').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, fin: +lire('fin', '6000'), pas: +lire('pas', '100'), ecarts: lire('ecarts', '0,8,12').split(',').map(Number) })));
  }
}
