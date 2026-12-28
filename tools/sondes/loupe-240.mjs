// PLASMODE v2 — décision 240 (c) du cahier du J3 (§ 0.122), lot T2b-17 : la loupe s'ouvre quand deux choses sont sous le doigt. Entre quoi et quoi hésite-t-elle, et son premier choix est-il le bon ?
// À des instants de vraies parties, un doigt touche ce que le joueur vise : la tête d'une épingle à lui (`tete`), sa case (`pointe`), son cœur (`coeur`), la puce d'une de ses structures
// (`structure`) ou de celles d'une autre (`structureAutre`), l'épingle d'une rivale (`epingleRivale`), une case d'une rivale qu'aucune de ses épingles ne couvre (`rivale`, six par trame), la carte entière
// à l'écran, aux trois tailles, à `ecart` px près. Rien n'est joué : chaque toucher se fait sur la trame, par le contrôle de la page. On note ce qui répond :
//   juste : la feuille de ce qu'il visait ; loupe : elle s'ouvre, avec ses candidats dans l'ordre, le rang de ce qu'il visait, et ce que donne un second toucher dans la loupe ; autre : la feuille d'autre
//   chose ; sinon ce que la page montre (refus, lecture, rien, ou un ordre parti : « ordre »).
//   Et combien de touchers il faut pour la feuille voulue : 1 ; 2, par la loupe ou par une puce de la feuille ouverte ; 3, par les deux ; perdu. `meprise` : la feuille d'une autre chose du même
//   genre, au premier toucher ou au second, dans la loupe : ses boutons sont ceux qu'il attend, et l'ordre part à une autre cible.
//
//   node tools/sondes/loupe-240.mjs [--plans assaut,trancher,vivres] [--lieu contact] [--graines 501-520] [--ecarts 0,8,12] [--pas 100] [--fin 6000]     une ligne JSON par partie
//   node tools/sondes/loupe-240.mjs --resumer f.jsonl [g.jsonl …]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { TAILLES, main } from './doigt-236.mjs';
import { pointVise, versEcran } from '../../src/interface/camera.js';
import { TETE_EPINGLE, enScene, memeCible, surGoutte, tetesDe, tetesNeuves } from '../../src/interface/selection.js';
import { epinglesRivales, placeEpingleRivale, structuresAutres } from '../../src/interface/vue-ecran.js';
import { CO_LARGEUR, CO_LIGNES, CO_X, CO_Y, EP_LARGEUR, EP_LIGNES, EP_NUMERO, EP_X, EP_Y, ST_LARGEUR, ST_LIGNES, ST_NUMERO, ST_TYPE, ST_X, ST_Y, VIDE } from '../../src/interface/lecteur-trame.js';

