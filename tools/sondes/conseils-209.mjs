// PLASMODE v2 — décision 209 (209-1, cahier du J3, § 0.91 ; docs/v2/s1/lot-t2b-6.md) : ce qu'une proposition de l'écran annonce arrive-t-il, dans la minute, à qui ne la suit pas ?
// Un joueur qui joue sans rien suivre (le plan `vivres` à Premier contact, l'automate à l'écran au Détour) ; à chaque proposition montrée, ce que la partie devient :
//   dabord : l'épingle montrée, « celle que rien ne sert » : la distance de ton corps à elle, seconde par seconde. Vrai : en une minute, il ne s'en approche pas de plus de trois cellules
//            et ne l'atteint pas. Avec --fige, ce joueur laisse ses Appels comme ils sont une minute : une épingle qui disparaît est usée, faute d'un pas, et l'avis disait vrai ; sans lui,
//            elle a pu être levée, et avant trente secondes on ne sait pas. --obeit : il fait le geste deux secondes après, pour voir s'il y mène le bras (`atteint`).
//   coeur  : le cœur montré : ses pouls de faim. Vrai : affamé la moitié de la minute au moins, ou mort.
//   relier : la coupe annoncée. Vrai : à l'heure dite, la cellule montrée n'est plus à toi.
//   route  : l'Appel montré. Vrai : une minute après, ton corps n'y est pas.
//   tenir  : le bras montré. Vrai : dans la minute, la cellule montrée n'est plus à toi, ou ton corps relié perd un tiers de ce qui est autour (25 cellules).
//   lever  : le bras tenu. Vrai : pendant une minute, la cellule montrée reste à toi. Aucun de ces joueurs ne pose [Tenir] : c'est rendre-209.mjs qui le mesure, l'épingle levée.
//
//   node tools/sondes/conseils-209.mjs [--lieu contact] [--graines 1-60] [--fige | --obeit]   une ligne par proposition montrée, puis une ligne par partie
//   node tools/sondes/conseils-209.mjs --resumer f.jsonl [g.jsonl …]          par lieu et par proposition : combien, combien de vraies
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { suivreEcran, REACTION } from './suivre-ecran.mjs';
import { soumettreJoueur } from '../../src/jeu/partie.js';
import { FAIM_AFFAME } from '../../src/interface/observer.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_TYPE, OR_LARGEUR, OR_SERVIE, OR_DABORD, CO_LIGNES, CO_LARGEUR, CO_X, CO_Y, CO_FAIM, CO_TRESOR, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, GI_RESTE, JOUEUR, VIDE } from '../../src/interface/lecteur-trame.js';

const MINUTE = 600, SUITE = 2400;
const distance = (v, x, y) => { let d = Infinity; for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) { const a = Math.max(Math.abs(i % v.W - x), Math.abs(Math.floor(i / v.W) - y)); if (a < d) d = a; } return d === Infinity ? 999 : d; };
const autour = (v, x, y) => { let n = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (v.proprio[(y + b) * v.W + x + a] === JOUEUR) n++; return n; };
const taille = v => { let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) n++; return n; };
function epingles(v) {
  const l = [];
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR, o = r * OR_LARGEUR; if (v.epingles[b + EP_NUMERO] === VIDE) continue; const x = v.epingles[b + EP_X], y = v.epingles[b + EP_Y]; l.push({ n: v.epingles[b + EP_NUMERO], x, y, type: v.epingles[b + EP_TYPE], age: v.tic - v.epingles[b + EP_T0], sert: v.ordres[o + OR_SERVIE], dabord: v.ordres[o + OR_DABORD], d: distance(v, x, y) }); }
  return l;
}
const flocons = v => { const l = []; for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (v.gisements[b + GI_NUMERO] >= 0) l.push([v.gisements[b + GI_X], v.gisements[b + GI_Y], Math.round(v.gisements[b + GI_RESTE])]); } return l; };
function coeurs(v) { const l = []; for (let r = 0; r < CO_LIGNES; r++) { const c = r * CO_LARGEUR; if (v.coeurs[c + CO_X] >= 0) l.push([v.coeurs[c + CO_X], v.coeurs[c + CO_Y], v.coeurs[c + CO_FAIM], Math.round(v.coeurs[c + CO_TRESOR])]); } return l; }

/** Une partie de `lieu` où personne ne suit l'écran : `{ issue, avis }`, un avis par proposition montrée. `fige` (Premier contact) : l'avis de D'abord lu, ce joueur laisse
 * ses Appels comme ils sont une minute ; `obeit` : il lui donne « d'abord », REACTION tics après, et ne fait rien d'autre. `atteint` : le bras y est, dans la minute. */
