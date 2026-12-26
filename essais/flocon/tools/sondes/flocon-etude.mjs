// essai « quel flocon tenir avant de se battre » (décision 214 c) : une ligne par partie. --plans, --graines, --bras proche|autre|vide|voisin
// Le joueur ouvre sur le seul flocon du centre. À la MINUTE (la première seconde, dès 30 s, où les deux corps sont à ECART cases au plus, un Appel libre, et deux flocons
// de même richesse encore à prendre, l'un à 8 cases au moins plus près du contact à venir que l'autre), il pose un Appel, un seul :
//   proche : sur le flocon le plus proche du contact à venir ;   autre : sur le plus loin, de même richesse ;   vide : à un endroit sans flocon, aussi loin de lui que l'autre (le témoin, le
//   même geste sans but) ;   voisin : comme proche, l'Appel posé une case à côté (ce que le hasard fait à lui seul).
// Pendant FENETRE tics, il n'appelle aucun autre des petits flocons ; après, son plan reprend. Rien d'autre ne change.
// m : la minute ; e : l'état à 0, 30, 60, 90, 120, 180 s d'elle ; q : les fronts vus dans la trame, et ce qu'ils sont 30 s après (question 2).
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { gisementDe } from '../../src/interface/vue-ecran.js';
import { GI_LARGEUR, GI_LIGNES, GI_NUMERO, GI_RESTE, VI_FLOCONS } from '../../src/interface/lecteur-trame.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), bras = lire('bras', 'proche'), duree = lire('duree', null);
const ECART = +lire('ecart', 12), FENETRE = 900, PETITS = [1, 4, 5], VIDES = [[34, 78], [45, 85], [57, 92], [57, 22]], RAYON = 8, SITES = 3;
// les petits flocons de Premier contact, là où leur odeur se voit au départ (contact.json)
const m0 = { 1: { x: 34, y: 36 }, 4: { x: 68, y: 38 }, 5: { x: 68, y: 76 } };
let file = null;
const marcher = (N, voisin, ouvert, dans, src, D) => { D.fill(-1); file ??= new Int32Array(N); let p = 0, q = 0; for (const c of src) if (D[c] < 0) { D[c] = 0; file[q++] = c; } while (p < q) { const i = file[p++]; for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (D[j] >= 0 || !dans(j) || !ouvert(i, d)) continue; D[j] = D[i] + 1; file[q++] = j; } } };
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  let M = null, L = 0, m = null, pose = null, essais = 0, vuePosee = false, X = null; const e = [], ev1 = [], q = [], attente = [], base = joueurDePlan(plan), lue = creerVueObservee(), cum = [0, 0, 0]; let D1, D2, D3;
  const xy = i => [i % L, (i / L) | 0], dist = (i, x, y) => { const [u, v] = xy(i); return Math.hypot(u - x, v - y); };
  const ouvert = (i, d) => (M.mur[i + M.pasX[d]] | M.mur[i + M.pasY[d]]) === 0;
  const tient = (id, n) => { const o = M.organismes[id]; for (let k = 0; k < o.n; k++) if (M.gisement[o.liste[k]] === n + 1 && M.reserve[0][o.liste[k]] > 0) return true; return false; };
  // la paire la plus proche entre les deux corps
  const paire = (A, B, pris, sauf) => { let d = 1e9, r = null; for (const i of A) for (const j of B) { const u = i % L - j % L, v = ((i / L) | 0) - ((j / L) | 0), z = u * u + v * v; if (z < d && !(sauf && pris.some(p => dist(i, p[0], p[1]) < 14))) { d = z; r = [i, j]; } } return r === null ? null : { i: r[0], j: r[1], d: Math.sqrt(d) }; };
  const corps = id => { const o = M.organismes[id]; return o === undefined ? [] : Array.from(o.liste.slice(0, o.n)); };
  function etat() {
    const A = corps(1), B = corps(2), n = l => l.filter(i => dist(i, m.x, m.y) <= 15).length, T = M.travail; let c = 0; for (const i of A) if (T.cK[i] > 0) c++;
    return [M.tic - m.tic, A.length, B.length, n(A), n(B), c, tient(1, m.p) ? 1 : 0, tient(1, m.a) ? 1 : 0, [0, 1, 2, 3, 4, 5].filter(k => tient(1, k)).join(''), [0, 1, 2, 3, 4, 5].filter(k => tient(2, k)).join(''), +cum[1].toFixed(1), +cum[2].toFixed(1), M.organismes[1]?.etatJ2.contact.mortes ?? 0, M.organismes[2]?.etatJ2.contact.mortes ?? 0];
  }
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree,
    decider: (o, sortie) => {
      let n = base(o, sortie); if (!decide(o.tic)) return n;
      // les petits flocons : jamais avant la minute ; pendant la fenêtre, aucun
      if (m === null || o.tic - m.tic < FENETRE) for (let k = sortie.length - 1; k >= 0; k--) { const c = sortie[k]; if (c.type === 'appeler' && M !== null && PETITS.some(f => Math.hypot(c.x - m0[f].x, c.y - m0[f].y) <= 3)) sortie.splice(k, 1); }
      if (m !== null && X !== null && !vuePosee && o.tic - m.tic < 300) {
        const v = lue.lire(o); if (o.epingles.some(z => Math.abs(z.x - X.x) <= 3 && Math.abs(z.y - X.y) <= 3)) vuePosee = true;
        else if (jetonsLibres(v) > 0 && (pose === null || o.tic - pose >= 40)) { pose = o.tic; essais++; sortie.length = 0; sortie.push({ type: 'appeler', x: X.x, y: X.y, typeAppel: 'etendue' }); }
      }
      return sortie.length;
    },
    suivre: P => {
      M = mondeDe(P); L = M.L; const t = M.tic, T = M.travail; D1 ??= new Int32Array(M.N); D2 ??= new Int32Array(M.N); D3 ??= new Int32Array(M.N);
      for (const z of evenements(P)) { if (z.type === 'coeurAMerci') ev1.push([t, 'merci' + z.org]); else if (z.type === 'coupe') ev1.push([t, 'coupe' + z.attaquant]); else if (z.type === 'devore') ev1.push([t, 'devore' + z.org]); else if (z.type === 'refus' && z.org === 1) ev1.push([t, 'refus ' + z.commande]); }
      if (t % 10 === 2 && M.organismes.length > 2) {
        for (const id of [1, 2]) for (const i of corps(id)) if (T.cK[i] > 0) cum[id] += T.cF[i];
        // question 2 : ce que le front est devenu
        for (let k = attente.length - 1; k >= 0; k--) {
          const z = attente[k], dt = t - z.t; if (dt < 280) continue;
          for (const id of [1, 2]) for (const i of corps(id)) if (T.cK[i] > 0 && dist(i, z.x, z.y) <= RAYON) { z.r[0 + (id - 1)]++; z.r[2 + (id - 1)] += T.cF[i]; z.r[4 + (id - 1)] += T.cDm[i]; }
          if (dt >= 320) { attente.splice(k, 1); q.push([...z.l, ...z.r.map(x => +x.toFixed(3)), corps(1).filter(i => dist(i, z.x, z.y) <= RAYON).length, corps(2).filter(i => dist(i, z.x, z.y) <= RAYON).length]); }
        }
      }
      if (m !== null && [0, 300, 600, 900, 1200, 1800].includes(t - m.tic)) e.push(etat());
    },
    voir: v => {
      const t = v.tic; if (M === null || M.organismes.length < 3) return;
      if (m === null && t >= 300 && t % 10 === 0) {
        const z = paire(corps(1), corps(2)); if (z === null || z.d > ECART || jetonsLibres(v) < 1) return;
        const [x1, y1] = xy(z.i), [x2, y2] = xy(z.j), x = (x1 + x2) / 2, y = (y1 + y2) / 2, l = PETITS.filter(f => !tient(1, f) && !tient(2, f)).map(f => ({ f, d: Math.hypot(m0[f].x - x, m0[f].y - y), moi: Math.min(...corps(1).map(i => dist(i, m0[f].x, m0[f].y))) })).sort((u, w) => u.d - w.d);
        if (l.length < 2 || l.at(-1).d - l[0].d < 8) return;
        const vide = VIDES.map(([vx, vy]) => ({ x: vx, y: vy, moi: Math.min(...corps(1).map(i => dist(i, vx, vy))) })).sort((u, w) => Math.abs(u.moi - l.at(-1).moi) - Math.abs(w.moi - l.at(-1).moi))[0];
        m = { tic: t, x, y, p: l[0].f, a: l.at(-1).f, dp: Math.round(l[0].d), da: Math.round(l.at(-1).d), mp: Math.round(l[0].moi), ma: Math.round(l.at(-1).moi), mv: Math.round(vide.moi), ecart: Math.round(z.d), vide: [vide.x, vide.y],
          azur: M.organismes[2].etat.intentions.map(i => [i.type, i.x, i.y, v.revele?.[i.y * L + i.x] ?? -1]) };   // ses épingles à cet instant, et si le joueur en voit la cible (champ 24)
        X = bras === 'proche' ? m0[m.p] : bras === 'autre' ? m0[m.a] : bras === 'vide' ? vide : { x: m0[m.p].x + 1, y: m0[m.p].y }; e.push(etat());
      }
      // question 2 : les fronts que la trame montre (toutes les 10 s) : la paire la plus proche entre le corps et ce qu'on voit d'elle, à RAYON cases au plus, trois fronts au plus
      if (t >= 300 && t % 100 === 0) {
        const A = [], B = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === 1) A.push(i); else if (v.proprio[i] === 2) B.push(i); if (B.length === 0) return;
        const plein = i => { const r = gisementDe(v, i); return r >= 0 && v.gisements[r * GI_LARGEUR + GI_RESTE] > 0; };
        marcher(v.N, M.voisin, ouvert, i => v.proprio[i] === 1, A.filter(plein), D1); marcher(v.N, M.voisin, ouvert, i => v.proprio[i] === 2, B.filter(plein), D2);
        const V = corps(2); marcher(v.N, M.voisin, ouvert, i => M.proprio[i] === 2, V.filter(i => M.gisement[i] !== 0 && M.reserve[0][i] > 0), D3);
        const pris = [];
        for (let s = 0; s < SITES; s++) {
          const z = paire(A, B, pris, s > 0); if (z === null || z.d > RAYON) break; const [x1, y1] = xy(z.i), [x2, y2] = xy(z.j), x = (x1 + x2) / 2, y = (y1 + y2) / 2; pris.push([x, y]);
          const pr = l => l.filter(i => dist(i, x, y) <= RAYON), a8 = pr(A), b8 = pr(B), vrai = V.filter(i => dist(i, x, y) <= RAYON), md = (l, D) => { let k = 0, s1 = 0; for (const i of l) if (D[i] >= 0) { k++; s1 += D[i]; } return k ? +(s1 / k).toFixed(1) : -1; };
          // la pression que la trame dit déjà (champ 34) : somme de N − R sur mes cellules au contact, puis les siennes
          let c1 = 0, c2 = 0, n1 = 0, n2 = 0; for (const i of a8) if (v.contact[i] !== 0) { c1++; n1 += M.contactPression[i]; } for (const i of b8) if (v.contact[i] !== 0) { c2++; n2 += M.contactPression[i]; }
          attente.push({ t, x, y, r: [0, 0, 0, 0, 0, 0], l: [t / 10, s, Math.round(x), Math.round(y), +z.d.toFixed(1), D1[z.i], D2[z.j], D3[z.j], a8.length, b8.length, vrai.length, md(a8, D1), md(b8, D2), md(vrai, D3), A.length, B.length, V.length, c1, c2, +n1.toFixed(2), +n2.toFixed(2), v.vivres[VI_FLOCONS]] });
        }
      }
    } });
  console.log(JSON.stringify({ essai: 'flocon', plan, bras, graine: g, ...p.issue, m, essais, posee: vuePosee, e, ev: ev1, q }));
}
