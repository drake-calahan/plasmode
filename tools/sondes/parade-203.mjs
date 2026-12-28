// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-2, la parade) : quand une part d'Azur, coupée de son cœur, va recevoir un second cœur, quel geste du joueur
// l'empêche ? Un plan joue Premier contact ; à chaque part d'Azur que le joueur voit, le monde est copié, puis rejoué sans autre ordre du joueur que le geste
// essayé, donné `reaction` tics après la copie. Sans geste, si un second cœur y naît, chaque geste est compté : naissance empêchée ou non, et ce qu'il coûte.
//   lame      le trait de la Lame, permis à cet instant, qui laisse le moins de ce qui peut faire un cœur (quinze cellules d'un bloc, sur un flocon) ;
//   lames     le même, puis un second trait sur ce qui reste (deux Appels libres) ;
//   milieu    un trait de quatre cellules en travers du milieu de la part (ce que tracerait un joueur qui ne compte pas) ;
//   morsure   une Morsure sur la cellule de la part la plus proche du corps ;
//   flocon    un Appel sur le flocon qu'elle touche ;     part   un Appel sur la cellule du milieu de la part ;
//   breche    un Appel dans la brèche : au milieu de la plus courte distance entre la part et le corps de son cœur.
// Fin de la part : 'ne' (un cœur y naît), 'recousue' (son corps la rejoint : pas de second cœur, mais Azur la garde), 'morte', 'petite', 'faim' (plus de flocon dessous).
// `--recousues` : les parts qui, sans geste, se recousent (celles que le contact a usées) sont essayées aussi : quel geste les en empêche ?
//   node tools/sondes/parade-203.mjs [--recousues] [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…] [--reactions 20,80]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, copierEtat, evenements, mondeDe, prendreTrame, rendreTrame, restaurerPartie, tailleEtat } from '../../src/jeu/partie.js';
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
    flocon: G === null ? null : { type: 'appeler', x: G.x, y: G.y }, part: { type: 'appeler', x: px, y: py }, breche: B === null ? null : { type: 'appeler', x: B.x, y: B.y } }, trou: B === null ? null : +Math.sqrt(B.d).toFixed(1) };
}

// ce que le joueur a : le sucre de ses cœurs, et la matière de son corps
const avoir = m => { const o = m.organismes[JOUEUR]; let s = 0, b = 0; for (const c of o.etat.coeurs) s += c.tresor[0]; for (let a = 0; a < o.n; a++) b += m.m[o.liste[a]]; return { tresor: +s.toFixed(1), corps: +b.toFixed(1) }; };
// rejoue depuis la copie, avec `commande` à `quand` ; ce que devient la part née sans cœur à `depuis`
function rejouer(lieu, T0, depuis, cellules, commande, quand) {
  const P = restaurerPartie(lieu, T0, { queue: (commande === null ? [] : [commande].flat()).map(c => ({ tic: quand, commande: { org: JOUEUR, ...c } })) }), m = mondeDe(P), S = new Set(cellules), fin = depuis + DELAI + APRES;
  const pres = i => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (S.has(i + dx + dy * m.L)) return true; return false; };
  let sort = null, tic = null, refus = null, n = [null, null], S1 = null;
  while (m.tic < fin) {
    avancerPartie(P, 1); for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer ?? q);
    const t = m.tic - 1;
    for (const e of evenements(P)) { if (e.type === 'refus' && e.org === JOUEUR) refus = `${e.commande} : ${e.raison}`; if (e.type === 'coeurProvisoire' && e.org === AZUR && pres(e.cellule) && sort !== 'ne') { sort = 'ne'; tic = t; } }
    if (t === depuis + DELAI + 1) { n = [m.organismes[JOUEUR].n, m.organismes[AZUR].n]; S1 = avoir(m); }
    if (m.etat.lieu.issue.etat !== 'enCours') break;
  }
  if (sort === null) {   // sans naissance : ce qu'il reste d'elle au tic de la fin
    const la = cellules.filter(i => m.proprio[i] === AZUR), q = partsSansCoeur(m, AZUR).filter(p => p.cellules.some(i => S.has(i)));
    const unies = la.filter(i => m.tDelie[i] < 0).length; tic = m.tic - 1;
    sort = la.length === 0 ? 'morte' : unies * 2 > la.length ? 'recousue' : q.some(p => p.droit && p.flocon > 0) ? 'attend' : q.some(p => p.droit) ? 'faim' : 'petite';
  }
  return { sort, tic: tic - depuis, ...(refus === null ? {} : { refus }), n, a: S1 };
}

/** Une partie : les parts d'Azur vues, et pour chacune ce que fait chaque geste, à chaque `reaction` après sa copie (deux secondes après la coupure). */
export function mesurerParade(plan, graine, reactions = [20, 80], recousues = false) {
  const lieu = lireLieu('contact'), vues = new Set(), cas = [], J = joueurALame(plan, graine); let P0 = null, coupe = -9999;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => { P0 = P; for (const e of evenements(P)) if (e.type === 'coupe' && e.org === AZUR && e.attaquant === JOUEUR) coupe = mondeDe(P).tic - 1; }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); if (v.tic % 10 !== 9 || m.organismes[AZUR] === undefined) return;
    for (const q of partsSansCoeur(m, AZUR)) {
      if (!q.droit || v.tic - q.depuis < 20 || v.tic - q.depuis > 60 || q.cellules.some(i => vues.has(`${q.depuis}/${i}`))) continue;
      const nVues = q.cellules.filter(i => v.proprio[i] === AZUR).length; if (nVues === 0) continue;
      for (const i of q.cellules) vues.add(`${q.depuis}/${i}`);
      const T0 = new ArrayBuffer(tailleEtat(P0)); copierEtat(P0, T0); cas.push({ depuis: q.depuis, tranchee: q.depuis - coupe >= 0 && q.depuis - coupe <= 10, tic: v.tic, tm: m.tic, n: q.cellules.length, vues: nVues, cellules: q.cellules, G: gestesSur(m, v, q), T0, libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length });
    }
  } });
  return { plan, graine, issue: p.issue, parts: cas.map(({ T0, cellules, G, tm, ...x }) => {
    const base = rejouer(lieu, T0, x.depuis, cellules, null, 0), { C, ...g } = G;
    if (base.sort !== 'ne' && !(recousues && base.sort === 'recousue')) return { ...x, ...g, base };
    return { ...x, ...g, base, essais: reactions.map(r => ({ r, ...Object.fromEntries(Object.entries(C).map(([k, c]) => [k, c === null ? null : rejouer(lieu, T0, x.depuis, cellules, c, tm + r)])) })) };
  }) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number), reactions = lire('reactions', '20,80').split(',').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerParade(plan, g, reactions, process.argv.includes('--recousues'))));
}
