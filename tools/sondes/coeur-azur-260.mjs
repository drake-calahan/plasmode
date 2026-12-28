// T2b-2, décision 260 (a, 4) : le signe du cœur d'Azur est-il sur son cœur ? Dans de vraies parties, une image par tic, aux trois tailles, tel que la page le dessine. Deux joueurs neufs l'ont visé à 60 px de lui.
//   nice -n 10 node tools/sondes/coeur-azur-260.mjs <plan,plan> <a-b> [tics entre deux touchers, 20]
// Une ligne par partie et par taille : `images` où le cœur est à l'écran, vu ou vu plus tôt, hors d'un panneau ; `sans`, celles où il n'a pas de signe ; `loin`, celles où le signe est à plus d'un demi-pixel de lui ;
// `ecart`, le plus grand écart, en px ; `dessus`, celles où une goutte à toi (épingle, ordre en attente, ordre qui part, jalon) couvre le signe ; `ecartees`, celles où une goutte s'est écartée, et `course`, la plus
// grande de leurs courses ; `sursaut`, le nombre de fois où une goutte écartée change de place alors que ni l'échelle, ni les gouttes, ni le cœur n'ont changé ; `touchers`, au doigt, au milieu du signe et près de ses
// quatre pointes, et `rates`, ceux qui n'ouvrent pas la feuille de son cœur.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage } from './carte-204.mjs';
import { creerControle } from '../../src/interface/controle.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { TETE_EPINGLE, RAYON_TETE, TETE_JALON, RAYON_JALON } from '../../src/interface/selection.js';

/** Le contour d'une goutte, sa pointe en (x, y), touche-t-il le losange de milieu (a, b) et de demi-largeur `d` ? Compté point par point, sans la formule de l'écran. */
function dessus(x, y, tete, rayon, a, b, d) {
  for (let k = 0; k < 48; k++) { const w = k * Math.PI / 24, u = x + rayon * Math.cos(w), v = y - tete + rayon * Math.sin(w); for (const t of [0, 0.35, 0.7, 1]) if (Math.abs(x + (u - x) * t - a) + Math.abs(y + (v - y) * t - b) < d - 0.5) return true; }
  return false;
}
/** Au doigt, un point de la carte : la cellule d'Azur dont la feuille s'ouvre, ou − 1. */
function toucher(vue, camera, azur, s, mots, x, y, notions) {
  const garde = { cx: camera.cx, cy: camera.cy, echelle: camera.echelle, cible: camera.cible, palier: camera.palier }, c = creerControle({ camera, notions, priorite: true, soumettre() {}, lancerFantome() {} }); c.trame(vue); c.etiquettes(azur, s, mots);
  c.gestes.pointeur({ phase: 'bas', id: 1, x, y, t: 1000, genre: 'doigt', bouton: 0 }); c.image(1040, 0); c.gestes.pointeur({ phase: 'haut', id: 1, x, y, t: 1080, genre: 'doigt', bouton: 0 }); const f = c.etat().feuille; Object.assign(camera, garde);
  return f?.genre === 'rivale' ? f.y * vue.W + f.x : -1;
}
export async function mesurerCoeur(plan, graine, { tous = 20, tailles = [[1400, 966], [823, 707], [390, 844]], duree = null } = {}) {
  const M = await chargerEcran204(), B = tailles.map(([l, h]) => ({ quoi: 'coeur', plan, graine, taille: `${l}x${h}`, images: 0, sans: 0, loin: 0, ecart: 0, dessus: 0, ecartees: 0, course: 0, sursaut: 0, touchers: 0, rates: 0 })), avant = tailles.map(() => null), P = { x: 0, y: 0 }; let ou = -1;
  const suivre = ({ k, vue, signes, camera, scene: s, d }) => {
    const b = B[k], vu = coeurAzur(vue); if (vu >= 0) ou = vu; const o = signes.pose.find(q => q.genre === 'coeurAzur' || q.genre === 'coeurPerdu') ?? null, i = vu >= 0 ? vu : o === null ? -1 : o.wy * vue.W + o.wx; if (i < 0) return;
    M.versEcranDans(camera, i % vue.W + 0.5, Math.floor(i / vue.W) + 0.5, P); const K = Object.values(d.places).filter(q => q && q.l > 0), H = camera.largeurEcran, V = camera.hauteurEcran; if (P.x < 0 || P.y < 0 || P.x > H || P.y > V || K.some(q => P.x > q.x && P.x < q.x + q.l && P.y > q.y && P.y < q.y + q.h)) return;
    b.images++; if (o === null) { b.sans++; return; } const X = o.texte === null ? o.x : o.x + (o.dx >= 0 ? -1 : 1) * (o.l / 2 - o.large), D = Math.hypot(X - P.x, o.y - P.y), e = d.e > 1 ? d.e : 1; b.ecart = Math.max(b.ecart, Math.round(10 * D) / 10); if (D > 0.5) b.loin++;
    const G = [...s.epingles.map(q => [q.x, q.y, TETE_EPINGLE, RAYON_TETE]), ...s.attendus.map(q => [q.x, q.y, TETE_EPINGLE, RAYON_TETE]), ...(s.ordres?.jalons ?? []).map(q => [q.x, q.y, TETE_JALON * e, RAYON_JALON * e])]; if (G.some(g => dessus(...g, X, o.y, o.demi))) b.dessus++;
    const E = camera.ecarts ?? null; if (E !== null && E.n > 0) {
      b.ecartees++; const L = []; for (let j = 0; j < E.n; j++) { b.course = Math.max(b.course, Math.round(Math.hypot(E.dx[j], E.dy[j]))); L.push([E.x[j], E.y[j], Math.round(E.dx[j]), Math.round(E.dy[j])]); }
      const cle = JSON.stringify([i, camera.echelle, E.demi, G.length, L.map(q => q.slice(0, 2))]), places = JSON.stringify(L); if (avant[k] !== null && avant[k].cle === cle && avant[k].places !== places) b.sursaut++; avant[k] = { cle, places };
    } else avant[k] = null;
    if (vue.tic % tous === 0 && vu >= 0) for (const [u, v] of [[0, 0], [0, -0.8], [0.8, 0], [0, 0.8], [-0.8, 0]]) { b.touchers++; if (toucher(vue, camera, s.azur, s, null, X + u * o.demi, o.y + v * o.demi, ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir']) !== vu) b.rates++; }
  };
  const ecran = ecranSansPage(M, { tailles, signes: true, serre: 1, pas: 1e9, suivre, rendre() {} }), p = partieEcranJ2('contact', graine, { duree, ...(plan === 'scripte' ? {} : { decider: joueurDePlan(plan) }), voir: ecran });
  return B.map(b => ({ ...b, issue: p.issue.etat }));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , plans = '', graines = '', tous = '20'] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/coeur-azur-260.mjs <plans> <a-b> [tics]'); process.exit(2); }
  for (const plan of plans.split(',')) for (let g = +q[1]; g <= +q[2]; g++) for (const b of await mesurerCoeur(plan, g, { tous: +tous })) console.log(JSON.stringify(b));
}
