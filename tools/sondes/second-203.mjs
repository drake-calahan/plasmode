// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-1, le second cœur) : combien de seconds cœurs naissent par partie, pour Azur et pour le joueur, ce que le
// joueur voyait de la part coupée pendant les dix-huit secondes d'avant, et ce qu'ils changent. Le monde y est lu seconde par seconde, sans rien du code de
// l'écran ; ce que le joueur voit est lu dans sa trame (champ 3, masque de pénombre).
//
// Une part : un corps sans cœur, trente cellules au moins à sa coupure (la règle lui donne alors droit à un cœur, coeur.js), suivie jusqu'à sa fin :
//   ne        un cœur y naît (180 tics après la coupure au plus tôt, si elle touche un flocon qui n'est pas vide)
//   recousue  elle a rejoint un corps qui a un cœur          morte   plus une de ses cellules          petite  sous quinze cellules, elle perd son droit
//   fin       la partie finit avant
// `sans` : les organismes dont aucun second cœur ne naît (le droit de leurs cellules est effacé chaque tic) ; la même graine avec et sans dit ce qu'il change.
//   node tools/sondes/second-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3 | lampe | …] [--sans 2] [--paires]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { joueurDePlan, PLANS } from './plans-contact.mjs';

const JOUEUR = 1, DELAI = 180, PART_NEE = 30;
/** Les parts sans cœur de l'organisme `id`, au tic présent : { cellules, depuis, droit, flocon } ; `flocon` : ses cellules sur un flocon qui n'est pas vide. */
export function partsSansCoeur(m, id) {
  const org = m.organismes[id], P = new Map();
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if (m.tDelie[i] < 0) continue;
    const c = m.corps[i], p = P.get(c) ?? { cellules: [], depuis: Infinity, droit: false, flocon: 0 };
    p.cellules.push(i); p.depuis = Math.min(p.depuis, m.tDelie[i]); if (m.droitProvisoire[i] === 1) p.droit = true;
    const g = m.gisement[i]; if (g !== 0 && !m.etat.gisements[g].epuise) p.flocon++; P.set(c, p);
  }
  return [...P.values()];
}

const PAS8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
/** (Lot T2b-7, décision 210-3) Une cellule d'un autre que `id` touche-t-elle cette part, par un passage sans mur ? Relu dans le monde, sans rien de l'écran ni de la règle ; `P` : les cellules d'avant le pas de contact, celles que la règle lit. */
export function partTouchee(m, id, cellules, P = m.proprio) {
  const { L, mur } = m;
  return cellules.some(i => PAS8.some(([x, y]) => { const j = i + x + y * L; return mur[j] === 0 && P[j] !== 0 && P[j] !== id && mur[i + x] === 0 && mur[i + y * L] === 0; }));
}