export function conseilsDe(lieu, graine, { duree = null, fige = false, obeit = false } = {}) {
  const S = suivreEcran(lieu, { suit: false }), avis = []; let vus = 0, tic = 0, laisse = -Infinity, P = null, du = null;
  const plan = lieu === 'contact' ? joueurDePlan('vivres') : null, decider = plan && Object.assign((o, sortie) => { if (fige && o.tic < laisse) { sortie.length = 0; return 0; } return plan(o, sortie); }, plan);
  const p = partieEcranJ2(lieu, graine, { duree, ...(plan ? { decider } : {}), suivre: (q, ev) => { P = q; S.suivre(q, ev); }, voir: v => {
    S.voir(v); tic = v.tic;
    for (; vus < S.propositions.length; vus++) { const q = S.propositions[vus]; if (q.id === 'dabord') { laisse = q.tic + MINUTE; du = q; } avis.push({ lieu, graine, ...(fige ? { fige } : {}), id: q.id, tic: q.tic, x: q.x, y: q.y, n: taille(v), epingles: epingles(v), flocons: flocons(v), coeurs: coeurs(v), d: [], sert: [], faim: [], a: [autour(v, q.x, q.y)], mien: [], n60: null }); }
    if (obeit && du !== null && v.tic >= du.tic + REACTION) { const e = epingles(v).find(q => q.x === du.x && q.y === du.y); if (e !== undefined) soumettreJoueur(P, { type: 'prioriser', epingle: e.n }); du = null; }
    if (v.tic % 10 !== 0) return;
    for (const a of avis) {
      const t = v.tic - a.tic; if (t <= 0 || t > SUITE) continue;
      if (a.id === 'relier' || t <= 2 * MINUTE) a.mien.push(v.proprio[a.y * v.W + a.x] === JOUEUR ? 1 : 0);
      if (t > 2 * MINUTE) continue;
      a.a.push(autour(v, a.x, a.y)); if (a.n60 === null && t >= MINUTE) a.n60 = taille(v);
      if (a.id === 'dabord' || a.id === 'route') { const e = epingles(v).find(q => q.x === a.x && q.y === a.y); a.d.push(distance(v, a.x, a.y)); a.sert.push(e === undefined ? -1 : e.sert); }
      if (a.id === 'coeur') { let c = null; for (const q of coeurs(v)) if (c === null || Math.hypot(q[0] - a.x, q[1] - a.y) < Math.hypot(c[0] - a.x, c[1] - a.y)) c = q; a.faim.push(c === null ? 99 : c[2]); }
    }
  } });
  for (const a of avis) if (a.id === 'dabord') a.atteint = a.d.slice(0, MINUTE / 10).some(d => d <= 2);
  return { issue: p.issue, fin: tic, avis };
}
/** L'avis disait-il vrai ? true, false, ou null (la partie finit avant qu'on le sache). */
export function vrai(a, fin) {
  const minute = fin - a.tic >= MINUTE, S = MINUTE / 10;
  if (a.id === 'dabord') {
    const e = a.epingles.find(q => q.x === a.x && q.y === a.y), la = a.sert.slice(0, S), partie = la.indexOf(-1), n = partie < 0 ? la.length : partie;
    if (e === undefined) return null;
    const d = [e.d, ...a.d.slice(0, Math.max(1, n))];
    if (e.d - Math.min(...d) > 3 || (e.d > 2 && d.at(-1) <= 2)) return false;
    return partie < 0 ? (minute ? true : null) : a.fige || n >= S / 2 ? true : null;
  }
  if (a.id === 'route') { const k = a.d.slice(0, S).findIndex(d => d <= 2); return k >= 0 ? false : minute ? true : null; }
  if (a.id === 'coeur') return !minute ? null : a.faim.slice(0, S).filter(f => f >= FAIM_AFFAME).length >= S / 2;
  if (a.id === 'relier') { const k = a.mien.indexOf(0); return k >= 0 ? true : fin - a.tic >= SUITE - 10 ? false : null; }
  if (a.id === 'lever') return a.mien.slice(0, S).includes(0) ? false : minute ? true : null;
  if (a.id === 'tenir') return a.mien.slice(0, S).includes(0) || a.a.slice(0, S + 1).some(n => n < a.a[0] * 2 / 3) ? true : minute ? false : null;
  return null;
}
export function resumer(l) {
  const r = {};
  for (const a of l) if (a.id !== undefined) { const o = r[`${a.lieu} ${a.id}`] ??= { avis: 0, vrais: 0, faux: 0, inconnus: 0 }, v = a.vrai; o.avis++; if (v === null) o.inconnus++; else if (v) o.vrais++; else o.faux++; }
  for (const o of Object.values(r)) o.part = o.vrais + o.faux === 0 ? null : Math.round(100 * o.vrais / (o.vrais + o.faux));
  return { resume: true, parties: l.filter(a => a.partie).length, ...r };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const k = process.argv.indexOf('--resumer');
  if (k >= 0) console.log(JSON.stringify(resumer(process.argv.slice(k + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))))));
  else {
    const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; }, [a, b = a] = lire('graines', '1-60').split('-').map(Number), lieu = lire('lieu', 'contact');
    for (let g = a; g <= b; g++) { const { issue, fin, avis } = conseilsDe(lieu, g, { fige: process.argv.includes('--fige') || process.argv.includes('--obeit'), obeit: process.argv.includes('--obeit') }); for (const q of avis) console.log(JSON.stringify({ ...q, vrai: vrai(q, fin) })); console.log(JSON.stringify({ partie: true, lieu, graine: g, etat: issue.etat, fin, avis: avis.length })); }
  }
}
