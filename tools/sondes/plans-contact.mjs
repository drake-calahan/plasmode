// Sonde de la décision 162 du J3 (cahier, § 0.44, critère 162-1) : Premier contact se gagne-t-il de plusieurs façons, et se perd-il en
// attendant ? Des joueurs qui n'ont chacun qu'un plan jouent le lieu à l'écran (partieEcranJ2 de tools/arene-ecran.mjs : observer(),
// gestes bruités de ± 12 px passés par controle.js, 823 × 707) ; ils ne lisent que la vue observée (automates/vue-observee.js) :
//   attendre  : deux Appels, sur le flocon riche et sur le plus proche, puis rien ;
//   attendre3 : trois Appels, dont les deux flocons qu'Azur visera, puis rien ;
//   vivres    : prendre et tenir les flocons avant elle, sans coupe ni Morsure ;
//   trancher  : le flocon riche, puis la Lame sur le bras qui nourrit son cœur (automates/coupe-affame.js), en s'en approchant au besoin ;
//   assaut    : le flocon riche, puis aller au bord de son cœur, mordre et pousser ;
//   ordres    : vivres, et l'ordre de chaque proposition que l'écran lui montre (décision 189 c ; tools/sondes/suivre-ecran.mjs) : Route, Relier, Tenir, Cœur, D'abord.
// Tous traitent (épargnent) dès que son cœur est à leur merci. Une ligne JSON par partie (issue, tic, ordres décidés, coupes jouées par
// lui et par Azur, refus et leur raison), puis un résumé par plan.
//   node tools/sondes/plans-contact.mjs [--graines 1-20] [--plans attendre,vivres,…] [--sauf relier,route] [--leve vieille] [--coeur] [--suit]
//     --suit : chaque plan suit en plus ce que l'écran propose (la Lame ; décision 221 b, lot T2b-10) ; --aveugle proche|hasard, avec --suit : au même moment, la Lame sans lire où l'écran la montre (217-3)
//     --naif 0,300 : chaque graine se joue d'abord par qui suit l'écran, puis par le joueur naïf (décision 227 ; suivre-ecran.mjs), avec autant de coupes au plus que ce lecteur en a suivi, à chaque répit
//              donné (tics entre deux coupes)
//     --sauf, --leve, --coeur (`ordres` ou --suit ; décision 209, lot T2b-6) : les propositions qu'il ne suit pas ; l'épingle qu'il lève sans Appel libre ; il mène son cœur là où [Cœur] armé
//     le marque, ce que l'écran ne propose plus (suivre-ecran.mjs)
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements } from '../../src/jeu/partie.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { coupeQuiAffame } from '../../src/interface/automates/coupe-affame.js';
import { suivreEcran } from './suivre-ecran.mjs';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coeurAzur, distancesCorps } from '../../src/interface/vue-ecran.js';
import {
  ME_LIGNES, ME_ORG, ME_ATTAQUANT, MC_LARGEUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y,
  GI_RESTE, GI_TENU_RAYON, JOUEUR, PROPRIO_LIBRE, VIDE,
} from '../../src/interface/lecteur-trame.js';

const AZUR = 2, RICHE = 2, PROCHE = 1;
/** Les odeurs du lieu, là où l'écran les montre au départ (contact.json) ; et la goutte bleue, son cœur tant qu'il n'est pas vu. */
const ODEURS = { 1: { x: 34, y: 36 }, 2: { x: 49, y: 57 }, 4: { x: 68, y: 38 }, 5: { x: 68, y: 76 } }, GOUTTE_BLEUE = { x: 92, y: 57 };
/** Il se met à l'œuvre après 50 s (ses premiers Appels portent) ; tics avant de redemander la même chose. */
const OUVERTURE = 500, REPIT = Object.freeze({ traiter: 60, vivres: 180, bras: 240, morsure: 240, riche: 300, bord: 200, poussee: 600 });

