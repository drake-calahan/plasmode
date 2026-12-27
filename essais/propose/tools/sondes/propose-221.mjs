// essai « l'écran propose la coupe » (décision 221 b, lot T2b-10) : avant de l'écrire, combien de fois, et dit-il vrai ? --plans, --graines
// À chaque lecture de l'écran (5 tics), son cœur vu et nourri, un Appel libre : un trait de quatre cellules, à portée, sur le premier chemin de son repas (champ 57), après lequel il ne mange plus.
//   V1 : d'après les cellules vues et les chemins montrés (la phrase de la Lame) ;  V2 : même si toute case jamais vue qui touche ce qui lui reste était un repas.   Du cœur vers le flocon.
// Une proposition paraît à la deuxième lecture de suite, et pas plus d'une fois par minute. Deux secondes après, le trait est cherché de nouveau et joué dans une jumelle entière, lue dix secondes.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerJumelle, copierDans, avancerJumelle } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { coeurMange } from '../../src/interface/nourrice.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { JE_LIBRES, PAS_X, PAS_Y, RF_CELLULE, RP_COEUR, RP_MASQUE, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, GI_LARGEUR, GI_LIGNES, rayonDe } from '../../src/interface/lecteur-trame.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), duree = lire('duree', null);
const N4 = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]], AZUR = 2, D = 20, SUITE = 100;
const ote = (c, W) => { const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy; return i => { const x = i % W, y = (i - x) / W, t = Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)), p = x - c.x0 - t * ux, q = y - c.y0 - t * uy; return p * p + q * q <= 2.25; }; };
// V1 : le parcours de l'annonce (repas.js), sur les cellules vues et celles des chemins
function encore(v, coeur, o) {
  const W = v.W, H = v.H, P = v.proprio, vu = new Uint8Array(v.N), file = [coeur]; vu[coeur] = 1;
  const sien = j => (P[j] === AZUR || (v.repas[j] & RP_MASQUE) !== 0) && !o(j), sol = i => { const x = i % W, y = (i - x) / W; for (let r = 0; r < GI_LIGNES; r++) { const g = r * GI_LARGEUR; if (v.gisements[g + GI_RESTE] > 0 && (x - v.gisements[g + GI_X]) ** 2 + (y - v.gisements[g + GI_Y]) ** 2 <= rayonDe(v.gisements[g + GI_TENU_RAYON]) ** 2) return true; } return false; };
  for (let k = 0; k < file.length; k++) { const i = file[k], x = i % W, y = (i - x) / W; if (sol(i)) return true;
    for (let d = 0; d < 8; d++) { const p = x + PAS_X[d], q = y + PAS_Y[d], j = q * W + p; if (p < 0 || q < 0 || p >= W || q >= H || vu[j] || !sien(j)) continue; const u = y * W + p, w = q * W + x, f = z => P[z] !== 0 && P[z] !== AZUR; if (PAS_X[d] !== 0 && PAS_Y[d] !== 0 && (f(u) || f(w))) continue; vu[j] = 1; file.push(j); } }
  return false;
}
function chercher(v) {
  const r = [null, null]; if (!filetDit(v) || v.jetons[JE_LIBRES] <= 0) return r; const coeur = coeurAzur(v); if (coeur < 0) return r;
  const W = v.W, H = v.H, l = []; for (let i = v.repasFlocons[RF_CELLULE], k = 0; k < v.N; k++) { l.push(i); const p = v.repas[i] & RP_MASQUE; if (p === RP_COEUR || p === 0) break; i += PAS_X[p - 1] + W * PAS_Y[p - 1]; }
  for (const i of l.reverse()) { const x = i % W, y = (i - x) / W;
    for (const [nx, ny] of N4) {
      const c = { type: 'couper', x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny), cible: AZUR };
      if (c.x0 < 0 || c.y0 < 0 || c.x1 < 0 || c.y1 < 0 || c.x0 >= W || c.x1 >= W || c.y0 >= H || c.y1 >= H || refusCoupe(v, c) !== 0) continue; const o = ote(c, W); if (o(coeur)) continue;
      if (r[0] === null && !encore(v, coeur, o)) r[0] = c; if (r[1] === null && !coeurMange(v, coeur, o, true)) r[1] = c; if (r[0] !== null && r[1] !== null) return r;
    } }
  return r;
}
const sortie2 = new Int32Array(2), nourri = m => { const o = m.organismes[AZUR], cs = o.etat.coeurs; let r = 0; for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivresDuCoeur(m, o, cs[h].cellule, sortie2); if (sortie2[0] === 0) return 0; r |= sortie2[1]; } return r === 0 ? -1 : r; };
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  let P = null, J = null; const lignes = [], V = [0, 1].map(() => ({ suite: 0, dite: -Infinity, attend: null, lectures: 0, dispo: 0 })); let vues = 0, libres = 0, prises = 0, cout = 0, nb = 0;
  const juger = (v, k, c, quand) => { J ??= creerJumelle(P); copierDans(J, P); const m = J.monde, coeurs = m.organismes[AZUR].etat.coeurs.filter((_, h) => coeurCompte(m.organismes[AZUR].etat.coeurs, h)).length; soumettre(m, { ...c, org: 1 }); let s = '';
    for (let t = 1; t <= SUITE; t++) { avancerJumelle(J, 1); if (m.tic % 10 === 0) s += nourri(m) > 0 ? '1' : '0'; } lignes.push([v.tic, k, quand, coeurs, s]); };
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree, decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: v => {
    if (v.tic < 100 || v.tic % 5 !== 0) return; if (filetDit(v)) { vues++; if (v.jetons[JE_LIBRES] > 0) libres++; }
    const t0 = performance.now(), R = chercher(v); if (filetDit(v)) { const dt = performance.now() - t0; cout += dt; nb++; }
    for (let k = 0; k < 2; k++) { const e = V[k];
      if (e.attend !== null && v.tic >= e.attend + D) { e.attend = null; if (R[k] === null) lignes.push([v.tic, k, 1, 0, 'parti']); else juger(v, k, R[k], 1); }
      if (R[k] === null) { e.suite = 0; continue; } e.suite++; e.dispo++;
      if (e.suite === 2 && v.tic - e.dite >= 600) { e.dite = v.tic; e.attend = v.tic; juger(v, k, R[k], 0); }
    } } });
  console.log(JSON.stringify({ essai: 'propose221', plan, graine: g, ...p.issue, vues, libres, dispo: V.map(e => e.dispo), ms: +(cout / Math.max(1, nb)).toFixed(3), l: lignes }));
}
