// PLASMODE v2 — diagnostic du biais de position (cahier du jalon 2, § 0.8, décision 38 ; lot R, tâche 0).
// Une scène miroir (celle de duelMiroir, § 2.2 : maille 120 × 120, boîte ronde de centre (59,5 ; 59,5), symétrique par
// x ↔ 119 − x), deux organismes joués par la même politique scriptée, écrite dans le repère de chacun (les cibles de
// l'organisme de l'est sont les images de celles de l'ouest), aucune commande à effet entre eux. On compte la part des
// parties où l'organisme de l'OUEST a la plus grande biomasse (Σ m) au tic T ; égalité à 1e-9 près : un demi.
//   --graines a-b      graines jouées (défaut 1-200)
//   --T n              durée (défaut 6000 tics)
//   --echange          l'organisme 1 part à l'est, le 2 à l'ouest (échange des rôles)
//   --b x              bruitLongueur (défaut 0,15)
//   --sur cle=valeur   surcharge des paramètres des deux organismes (répétable ; ex. wBruit=0)
//   --sans-politique   aucune commande
//   --cible-fiche      la politique appelle le bloc central par sa fiche (58, 58), pour les deux organismes
//   --phases a,b       tic de décision (reste mod 20) de l'ouest et de l'est (défaut 1,1 ; le joueur à intentions
//                      de sceneDeuxOrganismes du J1 décide à 1 pour l'ouest, 11 pour l'est)
//   --detail           une ligne par partie
// Sortie : p(ouest), son intervalle de Wilson à 95 %, p(organisme 1), et le temps mural.
import { creerMonde, avancer, soumettre } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement, recalculerOdeur } from '../src/logique/sol.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { boiteRonde } from '../src/logique/scenes.js';
import { trier } from '../src/logique/alea.js';

const args = process.argv.slice(2);
const opt = (nom, defaut) => { const k = args.indexOf(nom); return k < 0 ? defaut : args[k + 1]; };
const [g0, g1] = opt('--graines', '1-200').split('-').map(Number);
const T = Number(opt('--T', 6000)), b = Number(opt('--b', 0.15));
const echange = args.includes('--echange'), sansPolitique = args.includes('--sans-politique'), detail = args.includes('--detail');
const cibleFiche = args.includes('--cible-fiche');
const [phaseO, phaseE] = opt('--phases', '1,1').split(',').map(Number);
const sur = {};
args.forEach((a, k) => { if (a === '--sur') { const [c, v] = args[k + 1].split('='); sur[c] = Number(v); } });

function goutte(monde, cx, cy, n) {
  const L = monde.L, libres = [];
  for (let i = 0; i < monde.N; i++) if (!monde.mur[i] && !monde.proprio[i]) libres.push(i);
  return trier(libres, i => { const dx = i % L - cx, dy = ((i / L) | 0) - cy; return dx * dx + dy * dy; }).slice(0, n);
}
function peupler(monde, org, cellules) {
  for (const i of cellules) { if (!naitre(monde, org, i, 0.6)) continue; monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.5 * org.P.capaciteReserve[0] * 0.6; }
}

/** La scène duelMiroir (scenes.js), avec l'option d'échange des rôles. */
export function sceneMiroir(graine) {
  const monde = creerMonde({ largeur: 120, hauteur: 120, graine, nutriments: 1, bruitLongueur: b, notions: ['appel'] });
  installerRegles(monde, {});
  monde.etat.acte = 1;
  boiteRonde(monde, 59.5, 59.5, 56);
  const L = monde.L;
  poserGisement(monde, { k: 0, x: 28, y: 60, rayon: 2, quantite: 23, richesse: 1.5, odorat: 6 });
  poserGisement(monde, { k: 0, x: 91, y: 60, rayon: 2, quantite: 23, richesse: 1.5, odorat: 6 });
  for (const [x, y] of [[40, 40], [79, 40], [40, 79], [79, 79]]) poserGisement(monde, { k: 0, x, y, rayon: 2, quantite: 55, richesse: 1.5, odorat: 6 });
  const g = poserGisement(monde, { k: 0, x: 58, y: 58, rayon: 0, quantite: 88, richesse: 2, odorat: 6 }), fiche = monde.etat.gisements[g];
  for (let y = 58; y <= 61; y++) for (let x = 58; x <= 61; x++) {
    const i = y * L + x; if (monde.gisement[i] === g) continue;
    monde.reserve[0][i] += 88; if (monde.richesse[0][i] < 2) monde.richesse[0][i] = 2; monde.gisement[i] = g;
    fiche.initial += 88; fiche.reste += 88;
  }
  recalculerOdeur(monde);
  const a = creerCorps(monde, { nom: 'un', joueur: true, surcharges: sur }), c = creerCorps(monde, { nom: 'deux', surcharges: sur });
  const ouest = echange ? c : a, est = echange ? a : c;
  const go = goutte(monde, 28, 60, 40);
  peupler(monde, ouest, go); peupler(monde, est, go.map(i => ((i / L) | 0) * L + (119 - i % L)));
  placerCoeur(monde, ouest, 60 * L + 28); placerCoeur(monde, est, 60 * L + 91);
  return { monde, ouest, est };
}