// ce que le joueur a sous les yeux, et ses gestes : `appel` refuse s'il n'a plus de jeton, si un Appel y est déjà, ou trop tôt après
function table(v, D, m, sortie) {
  let libres = jetonsLibres(v);
  const epingles = [], flocons = {};
  for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] !== VIDE) epingles.push({ n: v.epingles[b + EP_NUMERO], x: v.epingles[b + EP_X], y: v.epingles[b + EP_Y] }); }
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR, n = v.gisements[b + GI_NUMERO];
    if (n !== VIDE) flocons[n] = { x: v.gisements[b + GI_X], y: v.gisements[b + GI_Y], reste: v.gisements[b + GI_RESTE], tenu: (v.gisements[b + GI_TENU_RAYON] & 1) === 1 };
  }
  const jouer = c => { sortie.push(c); libres--; };
  return {
    v, D, m, epingles, libres: () => libres, jouer,
    appel(p, repit) {
      const k = `${p.x},${p.y}`;
      if (libres <= 0 || epingles.some(e => Math.abs(e.x - p.x) <= 3 && Math.abs(e.y - p.y) <= 3) || v.tic - (m.appels[k] ?? -Infinity) < repit) return;
      m.appels[k] = v.tic; jouer({ type: 'appeler', x: p.x, y: p.y, typeAppel: 'etendue' });
    },
    aPrendre: n => (flocons[n] === undefined ? ODEURS[n] : flocons[n].tenu || !(flocons[n].reste > 0) ? null : flocons[n]),
  };
}
const riche = t => { const p = t.aPrendre(RICHE); if (t.libres() > 1 && p !== null) t.appel(p, REPIT.riche); };

function vivres(t) { for (const n of [5, 4, 2, 1]) { const p = t.aPrendre(n); if (p !== null) t.appel(p, REPIT.vivres); } }
function trancher(t) {
  if (t.v.tic > OUVERTURE) {
    const r = coupeQuiAffame(t.v, coeurAzur(t.v), t.D), W = t.v.W;
    if (r.etat === 'cache') t.appel({ x: GOUTTE_BLEUE.x - 15, y: GOUTTE_BLEUE.y }, REPIT.bras);
    else if (r.coupe !== null) { if (t.libres() > 0) t.jouer(r.coupe); }
    else if (r.lieu >= 0) t.appel({ x: r.lieu % W, y: (r.lieu - r.lieu % W) / W }, REPIT.bras);
  }
  riche(t);
}
function assaut(t) {
  const { v, D, m } = t, W = v.W, H = v.H, P = v.proprio, i0 = coeurAzur(v);
  if (v.tic > OUVERTURE) {
    const c = i0 >= 0 ? { x: i0 % W, y: (i0 - i0 % W) / W } : GOUTTE_BLEUE, dans = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    // mordre ses cellules à deux du cœur, au contact du corps
    for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
      const i = y * W + x;
      if (!dans(x, y) || t.libres() <= 0 || P[i] !== AZUR || (x === c.x && y === c.y) || v.tic - (m.morsures[i] ?? -Infinity) < REPIT.morsure) continue;
      let touche = false;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (dans(x + a, y + b) && P[(y + b) * W + x + a] === JOUEUR) touche = true;
      if (touche) { m.morsures[i] = v.tic; t.jouer({ type: 'mordre', cible: AZUR, x, y }); }
    }
    // la cellule libre la plus proche du corps sur l'anneau le plus serré autour de son cœur : un Appel, puis une Poussée
    let bord = -1;
    for (let a = 2; a <= 12 && bord < 0; a++) for (let y = c.y - a; y <= c.y + a; y++) for (let x = c.x - a; x <= c.x + a; x++) {
      if (Math.max(Math.abs(x - c.x), Math.abs(y - c.y)) !== a || !dans(x, y)) continue;
      const i = y * W + x;
      if (P[i] === PROPRIO_LIBRE && (bord < 0 || D[i] < D[bord])) bord = i;
    }
    const e = t.epingles.find(q => Math.abs(q.x - c.x) <= 13 && Math.abs(q.y - c.y) <= 13);
    if (e === undefined) { if (bord >= 0) t.appel({ x: bord % W, y: (bord - bord % W) / W }, REPIT.bord); }
    else if (v.tic - m.poussee > REPIT.poussee && t.libres() > 0) { m.poussee = v.tic; t.jouer({ type: 'pousser', epingle: e.n }); }
  }
  riche(t);
}

/** Les plans : les odeurs appelées à l'ouverture, et ce qu'il fait ensuite. */
export const PLANS = Object.freeze({
  attendre: { ouverture: [RICHE, PROCHE], suite: null }, attendre3: { ouverture: [RICHE, 5, 4], suite: null },
  vivres: { ouverture: [RICHE, 5, 4], suite: vivres }, trancher: { ouverture: [RICHE, PROCHE], suite: trancher }, assaut: { ouverture: [RICHE, PROCHE], suite: assaut },
  ordres: { ouverture: [RICHE, 5, 4], suite: vivres, suit: true },
});

