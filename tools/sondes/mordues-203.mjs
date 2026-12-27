// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-4) : comment finit une Morsure du joueur, et l'écran le dit-il ? Un plan joue Premier contact ; pour chaque Morsure posée :
//   fin        `cible` : la cellule visée n'est plus à Azur, l'épingle part et l'Appel revient ; `usee` : l'événement de la règle ; `levee` : le joueur l'a retirée ; `autre` ; `jeu` : la fin ;
//   mort       l'étape du tic où la cellule visée est morte (contacts : la force du joueur l'a fait céder ; intentions, enterrer… : autre chose) ;
//   voisine    une cellule du joueur la touchait au dernier pas ;   dit   ce que l'écran en dit sur la carte ; `dits` : chaque mot de Morsure prise, vrai ou faux.
//   node tools/sondes/mordues-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { TYPE_MORSURE } from '../../src/logique/intention.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { joueurALame } from './recousues-203.mjs';

const JOUEUR = 1;

/** Une partie : { plan, graine, morsures: [{ n, x, y, pose, finie, fin, mort, voisine, dit }], faux }. */
export function mesurerMordues(plan, graine) {
  const J = joueurALame(plan, graine), r = creerRessenti(), suivies = new Map(), finies = [], faux = []; let P0 = null, pose = false, etape = '', morts = new Map(), ordres = [], neuves = [], usees = new Set();
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => {
    P0 = P; const m = mondeDe(P), t = m.tic - 1, L = m.L;
    if (!pose) {
      pose = true; for (const e of m.etapes) { const f = e.fonction; e.fonction = (...a) => { etape = e.nom; return f(...a); }; }
      m.deces.push((monde, org, i) => { let v = false; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === JOUEUR) v = true; morts.set(i, { etape, voisine: v, t: monde.tic, org: org.id }); });
      for (const [type, f] of Object.entries(m.executeurs)) if (typeof f === 'function') m.executeurs[type] = (monde, c) => { if (c.org === JOUEUR) ordres.push({ t: monde.tic, type: c.type, c: { ...c } }); return f(monde, c); };
    }
    for (const e of evenements(P)) if (e.type === 'morsureUsee' && e.org === JOUEUR) usees.add(e.epingle);
    const I = m.organismes[JOUEUR].etat.intentions, ici = new Set(); neuves = [];
    for (const k of I) if (k.type === TYPE_MORSURE) { ici.add(k.n); if (!suivies.has(k.n)) suivies.set(k.n, { n: k.n, i: k.y * L + k.x, x: k.x, y: k.y, cible: k.cible, pose: t }); }
    for (const [n, s] of suivies) if (!ici.has(n)) {
      suivies.delete(n); s.finie = t; const q = morts.get(s.i), leve = ordres.filter(o => o.t === t && !['appeler', 'pousser'].includes(o.type)).map(o => o.type);
      s.fin = usees.has(n) ? 'usee' : m.proprio[s.i] !== s.cible && q !== undefined && q.t >= s.pose ? 'cible' : leve.length > 0 ? leve.join('+') : 'autre'; s.mort = q?.etape ?? null; s.voisine = q?.voisine ?? null; s.depuis = q === undefined ? null : t - q.t; s.dit = null; finies.push(s); neuves.push(s);
    }
  }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); r.trame(v);
    for (const q of r.modele.parees) if (q.prise !== undefined && q.t0 === v.tic) {
      // une phrase pour toutes celles qui finissent là au même pouls : leur nombre se compte ici, dans le monde
      const texte = q.texte.replaceAll('\u00a0', ' '), S = finies.filter(s => s.dit === null && (s.x - q.x) ** 2 + (s.y - q.y) ** 2 <= 9 && v.tic - s.finie <= 1 && s.fin === 'cible' && (s.mort === 'contacts') === q.prise);
      if (S.length === 0 || S.length !== Number(/\d+/.exec(texte)?.[0] ?? 1)) faux.push([v.tic, q.x, q.y, texte, S.length]); for (const s of S) s.dit = texte;
    }
  } });
  for (const s of suivies.values()) finies.push({ ...s, fin: 'jeu' });
  return { plan, graine, issue: p.issue.etat, morsures: finies.map(({ i, ...s }) => s), faux };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerMordues(plan, g)));
}
