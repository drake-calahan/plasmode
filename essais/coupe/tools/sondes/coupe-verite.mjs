// essai « voir son cœur, c'est voir ce qui le nourrit » (décision 218, forme 3) : la sonde de vérité, avant tout dessin. --plans, --graines
// Toutes les 10 s dès 30 s, si son cœur est vu, mange, et qu'un Appel est libre : le chemin le plus court de chaque flocon qui le nourrit jusqu'à lui (ce que la carte montrerait), puis tous les
// traits de quatre cellules acceptés, le milieu sur une cellule d'elle vue ou montrée. Deux façons de dire la phrase :
//   L, la logique : le corps entier, le trait passé, atteint-il encore un flocon ?   E, l'écran : les cellules vues et les chemins montrés seulement.
// Trois traits au hasard, un que L annonce « ne mangera plus » s'il y en a, et les coupes que joue le joueur, sont joués dans une jumelle entière (Azur y décide), lue trois secondes.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { mondeDe, creerJumelle, copierDans, avancerJumelle } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { RAISONS, VI_FLOCONS, VI_RESTE, VI_COEUR, JE_LIBRES } from '../../src/interface/lecteur-trame.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), duree = lire('duree', null), PAS = +lire('pas', 100), TIRES = +lire('tires', 3), T3 = 30;
const NORMALES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]], AZUR = 2;
let hasard = 1; const tirer = n => { hasard = (Math.imul(hasard, 1103515245) + 12345) >>> 0; return (hasard >>> 8) % n; };

