// Sonde de la décision 194 (d) et (e) du J3 (cahier § 0.76) : ce que la carte de fin de Premier contact dit, à côté de ce que le monde montre. Un joueur à un plan
// (plans-contact.mjs) joue la partie entière ; le suivi de l'écran lit chaque vue et donne les lignes de la carte ; un autre code lit le monde après chaque tic, sans
// rien de src/interface ni de src/logique/coups.js (coups-194.mjs : atteint, ses vivres de proche en proche). Une ligne JSON par partie :
//   - carte : les lignes du lieu à la carte de fin ;
//   - faims : ses faims, [début, pas de contact d'affilée où l'un de ses cœurs n'atteint plus rien] ; pressions : ton siège de son cœur, de même ([début, pas]) ;
//     mercis : les tics où elle passe à ta merci ; coeurs : combien il lui en reste ;
//   - fin : à la dernière image, `flocons`, par numéro : le reste, sous ce que son cœur le moins nourri atteint, sous toi, sous personne ; `nourri` (ceux qui le
//     nourrissent) ; `dessus` : le S sous la cellule même de ce cœur ; `trait` : un trait de la Lame l'affamerait-il (coupe-affame.js) ; les cellules des deux corps ;
//     `bras` : un trait de la Lame, de quatre cellules, essayé partout sur son corps dans le monde (rayon de la règle), ôte-t-il à ce cœur tout ce qui le nourrit ;
//   - fil : [tic, flocons en bits], chaque fois que ce qui nourrit son cœur le moins nourri change ; tiens : par flocon, les intervalles où tu y as huit cellules ;
//   - repas : tous les flocons qui l'ont nourrie ; visites : par flocon, le premier tic où elle, puis toi, y avez huit cellules ;
//   - coups : le relevé du jeu ; coupes : celui de la sonde ; ecarts entre les deux.
//   node tools/sondes/cartes-194.mjs [--graines 1-40] [--plans attendre,attendre3,vivres,trancher]
import { pathToFileURL } from 'node:url';
import { creerSuiviAzur, suivreAzur, coeurAzur, distancesCorps } from '../../src/interface/vue-ecran.js';
import { lignesFin } from '../../src/interface/textes/fins.js';
import { coupeQuiAffame } from '../../src/interface/automates/coupe-affame.js';
import { mesurerCoups, atteint, coeursAzur } from './coups-194.mjs';

const AZUR = 2, JOUEUR = 1, TENIR = 8;
/** Le cœur d'Azur le moins nourri, ce qu'il atteint par flocon, et en tout. */
export function table(monde) {
  let r = null;
  for (const h of coeursAzur(monde)) {
    const s = atteint(monde, monde.proprio, h); if (r !== null && s >= r.s) continue;
    const par = {}; r = { coeur: h, s, par };
    for (let n = 1; n < monde.etat.gisements.length; n++) { const v = atteint({ L: monde.L, mur: monde.mur, reserve: monde.reserve, gisement: monde.gisement.map(g => (g === n ? 1 : 0)) }, monde.proprio, h); if (v > 0) par[n - 1] = v; }
  }
  return r;
}
/** Les cellules de l'organisme `o` sur chaque flocon non vide. */
function occupation(monde) {
  const n = Array.from({ length: monde.etat.gisements.length }, () => [0, 0, 0, 0]);
  for (let i = 0; i < monde.N; i++) { const g = monde.gisement[i]; if (g > 0) { const o = monde.proprio[i]; let s = 0; for (const R of monde.reserve) s += R[i]; n[g][o === AZUR ? 0 : o === JOUEUR ? 1 : 2] += s; if (o === AZUR || o === JOUEUR) n[g][3] += o === JOUEUR ? 1000 : 1; } }
  return n;
}

/** Un trait de quatre cellules qui laisse le cœur `depart` sans rien à manger ; sa distance au cœur (cellules), −1 s'il n'y en a pas, −2 si le cœur mange là où il est (`detail` : { d, trait }). */
export function brasTranchable(monde, depart, detail = false) {
  const L = monde.L, P = monde.proprio, hx = depart % L, hy = Math.floor(depart / L), rayon = monde.organismes[AZUR].P.rayonCoupe, S = Math.SQRT1_2;
  if (atteint(monde, P, depart, i => i !== depart && P[i] === AZUR) > 0) return detail ? { d: -2, trait: null } : -2;
  let mieux = -1, trait = null;
  for (let i = 0; i < P.length; i++) {
    if (P[i] !== AZUR) continue;
    const x = i % L, y = Math.floor(i / L), d = Math.hypot(x - hx, y - hy);
    if (mieux >= 0 && d >= mieux) continue;
    for (const [nx, ny] of [[1, 0], [0, 1], [S, S], [S, -S]]) {
      const x0 = Math.round(x - 2 * nx), y0 = Math.round(y - 2 * ny), ux = Math.round(x + 2 * nx) - x0, uy = Math.round(y + 2 * ny) - y0, uu = ux * ux + uy * uy;
      const ote = j => { const a = j % L - x0, b = Math.floor(j / L) - y0, t = Math.max(0, Math.min(1, (a * ux + b * uy) / uu)); return Math.hypot(a - t * ux, b - t * uy) <= rayon; };
      if (ote(depart) || atteint(monde, P, depart, ote) > 0) continue;
      mieux = d; trait = [x0, y0, x0 + ux, y0 + uy]; break;
    }
  }
  const d = mieux < 0 ? -1 : Math.round(10 * mieux) / 10;
  return detail ? { d, trait } : d;
}