const intentions = { n: 0, lignes: [] }, autres = { n: 0, lignes: [] };
/** Ce que le joueur peut viser sur cette trame : `{ geste, cible, x, y, haut }` (`haut` : px au-dessus du centre de la case). `echelle` : celle de la carte, qui place l'épingle avec proposition. */
export function vises(vue, echelle, k = 0) {
  const l = [], T = tetesNeuves();
  for (let r = 0; r < EP_LIGNES; r++) {
    const b = r * EP_LARGEUR, numero = vue.epingles[b + EP_NUMERO]; if (numero === VIDE || tetesDe(vue, r, T).route) continue;   // (une Route a ses jalons, plus grands)
    const cible = { genre: 'epingle', numero }, x = vue.epingles[b + EP_X], y = vue.epingles[b + EP_Y]; l.push({ geste: 'tete', cible, x, y, haut: TETE_EPINGLE }, { geste: 'pointe', cible, x, y, haut: 0 });
  }
  for (let r = 0; r < CO_LIGNES; r++) { const b = r * CO_LARGEUR; if (vue.coeurs[b + CO_X] >= 0) l.push({ geste: 'coeur', cible: { genre: 'coeur', rang: r }, x: vue.coeurs[b + CO_X], y: vue.coeurs[b + CO_Y], haut: 0 }); }
  for (let r = 0; r < ST_LIGNES; r++) { const b = r * ST_LARGEUR, S = vue.structures; if (S[b + ST_NUMERO] !== VIDE && enScene(S[b + ST_TYPE])) l.push({ geste: 'structure', cible: { genre: 'structure', numero: S[b + ST_NUMERO], t: S[b + ST_TYPE] & 15 }, x: S[b + ST_X], y: S[b + ST_Y], haut: 0 }); }
  structuresAutres(vue, autres); for (let r = 0; r < autres.n; r++) { const q = autres.lignes[r]; l.push({ geste: 'structureAutre', cible: { genre: 'structureAutre', org: q.org, numero: q.numero }, x: q.x, y: q.y, haut: 0 }); }
  epinglesRivales(vue, intentions); for (let r = 0; r < intentions.n; r++) { const q = intentions.lignes[r], xy = placeEpingleRivale(vue, q, echelle, [0, 0]); l.push({ geste: 'epingleRivale', cible: { genre: 'epingleRivale', org: q.org, rang: r }, x: xy[0] - 0.5, y: xy[1] - 0.5, haut: 0 }); }
  const R = []; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] >= 2 && vue.proprio[i] <= 4 && vue.revele[i] === 1) R.push(i);
  for (let j = 0; j < 6 && R.length > 0; j++) { const i = R[(7919 * (6 * k + j)) % R.length], x = i % vue.W; l.push({ geste: 'rivale', cible: { genre: 'rivale', org: vue.proprio[i] }, x, y: (i - x) / vue.W, haut: 0 }); }
  return l;
}
// ce que vise le doigt est-il caché par la goutte d'une épingle à lui ? Il ne le voit pas, il ne le vise pas
function cache(vue, camera, v) {
  if (v.cible.genre === 'epingle') return false; const q = versEcran(camera, v.x + 0.5, v.y + 0.5), w = pointVise(camera, q.x, q.y);
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (vue.epingles[b + EP_NUMERO] !== VIDE && surGoutte(w, vue.epingles[b + EP_X], vue.epingles[b + EP_Y], camera.echelle)) return true; } return false;
}
/** Un toucher sur `v`, et ce qui répond. `depart` change la suite des erreurs du doigt d'un instant à l'autre. */
export function toucher(vue, lieu, taille, ecart, v, depart = 0) {
  const m = main(vue, lieu, taille, ecart, depart); if (cache(vue, m.camera, v)) return null; const but = versEcran(m.camera, v.x + 0.5, v.y + 0.5); m.toucher(v.x, v.y, v.haut);
  const dit = e => (m.soumis.length > 0 ? 'ordre' : e.feuille ? (memeCible(e.feuille, v.cible) ? 'juste' : `autre ${e.feuille.genre}`) : e.loupe ? 'loupe' : e.refus?.raison ?? e.message?.cle ?? 'rien'), e = m.ctl.etat(), r = { geste: v.geste, l: taille[0], ecart, dit: dit(e) };
  const parPuce = f => f !== null && f.puces.some(p => memeCible(p, v.cible)); r.meprise = r.dit === `autre ${v.cible.genre}`; r.coups = r.dit === 'juste' ? 1 : e.feuille && parPuce(e.feuille) ? 2 : 0;
  if (r.dit === 'loupe') {
    // dans la loupe, l'image de la carte est `facteur` fois plus grande, la tête d'une épingle et sa hauteur aussi
    const l = e.loupe, C = l.candidats, [ex, ey] = m.erreur(); r.entre = C.map(c => c.genre); r.rang = C.findIndex(c => memeCible(c, v.cible));
    m.toucherEcran({ x: l.cx + (but.x - l.x) * l.facteur + ex, y: l.cy + (but.y - v.haut - l.y) * l.facteur + ey }); const f = m.ctl.etat(); r.second = dit(f); r.meprise ||= r.second === `autre ${v.cible.genre}`; r.coups = r.second === 'juste' ? 2 : f.feuille && parPuce(f.feuille) ? 3 : 0;
  }
  return r;
}
export function mesurer(plan, graine, { lieu = 'contact', fin = 6000, pas = 100, ecarts = [0, 8, 12], tailles = TAILLES } = {}) {
  const c = {}; let k = 0;
  partieEcranJ2(lieu, graine, { duree: fin, ...(plan === null ? null : { decider: joueurDePlan(plan) }), voir: vue => {
    if (vue.tic % pas !== 5) return; k++;
    for (const t of tailles) for (const v of vises(vue, main(vue, lieu, t).camera.echelle, k)) for (const e of ecarts) {
      const r = toucher(vue, lieu, t, e, v, k); if (r === null) continue; const q = c[`${r.geste} ${r.l} ${r.ecart}`] ??= { n: 0, dit: {}, coups: [0, 0, 0, 0], meprises: 0, loupes: {} }; q.n++; q.dit[r.dit] = (q.dit[r.dit] ?? 0) + 1; q.coups[r.coups]++; if (r.meprise) q.meprises++;
      if (r.dit === 'loupe') { const p = q.loupes[r.entre.join('+')] ??= { n: 0, premier: 0, second: 0 }; p.n++; if (r.rang === 0) p.premier++; if (r.second === 'juste') p.second++; }
    }
  } });
  return { lieu, plan, graine, compte: c };
}
export function resumer(lignes) {
  const r = {}; for (const p of lignes) for (const [k, q] of Object.entries(p.compte)) { const c = r[k] ??= { n: 0, dit: {}, coups: [0, 0, 0, 0], meprises: 0, loupes: {} }; c.n += q.n; c.meprises += q.meprises; q.coups.forEach((n, i) => { c.coups[i] += n; }); for (const [d, n] of Object.entries(q.dit)) c.dit[d] = (c.dit[d] ?? 0) + n; for (const [e, o] of Object.entries(q.loupes)) { const s = c.loupes[e] ??= { n: 0, premier: 0, second: 0 }; for (const w of ['n', 'premier', 'second']) s[w] += o[w]; } }
  return Object.fromEntries(Object.entries(r).sort());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), lire = (n, d) => { const i = A.indexOf(`--${n}`); return i < 0 ? d : A[i + 1]; }, pc = (a, b) => `${(100 * a / b).toFixed(1)} %`;
  if (A.includes('--resumer')) for (const [k, q] of Object.entries(resumer(A.slice(A.indexOf('--resumer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').filter(x => x !== '').map(x => JSON.parse(x)))))) {
    console.log(`${k} (${q.n}) : ${Object.entries(q.dit).sort((a, b) => b[1] - a[1]).map(([d, n]) => `${d} ${pc(n, q.n)}`).join(', ')} ; en 1, 2 ou 3 touchers ${q.coups.slice(1).join(', ')}, perdu ${q.coups[0]}, méprises ${q.meprises}`);
    for (const [e, o] of Object.entries(q.loupes).sort((a, b) => b[1].n - a[1].n).slice(0, 8)) console.log(`    ${e} : ${o.n}, le premier est le bon ${o.premier}, le second toucher ${o.second}`);
  } else {
    const lieu = lire('lieu', 'contact'), [a, b = a] = lire('graines', '501').split('-').map(Number), plans = lieu === 'contact' ? lire('plans', 'assaut').split(',') : [null];
    for (const plan of plans) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurer(plan, g, { lieu, fin: +lire('fin', '6000'), pas: +lire('pas', '100'), ecarts: lire('ecarts', '0,8,12').split(',').map(Number) })));
  }
}