// cibles dans le repère de l'ouest : ses deux gisements proches, le bloc central de son côté, puis ceux d'en face
const CIBLES = [[40, 40], [40, 79], [59, 59], [79, 40], [79, 79]];
/** Politique scriptée dans le repère de l'organisme (miroir : x ↔ 119 − x) : toutes les 2 s, au même tic pour les deux,
 * sans intention, appeler la cible non vide la plus proche de ses cellules ; rappeler si la cible est prise par l'autre. */
export function politique(monde, org, miroir, phase) {
  const L = monde.L, X = x => miroir ? 119 - x : x;
  return () => {
    if (monde.tic % 20 !== phase || org.n === 0) return;
    const E = org.etat;
    const vide = (x, y) => { const g = monde.gisement[y * L + x]; return g === 0 || monde.etat.gisements[g].reste <= 0; };
    const prise = (x, y) => { const p = monde.proprio[y * L + x]; return p !== 0 && p !== org.id; };
    if (E.intentions.length > 0) { const t = E.intentions[0]; if (vide(t.x, t.y) || prise(t.x, t.y)) soumettre(monde, { type: 'rappeler', org: org.id, tout: true }); return; }
    let best = null, bd = Infinity;
    for (const [cx, cy] of CIBLES) {
      const x = cibleFiche && cx === 59 ? 58 : X(cx), y = cibleFiche && cx === 59 ? 58 : cy;
      if (vide(x, y) || prise(x, y)) continue;
      let d = Infinity;
      for (let q = 0; q < org.n; q++) { const i = org.liste[q], dx = X(i % L) - X(x), dy = ((i / L) | 0) - y, dd = dx * dx + dy * dy; if (dd < d) d = dd; }
      if (d < bd) { bd = d; best = [x, y]; }
    }
    if (best) soumettre(monde, { type: 'appeler', org: org.id, x: best[0], y: best[1] });
  };
}

const biomasse = (monde, o) => { let s = 0; for (let q = 0; q < o.n; q++) s += monde.m[o.liste[q]]; return s; };

if (process.argv[1].endsWith('biais-position.mjs')) {
let pOuest = 0, pUn = 0, n = 0;
const t0 = Date.now();
for (let graine = g0; graine <= g1; graine++) {
  const { monde, ouest, est } = sceneMiroir(graine);
  const po = politique(monde, ouest, false, phaseO), pe = politique(monde, est, true, phaseE);
  for (let t = 0; t < T; t++) { if (!sansPolitique) { po(); pe(); } avancer(monde); }
  const bo = biomasse(monde, ouest), be = biomasse(monde, est), m = Math.max(bo, be);
  const s = m > 0 && Math.abs(bo - be) <= 1e-9 * m ? 0.5 : bo > be ? 1 : 0;
  pOuest += s; pUn += ouest.id === 1 ? s : 1 - s; n++;
  if (detail) console.log(graine, bo.toFixed(3), be.toFixed(3), ouest.n, est.n, s);
}
const p = pOuest / n, z = 1.96, den = 1 + z * z / n, c = (p + z * z / (2 * n)) / den, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
console.log(JSON.stringify({ graines: `${g0}-${g1}`, T, b, echange, sur, phases: [phaseO, phaseE], cibleFiche, parties: n, pOuest: +p.toFixed(4), wilson: [+(c - h).toFixed(3), +(c + h).toFixed(3)], pOrganisme1: +(pUn / n).toFixed(4), secondes: (Date.now() - t0) / 1000 }));
}
