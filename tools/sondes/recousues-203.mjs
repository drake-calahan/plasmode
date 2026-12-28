// Sonde de la décision 203 (d) du J3 (cahier § 0.85) : « ma coupe a-t-elle tenu ? » Après chaque trait de la Lame du joueur chez Azur, la part qu'il détache du cœur (les
// cellules qu'un vrai cœur atteignait juste avant et n'atteint plus juste après) est suivie dans le monde, seconde par seconde, sans rien du code de l'écran :
//   recousue  la moitié au moins de ce qui en reste est de nouveau atteinte par un vrai cœur ; `par` : 'breche' (sans les cellules à trois du trait, elle ne l'est plus) ou 'ailleurs' ;
//   coeur     un second cœur y bat          perdue  il n'en reste plus une cellule          fin   la partie finit avant
// Le plan `trancher` gagne d'habitude dans les secondes qui suivent sa coupe : on ne voit pas ce qu'elle devient. `<plan>+lame` ajoute à un plan, toutes les quarante secondes
// de contact, un trait permis pris au hasard (de la graine) parmi ceux qui détachent quinze cellules au moins : un joueur qui tranche un bras, sans chercher celui qui affame.
//   node tools/sondes/recousues-203.mjs [--graines 1-40] [--plans trancher,vivres+lame,assaut+lame,attendre3+lame] [--part 5]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
/** Les cellules d'Azur que ses vrais cœurs atteignent de proche en proche ; `sauf(i)` : comme si cette cellule n'était à personne. */
export function atteintes(m, sauf = () => false) {
  const L = m.L, P = m.proprio, S = new Set(m.organismes[AZUR].etat.coeurs.filter(c => c.provisoire !== 1 && c.cellule >= 0).map(c => c.cellule));
  const libre = j => m.mur[j] === 0 && (P[j] === 0 || P[j] === AZUR);
  for (const i of S) for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (P[j] !== AZUR || sauf(j) || S.has(j) || (dx !== 0 && dy !== 0 && !(libre(i + dx) && libre(i + dy * L)))) continue; S.add(j); }
  return S;
}
// un trait permis, de quatre cellules, qui détache quinze cellules au moins ; `hasard()` choisit
export function traitAuHasard(m, v, hasard) {
  const L = m.L, A = atteintes(m), bord = [...A].filter(i => (v.proprio[i] === AZUR)), D = Math.SQRT1_2;
  for (let essai = 0; essai < 60 && bord.length > 0; essai++) {
    const i = bord[Math.floor(hasard() * bord.length)], [nx, ny] = [[1, 0], [0, 1], [D, D], [D, -D]][Math.floor(hasard() * 4)], x = i % L, y = (i / L) | 0;
    const c = { type: 'couper', cible: AZUR, x0: Math.round(x - 2 * nx), y0: Math.round(y - 2 * ny), x1: Math.round(x + 2 * nx), y1: Math.round(y + 2 * ny) };
    if (refusCoupe(v, c) !== 0) continue; const ote = auTrait(c, L, 1.5), B = atteintes(m, ote);
    if (m.organismes[AZUR].etat.coeurs.some(h => ote(h.cellule))) continue;
    if ([...A].filter(j => !B.has(j) && !ote(j)).length >= 15) return c;
  }
  return null;
}
const alea = g => { let s = (g * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const auTrait = (c, L, r) => i => { const x = i % L, y = (i / L) | 0, ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy, t = uu > 0 ? Math.max(0, Math.min(1, ((x - c.x0) * ux + (y - c.y0) * uy) / uu)) : 0; return Math.hypot(x - c.x0 - t * ux, y - c.y0 - t * uy) <= r; };

/** Le joueur d'un plan, ou de `<plan>+lame` : { decider, voir(vue, monde) } pour partieEcranJ2. */
export function joueurALame(plan, graine) {
  const [nom, lame] = plan.split('+'), joueur = joueurDePlan(nom), hasard = alea(graine); let trait = null, avant = -9999;
  return { decider: (o, sortie) => { joueur(o, sortie); if (trait !== null) { sortie.push(trait); trait = null; } return sortie.length; },
    voir: (v, m) => { if (lame === undefined || m === null || v.tic % 60 !== 9 || v.tic - avant < 400 || m.organismes[AZUR] === undefined) return; trait = traitAuHasard(m, v, hasard); if (trait !== null) avant = v.tic; } };
}

export function mesurerRecousues(plan, graine, { part = 5 } = {}) {
  const J = joueurALame(plan, graine), coupes = []; let pose = false, der = 0, m = null;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, voir: v => J.voir(v, m), suivre: P => {
    m = mondeDe(P); der = m.tic - 1; evenements(P);
    if (!pose) { pose = true; const couper = m.executeurs.couper;
      m.executeurs.couper = (m, c) => {
        if (c.org !== JOUEUR || c.cible !== AZUR || m.organismes[AZUR].n === 0) { couper(m, c); return; }
        const A = atteintes(m), n = m.organismes[AZUR].n; couper(m, c); const B = atteintes(m), q = [...A].filter(i => m.proprio[i] === AZUR && !B.has(i));
        if (n !== m.organismes[AZUR].n) coupes.push({ tic: m.tic, c: { x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }, tuees: n - m.organismes[AZUR].n, detachees: q.length, cellules: q, ...(q.length < part ? { issue: 'rien' } : {}) });
      };
    }
    for (const k of coupes) {
      if (k.issue !== undefined || der % 10 !== 9) continue;
      const la = k.cellules.filter(i => m.proprio[i] === AZUR), A = atteintes(m), dedans = la.filter(i => A.has(i)).length;
      if (la.length === 0) { k.issue = 'perdue'; k.fin = der; }
      else if (dedans * 2 >= la.length) { k.issue = 'recousue'; k.fin = der; const B = atteintes(m, auTrait(k.c, m.L, 3)); k.par = la.filter(i => B.has(i)).length * 2 >= la.length ? 'ailleurs' : 'breche'; k.reste = la.length; }
      else if (k.coeur === undefined && m.organismes[AZUR].etat.coeurs.some(h => h.provisoire === 1 && la.includes(h.cellule))) k.coeur = der;
    }
  } });
  return { plan, graine, issue: p.issue, coupes: coupes.map(({ cellules, c, ...k }) => ({ ...k, issue: k.issue ?? 'fin', duree: ((k.fin ?? der) - k.tic) / 10, ...(k.coeur === undefined ? {} : { coeur: (k.coeur - k.tic) / 10 }) })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'trancher').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerRecousues(plan, g, { part: Number(lire('part', 5)) })));
}