for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  hasard = g; let P = null, J = null, derniere = null, marque = null, n0 = 0; const lignes = [], instants = [], base = joueurDePlan(plan), file = [], pere = [], sortie2 = new Int32Array(2);
  // le parcours depuis le cœur dans le corps de `m` (ses règles : mur, diagonale fermée), sans les cellules `ote`, sur celles que `dans` admet ; `premier` : s'arrêter au premier repas
  function parcourir(m, coeur, ote, dans, premier) {
    marque ??= new Int32Array(m.N); const k0 = ++n0, repas = new Map(); file.length = 0; file.push(coeur); marque[coeur] = k0; pere[coeur] = -1;
    const S = i => { let s = 0; for (const R of m.reserve) s += R[i]; return s; }, sien = j => m.proprio[j] === AZUR && (ote === null || ote[j] === 0);
    for (let k = 0; k < file.length; k++) {
      const i = file[k], f = m.gisement[i]; if (f !== 0 && !repas.has(f) && S(i) > 0) { repas.set(f, i); if (premier) return repas; }
      for (let d = 0; d < 8; d++) {
        const j = i + m.voisin[d]; if (marque[j] === k0 || !sien(j) || !dans(j)) continue;
        const u = i + m.pasX[d], w = i + m.pasY[d]; if (m.mur[u] || m.mur[w] || (m.proprio[u] !== 0 && m.proprio[u] !== AZUR) || (m.proprio[w] !== 0 && m.proprio[w] !== AZUR)) continue;
        marque[j] = k0; pere[j] = i; file.push(j);
      }
    }
    return repas;
  }
  const chemin = i => { const l = []; for (; i >= 0; i = pere[i]) l.push(i); return l; }, tout = () => true;
  // ce que la Lame ôte : les cellules à moins d'une cellule et demie du trait
  const lame = (c, W, N) => { const o = new Uint8Array(N), ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy; for (let y = Math.min(c.y0, c.y1) - 2; y <= Math.max(c.y0, c.y1) + 2; y++) for (let x = Math.min(c.x0, c.x1) - 2; x <= Math.max(c.x0, c.x1) + 2; x++) { const t = Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)), p = x - c.x0 - t * ux, q = y - c.y0 - t * uy; if (y >= 0 && x >= 0 && x < W && y * W + x < N && p * p + q * q < 2.25) o[y * W + x] = 1; } return o; };
  const nourri = m => { const o = m.organismes[AZUR], cs = o.etat.coeurs; let r = 0; for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivresDuCoeur(m, o, cs[h].cellule, sortie2); if (sortie2[0] === 0) return 0; r |= sortie2[1]; } return r === 0 ? -1 : r; };
  // joue le trait dans la jumelle : la phrase de la logique (au tic du coup), celle de l'écran, et la vérité
  function juger(v, c, genre, montre) {
    J ??= creerJumelle(P); copierDans(J, P); const m = J.monde, coeur = coeurAzur(v), vues = []; for (let i = 0; i < v.N; i++) if (v.proprio[i] === AZUR) vues.push(i);
    soumettre(m, { ...c, org: 1 }); avancerJumelle(J, 1); let tuees = 0; for (const i of vues) if (m.proprio[i] !== AZUR) tuees++;
    const vif = m.proprio[coeur] === AZUR, rL = vif ? parcourir(m, coeur, null, tout, true) : null, L = !vif ? 4 : rL.size > 0 ? 2 : 1, ch = L === 2 ? chemin([...rL.values()][0]) : [], fl = L === 2 ? [...rL.keys()][0] : 0;
    const caches = ch.filter(i => v.revele[i] === 0).length, neuves = ch.filter(i => v.revele[i] === 0 && !montre.has(i)).length;
    const E = !vif ? 4 : parcourir(m, coeur, null, i => v.revele[i] === 1 || montre.has(i), true).size > 0 ? 2 : 1;
    const lus = []; let vrai1 = -1, vrai3 = -1; const juste = () => { const f = nourri(m); return f > 0 && (f >> (fl - 1) & 1) === 1 && ch.every(i => m.proprio[i] === AZUR) ? 1 : 0; };
    for (let t = 2; t <= T3; t++) { avancerJumelle(J, 1); if (m.tic % 10 !== 0 && t !== T3) continue; lus.push(nourri(m)); if (L === 2) { if (lus.length === 1) vrai1 = juste(); if (t === T3) vrai3 = juste(); } }
    lignes.push([v.tic, genre, L, E, tuees, lus.every(f => f <= 0) ? 1 : 0, lus.every(f => f > 0) ? 1 : 0, lus.at(-1) > 0 ? 1 : 0, vrai1, vrai3, ch.length, caches, neuves]);
  }
  const voit = v => coeurAzur(v) >= 0 && v.vivres[VI_COEUR] >= 0 && v.vivres[VI_RESTE] > 0 && v.vivres[VI_FLOCONS] > 0;
  const montrer = (m, coeur) => { const r = parcourir(m, coeur, null, tout, false), s = new Set(); let long = 0; for (const i of r.values()) { const l = chemin(i); long += l.length; for (const j of l) s.add(j); } return { s, n: r.size, long }; };
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree,
    decider: (o, s) => { const n = base(o, s); if (derniere !== null && voit(derniere)) for (const c of s) if (c.type === 'couper' && c.cible === AZUR) juger(derniere, c, 2, montrer(mondeDe(P), coeurAzur(derniere)).s); return n; },
    suivre: q => { P = q; },
    voir: v => {
      derniere = v; if (v.tic < 300 || v.tic % PAS !== 50) return; if (!voit(v)) { instants.push([v.tic, coeurAzur(v) >= 0 ? 1 : 0]); return; }
      const m = mondeDe(P), W = v.W, H = v.H, Q = v.proprio, coeur = coeurAzur(v), M = montrer(m, coeur), libres = v.jetons[JE_LIBRES], l1 = [], l2 = []; let ecart = 0;
      const lieux = new Set(M.s); for (let i = 0; i < v.N; i++) if (Q[i] === AZUR) lieux.add(i);
      if (libres > 0) for (const i of lieux) {
        const x = i % W, y = (i - x) / W;
        for (const [nx, ny] of NORMALES) {
          const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
          if (c.x0 < 0 || c.y0 < 0 || c.x1 < 0 || c.y1 < 0 || c.x0 >= W || c.x1 >= W || c.y0 >= H || c.y1 >= H || refusCoupe(v, c) !== 0) continue;
          const o = lame(c, W, v.N); if (o[coeur] === 1) continue; const L = parcourir(m, coeur, o, tout, true).size > 0 ? 2 : 1, E = parcourir(m, coeur, o, j => v.revele[j] === 1 || M.s.has(j), true).size > 0 ? 2 : 1;
          (L === 1 ? l1 : l2).push(c); if (L !== E) ecart++;
        }
      }
      // [tic, cœur vu 2, flocons, cases des chemins, dont jamais vues, traits « plus », traits « encore », traits où l'écran et la logique diffèrent, Appels libres]
      instants.push([v.tic, 2, M.n, M.s.size, [...M.s].filter(i => v.revele[i] === 0).length, l1.length, l2.length, ecart, libres]);
      const T = [...l1, ...l2]; if (T.length === 0) return; for (let k = 0; k < TIRES; k++) juger(v, T[tirer(T.length)], 1, M.s); if (l1.length > 0) juger(v, l1[tirer(l1.length)], 0, M.s);
    } });
  console.log(JSON.stringify({ essai: 'coupe218', plan, graine: g, ...p.issue, i: instants, l: lignes }));
}
