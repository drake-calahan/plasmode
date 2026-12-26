// essai T2b-7 : parade-203 rejouée sous chaque jeu de volets, 90 s après la date promise ; ce que touche et presse le joueur
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
import { reglerVolets } from '../../src/logique/traiter.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurALame } from './recousues-203.mjs';
import { partsSansCoeur } from './second-203.mjs';

const JOUEUR = 1, AZUR = 2, DELAI = 180, APRES = 60, DROIT = 15, PORTEE2 = 2.25;
const NORMALES = [[1, 0], [0, 1], [Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]];

// ce qui peut encore faire un cœur d'une part, le trait `c` passé : le nombre de cellules des blocs de quinze au moins qui touchent un flocon
function passe(L, cellules, c) {   // les cellules qui survivent au trait
  const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy;
  return cellules.filter(i => { const x = i % L, y = (i / L) | 0, t = Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)), a = x - c.x0 - t * ux, b = y - c.y0 - t * uy; return a * a + b * b > PORTEE2; });
}
function reste(m, cellules, c) {
  const L = m.L, S = new Set(passe(L, cellules, c));
  let n = 0;
  while (S.size > 0) {
    const file = [S.values().next().value]; S.delete(file[0]); let flocon = false;
    for (const i of file) { const g = m.gisement[i]; if (g !== 0 && !m.etat.gisements[g].epuise) flocon = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dx + dy * L; if (S.delete(j)) file.push(j); } }
    if (flocon && file.length >= DROIT) n += file.length;
  }
  return n;
}

/** Les gestes à essayer sur la part `q` (partsSansCoeur) que montre la vue `v` : { nom: commande ou null (aucune façon de le faire ici) }. */
export function gestesSur(m, v, q) {
  const L = m.L, vues = q.cellules.filter(i => v.proprio[i] === AZUR), org = m.organismes[JOUEUR], P = i => [i % L, (i / L) | 0];
  const mx = vues.reduce((s, i) => s + i % L, 0) / vues.length, my = vues.reduce((s, i) => s + ((i / L) | 0), 0) / vues.length;
  const milieu = vues.reduce((a, i) => { const [x, y] = P(i), d = Math.hypot(x - mx, y - my); return a === null || d < a.d ? { i, d } : a; }, null).i;
  const traits = (i, demi) => NORMALES.map(([nx, ny]) => { const [x, y] = P(i); return { type: 'couper', cible: AZUR, x0: Math.round(x - demi * nx), y0: Math.round(y - demi * ny), x1: Math.round(x + demi * nx), y1: Math.round(y + demi * ny) }; });
  const permis = c => Math.min(c.x0, c.x1, c.y0, c.y1) >= 0 && Math.max(c.x0, c.x1) < L && Math.max(c.y0, c.y1) < m.H && refusCoupe(v, c) === 0;
  const mieux = cellules => {
    let l = null;
    for (const i of vues) for (const demi of [2, 4, 6]) for (const c of traits(i, demi)) { if (!permis(c)) continue; const r = reste(m, cellules, c); if (l === null || r < l.r || (r === l.r && demi < l.demi)) l = { c, r, demi }; }
    return l;
  };
  const lame = mieux(q.cellules), seconde = lame === null || lame.r === 0 || org.etat.jetons.filter(j => j.etat === 0).length < 2 ? null : mieux(passe(L, q.cellules, lame.c));
  const travers = traits(milieu, 2).filter(permis).map(c => ({ c, r: reste(m, q.cellules, c) })).sort((a, b) => a.r - b.r)[0] ?? null;
  // la cellule de la part la plus proche du corps du joueur
  let proche = null; for (const i of vues) { const [x, y] = P(i); for (let a = 0; a < org.n; a++) { const [u, w] = P(org.liste[a]), d = (u - x) ** 2 + (w - y) ** 2; if (proche === null || d < proche.d) proche = { i, d }; } }
  let G = null; for (const i of q.cellules) { const g = m.gisement[i]; if (g !== 0 && !m.etat.gisements[g].epuise) { G = { x: m.etat.gisements[g].x, y: m.etat.gisements[g].y, g }; break; } }
  // le milieu de la brèche : entre la part et la cellule de son corps (celui d'un cœur) la plus proche d'elle, vue du joueur
  const az = m.organismes[AZUR]; let B = null;
  for (let a = 0; a < az.n; a++) { const i = az.liste[a]; if (m.tDelie[i] >= 0 || v.proprio[i] !== AZUR) continue; const [x, y] = P(i); for (const j of vues) { const [u, w] = P(j), d = (u - x) ** 2 + (w - y) ** 2; if (B === null || d < B.d) B = { d, x: Math.round((x + u) / 2), y: Math.round((y + w) / 2) }; } }
  const [bx, by] = P(proche.i), [px, py] = P(milieu);
  return { ecart: +Math.sqrt(proche.d).toFixed(1), flocon: G?.g ?? 0, resteLame: lame?.r ?? null, resteLames: seconde?.r ?? null, C: { lame: lame?.c ?? null, lames: seconde === null ? null : [lame.c, seconde.c], milieu: travers?.c ?? null, morsure: { type: 'mordre', cible: AZUR, x: bx, y: by },
    flocon: G === null ? null : { type: 'appeler', x: G.x, y: G.y }, part: { type: 'appeler', x: px, y: py }, tenir: [{ type: 'appeler', x: px, y: py }, { type: 'mordre', cible: AZUR, x: bx, y: by }], breche: B === null ? null : { type: 'appeler', x: B.x, y: B.y } }, trou: B === null ? null : +Math.sqrt(B.d).toFixed(1) };
}