/** Joue et relève une partie. */
export function relever(plan, graine, { fin = null } = {}) {
  const s = creerSuiviAzur(), faims = [], pressions = [], mercis = [], visites = {}; let repas = 0, etat = null, faim = 0, presse = 0, merci = false, vue = null, max = [0, 0], bits = -1, monde = null; const fil = [], tiens = {};
  const r = mesurerCoups(plan, graine, { fin, voir: v => { suivreAzur(v, s); vue = v; }, suivre: (P, m) => {
    if ((m.tic - 1) % 10 !== 1) return;
    const A = m.organismes[AZUR], H = A && A.n > 0 ? coeursAzur(m) : [];
    max = [Math.max(max[0], m.organismes[JOUEUR].n), Math.max(max[1], A ? A.n : 0)];
    const nu = H.length > 0 && H.some(h => atteint(m, m.proprio, h) === 0);
    if (nu) { if (faim++ === 0) faims.push([m.tic - 1, 0]); faims.at(-1)[1] = faim; } else faim = 0;
    const l = m.etatJ2.mercis.filter(x => x.org === AZUR && x.attaquant === JOUEUR), k = Math.max(0, ...l.map(x => x.compte)), M = l.some(x => x.fin >= 0);
    if (k > 0 && !nu) { if (presse++ === 0) pressions.push([m.tic - 1, 0]); pressions.at(-1)[1] = presse; } else presse = 0;
    if (M && !merci) mercis.push(m.tic - 1); merci = M;
    const o = occupation(m), t = H.length > 0 ? table(m) : null, b = t ? Object.keys(t.par).reduce((a, n) => a | 1 << n, 0) : -1;
    monde = m; if (b !== bits) { bits = b; fil.push([m.tic - 1, b]); }
    for (let g = 1; g < o.length; g++) { const l = tiens[g - 1] ??= [], la = Math.floor(o[g][3] / 1000) >= TENIR, d = l.at(-1); if (la) { if (d !== undefined && d[1] === m.tic - 11) d[1] = m.tic - 1; else l.push([m.tic - 1, m.tic - 1]); } }
    if (t) for (const n of Object.keys(t.par)) repas |= 1 << n;
    for (let g = 1; g < o.length; g++) { const v = visites[g - 1] ??= [-1, -1]; if (v[0] < 0 && o[g][3] % 1000 >= TENIR) v[0] = m.tic - 1; if (v[1] < 0 && Math.floor(o[g][3] / 1000) >= TENIR) v[1] = m.tic - 1; }
    etat = { tic: m.tic - 1, coeurs: H.length, coeur: t ? [t.coeur % m.L, Math.floor(t.coeur / m.L)] : null, mange: t ? t.s : -1, nourri: t ? t.par : {}, dessus: t ? m.reserve.reduce((a, R) => a + (m.gisement[t.coeur] > 0 ? R[t.coeur] : 0), 0) : -1,
      flocons: o.slice(1).map((x, g) => [Math.round(m.etat.gisements[g + 1].reste), Math.round(x[0]), Math.round(x[1]), Math.round(x[2]), x[3] % 1000, Math.floor(x[3] / 1000)]), cellules: [m.organismes[JOUEUR].n, A ? A.n : 0] };
  } });
  let trait = null;
  if (vue !== null && r.issue.etat !== 'gagne') { const D = new Int32Array(vue.N); distancesCorps(vue, D); const c = coupeQuiAffame(vue, coeurAzur(vue), D); trait = { etat: c.etat, coupe: c.coupe !== null, lieu: c.lieu >= 0 ? D[c.lieu] : -1 }; }
  let bras = null; if (r.issue.etat !== 'gagne' && etat !== null && etat.coeur !== null && monde.organismes[AZUR].n > 0) bras = brasTranchable(monde, etat.coeur[1] * monde.L + etat.coeur[0]);
  const { compte: c } = s;
  return { plan, graine, etat: r.issue.etat, cause: r.issue.cause, tic: r.issue.tic, choix: s.choix, carte: lignesFin('contact', r.issue.cause, s.choix, s), suivi: { serie: s.serie, siege: s.siege, merci: s.merci, devore: s.devore, flocons: s.flocons, vises: c.vises, tiens: c.tiens, siens: c.siens },
    faims, pressions, mercis, repas, max, fin: etat === null ? null : { ...etat, trait, bras }, fil, tiens, visites, coups: r.jeu, coupes: r.coupes, morsures: r.morsures.filter(x => x.pris > 0), nMorsures: r.morsures.length, ecarts: r.ecarts };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'attendre,attendre3,vivres,trancher').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(relever(plan, g)));
}
