// à chaque annonce de coupe sur le joueur : ce qui la porte
import { partieEcranJ2 } from '../../tools/arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { joueurDePlan } from '../../tools/sondes/plans-contact.mjs';
const [,, plan, g] = process.argv, C = GENRES_INTENTION.coupeEtrangere;
function autour(m, o, i) { const S = new Set(); if (m.proprio[i] === o) S.add(i); for (let d = 0; d < 4; d++) { const j = i + m.voisin[d]; if (!(j >= 0 && j < m.N) || m.mur[j]) continue; if (m.proprio[j] === o) { S.add(j); continue; } if (m.proprio[j] !== 0) continue; for (let e = 0; e < 4; e++) { const k = j + m.voisin[e]; if (k >= 0 && k < m.N && !m.mur[k] && m.proprio[k] === o) S.add(k); } } return S; }
let P0 = null; const vus = new Set();
partieEcranJ2('contact', +g, { decider: joueurDePlan(plan), suivre: P => { P0 = P; const m = mondeDe(P); const A = m.organismes[2]; if (!A) return;
  for (const l of A.etatJ2.telegraphes) {
    if (l.genre !== C || l.cible !== 1 || vus.has(l.tEffet)) continue; vus.add(l.tEffet);
    const i0 = l.y * m.L + l.x, i1 = l.y1 * m.L + l.x1, S = new Set([...autour(m, 2, i0), ...autour(m, 2, i1)]), coeur = new Set(A.etat.coeurs.map(c => c.cellule)), mx = (l.x + l.x1) / 2, my = (l.y + l.y1) / 2, R = m.organismes[1].revele;
    const d = i => Math.hypot(i % m.L - mx, ((i / m.L) | 0) - my), rel = i => m.tDelie[i] < 0 && !coeur.has(i);
    let pr = -1, dr = 1e9, pt = -1, dt = 1e9; for (let a = 0; a < A.n; a++) { const i = A.liste[a], e = d(i); if (e < dt) { dt = e; pt = i; } if (rel(i) && e < dr) { dr = e; pr = i; } }
    // la cellule du joueur la plus proche de la cellule portée, et si elle est vue
    const J = m.organismes[1]; let dj = 1e9; if (pr >= 0) for (let a = 0; a < J.n; a++) { const i = J.liste[a], e = Math.hypot(i % m.L - pr % m.L, ((i / m.L) | 0) - ((pr / m.L) | 0)); if (e < dj) dj = e; }
    console.log(JSON.stringify({ plan, g: +g, t: m.tic, terr: (m.territoire[i0] === 2 ? 1 : 0) + (m.territoire[i1] === 2 ? 1 : 0), sup: S.size, supRel: [...S].filter(rel).length, supCoeur: [...S].filter(i => coeur.has(i)).length, dProche: +dt.toFixed(1), dRel: +dr.toFixed(1), relSup: S.has(pr), vuBout: R[i0], vuRel: pr >= 0 ? R[pr] : -1, dj: +dj.toFixed(1) }));
  }
} });
