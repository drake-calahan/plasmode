// Sonde du lot T3-3 (décision 242 b, cahier § 0.129) : l'aperçu de la Lame annonce le second cœur qui va naître ; est-ce vrai ?
// Une partie se joue (un plan de Premier contact, ou un lieu) ; toutes les 40 s, des traits permis pris au hasard, chez la rivale et dans le corps du joueur, qui détachent une part. L'aperçu
// (fantome.js) les joue ; puis une autre jumelle, où les rivales décident comme dans la partie, joue la même coupe 26 s sans un geste du joueur : un second cœur y naît-il, où et quand ?
//   promis au bout du pouls, avant que l'aperçu continue jusqu'à la naissance
//   dit    { dans, touche } : dans combien de tics l'aperçu l'annonce, une fois fini, et si le contact fait recommencer l'attente ; null, rien
//   vrai   dans combien de tics il naît, dans la part que cette coupe a détachée ; null, aucun en 26 s
//   vues   les cellules de la part que le joueur voit, sur `part`
//   nice -n 19 node tools/sondes/apercu-second-t33.mjs [--graines 3848-3850] [--plans vivres,trancher,assaut,attendre3,detour,lampe,dedale] [--traits 2]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { copierDans, creerJumelle, mondeDe } from '../../src/jeu/partie.js';
import { annulerFantome, avancerFantome, lancerFantome } from '../../src/jeu/fantome.js';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { joueurDePlan, PLANS } from './plans-contact.mjs';

const JOUEUR = 1, PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]], D = Math.SQRT1_2;
const alea = g => { let s = (g * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Les cellules de `id` que ses cœurs atteignent de proche en proche. Relu dans le monde, sans rien de l'aperçu. */
function atteintes(m, id) {
  const L = m.L, P = m.proprio, S = new Set(m.organismes[id].etat.coeurs.filter(c => c.cellule >= 0).map(c => c.cellule)), libre = j => m.mur[j] === 0 && (P[j] === 0 || P[j] === id);
  for (const i of S) for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (P[j] !== id || S.has(j) || (dx !== 0 && dy !== 0 && !(libre(i + dx) && libre(i + dy * L)))) continue; S.add(j); }
  return S;
}
/** Ce que devient cette coupe : { vrai, ou, part } ; `duree` tics, sans un geste du joueur. */
export function suite(P, J, c, duree = 260) {
  copierDans(J, P); const m = J.monde, id = c.cible > 0 ? c.cible : JOUEUR, avant = atteintes(m, id), L = m.L; soumettre(m, { ...c, org: JOUEUR });
  avancer(m); m.evenements.length = 0; const apres = atteintes(m, id), part = [...avant].filter(i => m.proprio[i] === id && !apres.has(i)), S = new Set(part);
  for (let t = 2; t <= duree; t++) {
    avancer(m);
    for (const e of m.evenements) if (e.type === 'coeurProvisoire' && e.org === id && S.has(e.cellule)) { m.evenements.length = 0; return { vrai: t, ou: [e.cellule % L, (e.cellule / L) | 0], part }; }
    m.evenements.length = 0;
    // la part pousse et se retire : ce qui touche une de ses cellules, sans cœur, en est
    if (t % 10 === 9) { const corps = new Set([...S].filter(i => m.proprio[i] === id && m.tDelie[i] >= 0).map(i => m.corps[i])); const o = m.organismes[id]; if (corps.size > 0) for (let a = 0; a < o.n; a++) if (corps.has(m.corps[o.liste[a]])) S.add(o.liste[a]); }
  }
  return { vrai: null, ou: null, part };
}
/** Un trait permis, de quatre cellules, qui part d'une cellule vue de `id`. */
function trait(m, v, id, hasard) {
  const o = m.organismes[id], L = m.L; if (o === undefined || o.n === 0) return null;
  for (let e = 0; e < 200; e++) {
    const i = o.liste[Math.floor(hasard() * o.n)]; if (v.proprio[i] !== id) continue;
    const [nx, ny] = [[1, 0], [0, 1], [D, D], [D, -D]][Math.floor(hasard() * 4)], x = i % L, y = (i / L) | 0;
    return { type: 'couper', cible: id, x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny) };
  }
  return null;
}
export function mesurerApercuSecond(quoi, graine, { traits = 2, essais = 12, minimum = 15 } = {}) {
  const plan = Object.hasOwn(PLANS, quoi), hasard = alea(graine), L = []; let P0 = null, J = null;
  partieEcranJ2(plan ? 'contact' : quoi, graine, { ...(plan ? { decider: joueurDePlan(quoi) } : {}), suivre: P => { P0 = P; }, voir: v => {
    if (v.tic % 400 !== 209) return; const m = mondeDe(P0); if (v.tic !== m.tic - 1) return; J ??= creerJumelle(P0);
    for (let id = 1; id < m.organismes.length; id++) for (let k = 0, e = 0; k < traits && e < essais; e++) {
      const c = trait(m, v, id, hasard); if (c === null) break;
      const F = lancerFantome(P0, c, {}); if (F.refus !== 0) { annulerFantome(F); continue; }
      while (!F.fini || F.suite) avancerFantome(F, 1e9);
      const dit = F.second > 0 ? { dans: F.second, touche: F.secondTouche } : null, promis = F.promis; annulerFantome(F);
      const s = suite(P0, J, c); if (s.part.length < minimum) continue; k++;
      L.push({ quoi, graine, tic: v.tic, org: id, promis, dit, vrai: s.vrai, ou: s.ou, part: s.part.length, vues: s.part.filter(i => v.proprio[i] === id).length });
    }
  } });
  return L;
}

/** Le compte d'un relevé, `tien` (tes parts) et `rivale` : n, les parts coupées ; dits, ce que l'aperçu annonce ; nes, celles où un cœur naît, à une seconde près de l'heure dite ; promis, ce que la règle promettait au bout du pouls ;
 * tus, promis puis tus parce que l'aperçu n'a vu naître personne ; oublis, un cœur naît sans un mot ; touches, l'aperçu dit que ton contact bloque, et bloques, aucun n'y naît en 26 s. */
export function resumer(L) {
  const r = {};
  for (const l of L) {
    const q = r[l.org === JOUEUR ? 'tien' : 'rivale'] ??= { n: 0, dits: 0, nes: 0, promis: 0, tus: 0, oublis: 0, touches: 0, bloques: 0 }; q.n++; if (l.promis > 0) q.promis++;
    if (l.dit === null) { if (l.promis > 0) q.tus++; if (l.vrai !== null) q.oublis++; } else if (l.dit.touche) { q.touches++; if (l.vrai === null) q.bloques++; } else { q.dits++; if (l.vrai !== null && Math.abs(l.vrai - l.dit.dans) <= 10) q.nes++; }
  }
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '3848').split('-').map(Number);
  for (const q of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) for (const l of mesurerApercuSecond(q, g, { traits: +lire('traits', 2) })) console.log(JSON.stringify(l));
}
