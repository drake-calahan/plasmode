// Lot T2b-16 (docs/v2/s1/lot-t2b-16.md, décision 238 e) : combien de temps chaque signe de la carte vit à l'écran, et ce qu'il devient, dans de vraies parties.
//   nice -n 19 node tools/sondes/vies-t2b16.mjs <eveil|lampe|detour|contact:<plan>> <a-b> [1400x966,823x707,390x844]
// Une ligne par partie et par taille. Une vie : du premier instant où le signe est montré au dernier, un trou de moins d'une seconde compris ; elle se compte en dixièmes de seconde du jeu. Par sorte :
// `n`, les vies ; `la`, les images où un signe de cette sorte est là ; `mot`, celles où l'un d'eux porte un mot ; `vies`, leurs durées ; `fins`, ce que le monde montre quand il s'en va ;
// `causes`, ce qui arrêtait le bras quand le signe est venu ; `dites`, les vies pendant lesquelles la ligne du bas a écrit « n'avance plus ».
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import * as F from '../../src/interface/lecteur-trame.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';

const JOUEUR = 1, TROU = 10, PAS = 5;
const epingle = (vue, n) => { const E = vue.epingles; for (let r = 0; r < F.EP_LIGNES; r++) if (E[r * F.EP_LARGEUR + F.EP_NUMERO] === n) return true; return false; };
/** Une rivale a-t-elle une cellule à trois cases de (x, y) au plus ? */
export function rivaleLa(vue, x, y, r = 3) {
  for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const a = x + u, b = y + v; if (a < 0 || b < 0 || a >= vue.W || b >= vue.H || u * u + v * v > r * r) continue; const p = vue.proprio[b * vue.W + a]; if (p > JOUEUR && p <= F.SO_LIGNES) return true; }
  return false;
}
/** La sorte d'un signe posé (signes.js, `pose`) : ce que le joueur voit de différent ; null, un mot seul ou une flèche. */
export function sorteDe(o) {
  if (o.nom === 'mot' || o.genre === 'combat') return null;
  if (o.genre === 'bras') return o.part >= 0 ? 'bras.fin' : `bras.${o.nom}`;
  if (o.genre === 'part') return `part.${o.azur ? 'azur' : 'toi'}`;
  return o.genre === 'coeur' ? 'coeur.goutte' : o.genre === 'ordreAzur' && o.dy > 0 ? 'ordreAzur.envers' : o.genre;
}
export async function mesurerVies(joueur, graine, { tailles = TAILLES, duree = null } = {}) {
  const [lieu, plan = null] = joueur.split(':'), M = await chargerEcran204(), R = tailles.map(() => ({ images: 0, muets: 0, unMuet: 0, coeurVu: 0, anneauSansLosange: 0, sortes: {} })), vives = tailles.map(() => new Map()); let derniere = null;
  const fin = (k, q, vue) => {
    const s = R[k].sortes[q.sorte]; s.vies.push(q.vu - q.de + PAS); let f = 'cache';
    if (vue === null) f = 'partie finie';
    else if (q.sorte.startsWith('bras')) { const suite = [...vives[k].values()].find(o => o !== q && o.numero === q.numero && o.sorte.startsWith('bras') && o.vu >= q.vu); f = !epingle(vue, q.numero) ? 'levee' : suite !== undefined ? suite.sorte : q.arrets.some(a => a.numero === q.numero) ? 'sans place' : 'repart'; }
    if (q.dite) s.dites++;
    if (vue !== null && (q.genre === 'mange' || q.genre === 'ordreAzur')) f = rivaleLa(vue, q.x, q.y) ? 'elle y est' : 'elle renonce';
    s.fins[f] = (s.fins[f] ?? 0) + 1;
  };
  const suivre = ({ k, vue, signes, scene, ressenti, ligne }) => {
    const c = R[k], V = vives[k], la = new Set(), dits = new Set(); derniere = vue; c.images++; let muets = 0; const dit = ligne !== null && ligne !== undefined && /n'avance plus/.test(typeof ligne === 'string' ? ligne : ligne.texte ?? '');
    const noter = (sorte, cle, mot, plus) => {
      const s = c.sortes[sorte] ??= { n: 0, la: 0, mot: 0, vies: [], fins: {}, causes: {}, dites: 0 }; if (!la.has(sorte)) { la.add(sorte); s.la++; } if (mot && !dits.has(sorte)) { dits.add(sorte); s.mot++; }
      const id = `${sorte}:${cle}`; let q = V.get(id); if (q === undefined) { s.n++; if (plus.cause) s.causes[plus.cause] = (s.causes[plus.cause] ?? 0) + 1; V.set(id, q = { sorte, de: vue.tic, vu: vue.tic, ...plus }); } q.vu = vue.tic; if (dit) q.dite = true; if (!mot) muets++;
    };
    for (const o of signes.pose) { const sorte = sorteDe(o); if (sorte !== null) noter(sorte, o.cle, o.texte !== null, { genre: o.genre, numero: o.numero, x: Math.floor(o.wx), y: Math.floor(o.wy), arrets: ressenti.arrets, cause: o.genre === 'bras' ? (ressenti.arrets.find(a => a.numero === o.numero) ?? ressenti.causes.find(a => a.numero === o.numero))?.cause ?? '' : '' }); }
    const a = scene.azur, P = scene.ressenti === undefined || scene.ressenti === null ? null : scene.ressenti.pression;
    if (a) { if (a.repere) noter('cercle', 0, true, {}); else if (a.perdu) noter('coeurPerdu', 0, false, {}); else if (!a.corps) { noter('anneau', 0, !a.etiquette.cachee, {}); if (!la.has('coeurAzur')) c.anneauSansLosange++; } }
    if (P) noter(P.compte > 0 ? 'compte' : 'compte.vide', 0, a !== null && a !== undefined && !a.etiquette.cachee, {});
    if (coeurAzur(vue) >= 0) c.coeurVu++;
    c.muets += muets; if (muets > 0) c.unMuet++;
    for (const [id, q] of V) if (vue.tic - q.vu > TROU) { fin(k, q, vue); V.delete(id); }
  };
  const ecran = ecranSansPage(M, { lieu, tailles, signes: true, serre: PAS, suivre, rendre() {} });
  const p = partieEcranJ2(lieu, graine, { duree, ...(plan === null ? {} : { decider: joueurDePlan(plan) }), voir: ecran });
  vives.forEach((V, k) => { for (const q of V.values()) fin(k, q, null); });
  return tailles.map((t, k) => ({ quoi: 'vies', joueur, graine, taille: t.join('x'), issue: p.issue.etat, tic: derniere === null ? 0 : derniere.tic, ...R[k] }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , joueur = '', graines = '', T = ''] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/vies-t2b16.mjs <joueur> <a-b> [tailles]'); process.exit(2); }
  const tailles = T === '' ? TAILLES : T.split(',').map(t => t.split('x').map(Number));
  for (let g = +q[1]; g <= +q[2]; g++) for (const l of await mesurerVies(joueur, g, { tailles })) console.log(JSON.stringify(l));
}