/** Le joueur d'un plan : `(sortie d'observer, commandes)`, la forme `decider` de partieEcranJ2. */
export function joueurDePlan(plan) {
  if (!Object.hasOwn(PLANS, plan)) throw new RangeError(`plans-contact : plan « ${plan} » (${Object.keys(PLANS).join(', ')})`);
  const vue = creerVueObservee(), m = { appels: {}, morsures: {}, poussee: -Infinity, traite: -Infinity, ouvert: false };
  let D = new Int32Array(0);
  return (o, sortie) => {
    sortie.length = 0;
    if (!decide(o.tic)) return 0;
    const v = vue.lire(o);
    if (D.length !== v.N) D = new Int32Array(v.N);
    distancesCorps(v, D);
    for (let r = 0; r < ME_LIGNES; r++) {
      const b = r * MC_LARGEUR;
      if (v.mercisCicatrices[b + ME_ORG] !== AZUR || v.mercisCicatrices[b + ME_ATTAQUANT] !== JOUEUR || v.tic - m.traite <= REPIT.traiter) continue;
      m.traite = v.tic; sortie.push({ type: 'traiter', cible: AZUR, acte: 'epargner' });
      return 1;
    }
    const t = table(v, D, m, sortie);
    if (!m.ouvert) { m.ouvert = true; for (const n of PLANS[plan].ouverture) t.appel(ODEURS[n], 0); } else PLANS[plan].suite?.(t);
    return sortie.length;
  };
}

/** Une partie de Premier contact à la graine `graine` au plan `plan` ; `fin` : arrêter à ce tic (essai rapide) ; `sauf`, `leve`, `coeur` : voir suivreEcran ; `aveugle` : son témoin (217-3) ; `suit` : ce
 * plan donne en plus les ordres que l'écran propose (décision 221 b), comme `ordres` le fait sur `vivres`. */
export function mesurerPlan(plan, graine, { fin = null, sauf = [], leve = 'joueur', coeur = false, suit = false, aveugle = null, naif = null } = {}) {
  const joueur = joueurDePlan(plan), r = { plan, graine, etat: null, cause: null, tic: null, ordres: 0, coupes: 0, siennes: 0, refus: {} }, S = suivreEcran('contact', { suit: suit || PLANS[plan].suit === true, sauf, leve, coeur, aveugle, graine, naif });
  const p = partieEcranJ2('contact', graine, {
    duree: fin, decider: (o, sortie) => { const n = joueur(o, sortie); r.ordres += n; return n; },
    voir: S.voir,
    suivre: P => {
      const ev = evenements(P);
      S.suivre(P, ev);
      for (const e of ev) {
        if (e.type === 'coupe') { if (e.attaquant === JOUEUR) r.coupes++; else r.siennes++; }
        if (e.type === 'refus' && e.org === JOUEUR) { const k = `${e.commande} : ${e.raison}`; r.refus[k] = (r.refus[k] ?? 0) + 1; }
      }
    },
  });
  return { ...r, ...(suit ? { suit } : {}), ...(aveugle ? { aveugle } : {}), ...(naif ? { naif: naif.repit, permises: naif.coupes, naives: S.naives } : {}), ...p.issue, ...S.mesures, propositions: S.propositions, refusSuivis: S.refus };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-20').split('-').map(Number), suite = { sauf: lire('sauf', '').split(',').filter(Boolean), leve: lire('leve', 'joueur'), coeur: process.argv.includes('--coeur'), suit: process.argv.includes('--suit'), aveugle: lire('aveugle', null) }, naifs = lire('naif', '').split(',').filter(Boolean).map(Number);
  for (const plan of lire('plans', Object.keys(PLANS).join(',')).split(',')) {
    const L = [];
    for (let g = a; g <= b; g++) {
      L.push(mesurerPlan(plan, g, suite)); console.log(JSON.stringify(L.at(-1)));
      const coupes = L.at(-1).propositions.filter(p => p.id === 'lame' && p.fait === 'fait').length; for (const repit of naifs) console.log(JSON.stringify(mesurerPlan(plan, g, { ...suite, suit: false, naif: { coupes, repit } })));   // (même sans coupe permise : la partie du plan seul)
    }
    console.log(JSON.stringify({ resume: true, plan, parties: L.length, gagnees: L.filter(r => r.etat === 'gagne').length }));
  }
}