const V8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], SUITE = 600;
// sort, tic (depuis la coupure), pas de contact où une cellule à toi la touche avant la date promise, le premier de ces pas, pas où elle est pressée (force > tenue)
function rejouer(lieu, T0, depuis, cellules, commande, quand, volets, cote) {
  reglerVolets(volets);
  const autre = 3 - cote, P = restaurerPartie(lieu, T0, { queue: (commande === null ? [] : [commande].flat()).map(c => ({ tic: quand, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), S = new Set(cellules), fin = depuis + DELAI + SUITE;
  const pres = i => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (S.has(i + dx + dy * m.L)) return true; return false; };
  let sort = null, tic = null, touche = 0, premier = null, presse = 0, dernier = null; const F = m.travail.contactPression, R = m.travail.contactTenue;
  while (m.tic < fin && sort === null) {
    if (avancerPartie(P, 1) === 0) break; for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    const t = m.tic - 1;
    if (t % 10 === 1) {
      let a = false, b = false;
      for (const i of cellules) if (m.proprio[i] === cote && m.tDelie[i] >= 0) { if (F[i] > R[i] && R[i] > 0) b = true; for (const [x, y] of V8) if (m.proprio[i + x + y * m.L] === autre) a = true; }
      if (a) { if (t <= depuis + DELAI) { touche++; premier ??= t - depuis; } dernier = t - depuis; } if (b && t <= depuis + DELAI) presse++;
    }
    for (const e of evenements(P)) if (e.type === 'coeurProvisoire' && e.org === cote && pres(e.cellule)) { sort = 'ne'; tic = t; }
    if (sort === null && t % 10 === 9) {
      const la = cellules.filter(i => m.proprio[i] === cote), unies = la.filter(i => m.tDelie[i] < 0).length, q = partsSansCoeur(m, cote).filter(p => p.cellules.some(i => S.has(i)));
      if (la.length === 0) sort = 'morte'; else if (unies * 2 > la.length) sort = 'recousue'; else if (!q.some(p => p.droit)) sort = 'petite'; else if (!q.some(p => p.droit && p.flocon > 0)) sort = 'faim';
      if (sort !== null) tic = t;
    }
    if (m.etat.lieu.issue.etat !== 'enCours') break;
  }
  return [sort ?? (m.etat.lieu.issue.etat !== 'enCours' ? m.etat.lieu.issue.etat : 'attend'), (tic ?? m.tic - 1) - depuis, touche, premier, presse, dernier];
}
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number), jeux = lire('volets', '0,3,3c,123').split(','), lieu = lireLieu('contact');
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) {
  const vues = new Set(), cas = [], J = joueurALame(plan, g); let P0 = null, coupe = -9999; reglerVolets('');
  partieEcranJ2('contact', g, { decider: J.decider, suivre: P => { P0 = P; for (const e of evenements(P)) if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR) coupe = mondeDe(P).tic - 1; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); if (v.tic % 10 !== 9 || m.organismes[AZUR] === undefined) return;
    for (const cote of [AZUR, JOUEUR]) for (const q of partsSansCoeur(m, cote)) {
      if (!q.droit || v.tic - q.depuis < 20 || v.tic - q.depuis > 60 || q.cellules.some(i => vues.has(`${q.depuis}/${i}`))) continue;
      const nVues = q.cellules.filter(i => v.proprio[i] === cote).length; if (nVues === 0) continue;
      for (const i of q.cellules) vues.add(`${q.depuis}/${i}`);
      const T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0);
      cas.push({ cote, depuis: q.depuis, tranchee: q.depuis - coupe >= 0 && q.depuis - coupe <= 10, tic: v.tic, tm: m.tic, n: q.cellules.length, vues: nVues, flocon: q.flocon, cellules: q.cellules, G: cote === AZUR ? gestesSur(m, v, q) : { ecart: 0, C: {} }, T0, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length });
    }
  } });
  for (const { T0, cellules, G, tm, ...x } of cas) { const { C, ...h } = G; console.log(JSON.stringify({ plan, g, ...x, ...h, r: Object.fromEntries(jeux.map(v => [v, Object.fromEntries([['rien', null], ...Object.entries(C)].map(([k, c]) => [k, c === null && k !== 'rien' ? null : rejouer(lieu, T0, x.depuis, cellules, c, tm + 20, v, x.cote)]))])) })); }
}