/** Joue `quoi` (un plan de Premier contact, ou un lieu) à `graine`. Rend { quoi, graine, issue, merci, parts } ; `suivre(P, m, evenements)`, après chaque tic. `par` : qui a coupé la part (0 : personne, elle s'est usée ou rompue). */
export function mesurerSeconds(quoi, graine, { sans = [], fin = null, suivre = null } = {}) {
  const plan = Object.hasOwn(PLANS, quoi), parts = [], vives = []; let m = null, coupe = null, merci = null;
  const lire = () => {
    // chaque part de cette seconde prend la suite de celle d'avant dont elle garde le plus de cellules
    const t = m.tic - 1, prises = new Set();
    for (const id of [1, 2]) {
      if (m.organismes[id] === undefined) continue;
      for (const q of partsSansCoeur(m, id)) {
        let mieux = null, n = 0; const S = new Set(q.cellules);
        for (const p of vives) { if (p.org !== id || prises.has(p)) continue; let k = 0; for (const i of p.cellules) if (S.has(i)) k++; if (k > n) { n = k; mieux = p; } }
        if (mieux === null) { if (!q.droit) continue; mieux = { org: id, depuis: q.depuis, n0: q.cellules.length, par: coupe !== null && t - coupe.tic <= 20 && coupe.cible === id ? coupe.par : 0, vues: [] }; parts.push(mieux); vives.push(mieux); }
        prises.add(mieux); mieux.cellules = q.cellules; mieux.droit = q.droit; mieux.flocon = q.flocon; mieux.vu = t;
      }
    }
    for (let k = vives.length - 1; k >= 0; k--) {
      const p = vives[k]; if (prises.has(p) && p.droit) continue; vives.splice(k, 1); p.tic = t; if (p.issue !== undefined) continue;
      const la = p.cellules.filter(i => m.proprio[i] === p.org);
      p.issue = prises.has(p) ? 'petite' : la.length === 0 ? 'morte' : la.some(i => m.tDelie[i] < 0) ? 'recousue' : 'petite';
    }
  };
  const p = partieEcranJ2(plan ? 'contact' : quoi, graine, { duree: fin, ...(plan ? { decider: joueurDePlan(quoi) } : {}), suivre: P => {
    m = mondeDe(P); const t = m.tic - 1, ev = evenements(P);
    for (const e of ev) {
      if (e.type === 'coupe') coupe = { tic: t, par: e.attaquant ?? e.org, cible: e.org };
      if (e.type === 'coeurProvisoire') { const q = vives.find(x => x.org === e.org && x.cellules.includes(e.cellule)); const n = q ?? { org: e.org, depuis: null, n0: null, par: 0, vues: [], cellules: [] }; if (!q) parts.push(n);
        Object.assign(n, { issue: 'ne', ne: t, coeur: e.cellule, n1: n.cellules.length, flocon1: n.flocon, objet: m.organismes[e.org].etat.coeurs[e.coeur] }); }
    }
    for (const x of parts) if (x.objet !== undefined && x.mort === undefined) { const o = m.organismes[x.org]; x.tresor = Math.max(x.tresor ?? 0, x.objet.tresor[0]); if (!o.etat.coeurs.includes(x.objet)) { x.mort = t; x.sort = ev.find(e => e.org === x.org && ['coeurFondu', 'coeurPerdu'].includes(e.type))?.type ?? '?'; } }
    if (merci === null && m.etatJ2?.mercis?.some(l => l.org === 2 && l.attaquant === JOUEUR && l.fin >= 0)) merci = t;
    if (t % 10 === 9) lire();
    for (const id of sans) { const o = m.organismes[id]; if (o) for (let a = 0; a < o.n; a++) m.droitProvisoire[o.liste[a]] = 0; }
    suivre?.(P, m, ev);
  }, voir: v => { if (v.tic % 10 !== 9) return; for (const x of vives) { let n = 0; for (const i of x.cellules) if (v.proprio[i] === x.org) n++; x.vues.push([v.tic, n, x.cellules.length]); } } });
  const der = m.tic - 1, L = parts.map(x => {
    const part = d => { const e = x.vues.filter(([t]) => t <= x.ne - d).at(-1); return e ? e[1] : null; };
    return { org: x.org, depuis: x.depuis, par: x.par, n0: x.n0, issue: x.issue ?? 'fin', tic: x.ne ?? x.tic ?? der, ...(x.issue === 'ne' ? { x: x.coeur % m.L, y: (x.coeur / m.L) | 0, n1: x.n1, flocon: x.flocon1,
      vu: { max: Math.max(0, ...x.vues.map(z => z[1])), a18: x.vues[0]?.[1] ?? null, a8: part(80), a1: part(10) }, vie: (x.mort ?? der) - x.ne, sort: x.sort ?? 'encore', tresor: +(x.tresor ?? 0).toFixed(1) }
      : { attendu: x.depuis + DELAI, flocon: x.flocon, vuMax: Math.max(0, ...x.vues.map(z => z[1])) }) };
  });
  return { quoi, graine, ...(sans.length > 0 ? { sans } : {}), issue: p.issue, merci, cellules: [1, 2].map(id => m.organismes[id]?.n ?? 0), parts: L };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number), sans = lire('sans', '').split(',').filter(Boolean).map(Number), paires = process.argv.includes('--paires');
  for (const quoi of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) {
    const r = mesurerSeconds(quoi, g, { sans }); console.log(JSON.stringify(r));
    if (paires) for (const id of [1, 2]) if (r.parts.some(p => p.org === id && p.issue === 'ne')) console.log(JSON.stringify(mesurerSeconds(quoi, g, { sans: [id] })));
  }
}
