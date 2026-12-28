// Lot T2b-14 (docs/v2/s1/lot-t2b-14.md) : trois choses que l'écran disait mal, comptées dans de vraies parties.
//   nice -n 19 node tools/sondes/ecran-t2b14.mjs apercu <trancher|assaut|vivres|attendre3> <a-b>
//     Toutes les trois secondes, le joueur ouvre l'aperçu d'une Poussée, puis le ferme sans confirmer. La partie est en pause tant qu'il dure : une image suffit, aux trois tailles. `images`, les aperçus
//     montrés ; `mots`, ceux où la carte a un mot ; `touches`, ceux où l'étiquette du prix passe sur un mot (`dits` : lesquels) ; `tiers`, sur plus d'un tiers du mot ; `fleches`, sur une marque sans
//     mot (sa boîte) ; `avant`, ceux où un mot était écrit juste avant ; `tus`, où l'un d'eux ne l'est plus.
//   nice -n 19 node tools/sondes/ecran-t2b14.mjs lignes <eveil|detour|lampe|contact:<plan>> <a-b>
//     `coupes`, les coupes d'une rivale qui t'ont pris des cellules ; `tombees`, les annonces de coupe tombées, et leur phrase ; `pres`, celles dites moins de dix secondes après une vraie coupe.
//     `bulles`, à × 1, × 2 et × 4 : par bulle de première fois, ses venues, ses images, celles où ce qu'elle décrit n'est plus vrai, et ses venues de moins de quatre secondes (`courtes`).
// Ce qui est vrai se lit ici dans la trame et dans le monde, jamais par le code de la bulle ou de la ligne.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { lancerFantome, ecrireFantome, annulerFantome } from '../../src/jeu/fantome.js';
import * as F from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerRencontres } from '../../src/interface/rencontres.js';
import { corpsMarque } from '../../src/interface/route.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { chargerEcran204, ecranSansPage } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';

const JOUEUR = 1, TOUS_LES = 30, PRES = 100, VITESSES = [1, 2, 4], LUE = 4, net = t => t.replaceAll('\u00a0', ' ').replaceAll('\u202f', ' ').replace(/\d+/g, 'N');
/** La part du mot `m` que couvre la boîte `b` (tous deux par leur centre) ; 0, ils ne se touchent pas. */
export function partCouverte(b, m) {
  const l = Math.min(b.x + b.l / 2, m.x + m.l / 2) - Math.max(b.x - b.l / 2, m.x - m.l / 2), h = Math.min(b.y + b.h / 2, m.y + m.h / 2) - Math.max(b.y - b.h / 2, m.y - m.h / 2);
  return l > 1 && h > 1 ? l * h / (m.l * m.h) : 0;
}

export async function mesurerApercus(plan, graine, { tailles = TAILLES, duree = null } = {}) {
  const M = await chargerEcran204(), R = Object.fromEntries(tailles.map(t => [t.join('x'), { images: 0, mots: 0, touches: 0, tiers: 0, fleches: 0, avant: 0, tus: 0, dits: {} }])), derniers = tailles.map(() => new Set()); let S = null, P = null, vue = null, ouverts = 0;
  const fermer = () => { if (S !== null) { annulerFantome(S); ecrireFantome(P, S); S = null; } };
  const suivre = p => {
    P = p; fermer(); if ((mondeDe(P).tic - 1) % TOUS_LES !== 0) return;   // la trame de ce tic, une de celles que la carte montre
    for (let r = 0; r < F.EP_LIGNES && S === null && vue !== null; r++) {
      const n = vue.epingles[r * F.EP_LARGEUR + F.EP_NUMERO]; if (n === F.VIDE) continue; const q = lancerFantome(P, { type: 'pousser', epingle: n }, { mode: 'complet' }); if (q.refus) { annulerFantome(q); continue; } S = q; ecrireFantome(P, S); ouverts++; }
  };
  const image = ({ k, vue: v, signes, scene }) => {
    const c = R[tailles[k].join('x')], B = scene.ordres.bulle, mots = signes.pose.filter(o => o.texte && o.l > 0), dits = new Set(mots.map(o => o.cle));
    if (S === null || B === null) { derniers[k] = dits; return; }
    c.images++; if (mots.length > 0) c.mots++; let pire = 0, mot = '';
    for (const o of mots) { const a = partCouverte(B, o); if (a > pire) { pire = a; mot = net(o.texte); } }
    if (pire > 0) { c.touches++; c.dits[mot] = (c.dits[mot] ?? 0) + 1; } if (pire > 1 / 3) c.tiers++;
    if (signes.pose.some(o => !o.texte && partCouverte(B, o) > 0)) c.fleches++; if (derniers[k].size > 0) c.avant++; if ([...derniers[k]].some(q => !dits.has(q))) c.tus++;
  };
  const ecran = ecranSansPage(M, { tailles, signes: true, suivre: image, rendre() {} });
  const p = partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), duree, suivre, voir: v => { vue = v; ecran(v); } }); fermer();
  return { quoi: 'apercu', plan, graine, issue: p.issue.etat, ouverts, tailles: R };
}

/** Ce que dit la bulle est-il vrai dans cette trame ? Relu ici ; `null` : elle décrit une chose qui ne change pas. */
export function vraie(b, vue) {
  const i = b.ancre.y * vue.W + b.ancre.x, E = vue.epingles, ici = t => { for (let r = 0; r < F.EP_LIGNES; r++) { const c = r * F.EP_LARGEUR; if (E[c + F.EP_NUMERO] !== F.VIDE && E[c + F.EP_X] === b.ancre.x && E[c + F.EP_Y] === b.ancre.y && t.includes(E[c + F.EP_TYPE])) return true; } return false; }, T = F.TYPES_EPINGLE;
  if (b.id === 'delie') { const M = corpsMarque(vue); if (b.ancre.genre === 'monde') return vue.proprio[i] === JOUEUR && M[i] === 0; for (let j = 0; j < vue.N; j++) if (vue.proprio[j] === JOUEUR && M[j] === 0) return true; return false; }
  if (b.id === 'menace') { const A = vue.annonces; for (let r = 0; r < F.AN_LIGNES; r++) { const c = r * F.AN_LARGEUR; if (A[c + F.AN_GENRE] === F.GENRES_ANNONCE.prelevement && A[c + F.AN_ETAT] === 0 && A[c + F.AN_C0] >= 0 && A[c + F.AN_T_EFFET] > vue.tic) return true; } return false; }
  if (b.id === 'repu') { const C = vue.coeurs; for (let h = 0; h < F.CO_LIGNES; h++) { const c = h * F.CO_LARGEUR; if (C[c + F.CO_X] !== F.VIDE) return C[c + F.CO_TRESOR] >= 0.9 * C[c + F.CO_PLAFOND]; } return false; }
  if (b.id === 'pont') { const Q = vue.structures; for (let r = 0; r < F.ST_LIGNES; r++) { const c = r * F.ST_LARGEUR; if (Q[c + F.ST_NUMERO] !== F.VIDE && Q[c + F.ST_X] === b.ancre.x && Q[c + F.ST_Y] === b.ancre.y && F.typeDeCode(Q[c + F.ST_TYPE]) === F.TYPES_STRUCTURE.pont) return true; } return false; }
  if (b.id === 'epingle') return ici([T.route]) || (ici([T.gisement, T.etendue]) && vue.proprio[i] !== JOUEUR);
  if (b.id === 'morsure') return ici([F.TYPE_MORSURE]);
  if (b.id === 'tenir') return ici([T.tenir]);
  if (b.id === 'relier') return ici([T.relier]);
  return null;
}
export function mesurerLignes(joueur, graine, { duree = null } = {}) {
  const [nom, plan = null] = joueur.split(':'), lieu = lireLieu(nom), notions = [...lieu.notions, ...(lieu.aides ?? [])], ressenti = creerRessenti(), r = { quoi: 'lignes', joueur, graine, coupes: 0, prises: 0, tombees: {}, pres: {}, cas: [], bulles: {} };
  const V = VITESSES.map(v => ({ v, R: creerRencontres({ lieu: nom, notions }), id: null, de: 0, B: r.bulles[v] = {} })), fini = (o, t) => { if (o.id !== null && t - o.de < LUE) o.B[o.id].courtes++; o.id = null; };
  let coupe = -Infinity;
  const p = partieEcranJ2(nom, graine, { duree, ...(plan === null ? {} : { decider: joueurDePlan(plan) }), suivre: P => { for (const e of evenements(P)) if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant > JOUEUR) { r.coupes++; if (e.cellules > 0) { r.prises++; coupe = mondeDe(P).tic - 1; } } }, voir: vue => {
    const tic = vue.tic; ressenti.trame(vue);
    for (const a of ressenti.annonces()) { const d = net(a.texte); if (!/^Pas de coupe|n'a pas coupé|^Pas d'autre coupe/.test(d)) continue; r.tombees[d] = (r.tombees[d] ?? 0) + 1; if (tic - coupe < PRES) { r.pres[d] = (r.pres[d] ?? 0) + 1; if (r.cas.length < 6) r.cas.push([tic, tic - coupe]); } }
    for (const o of V) {
      const t = tic / 10 / o.v; o.R.trame(vue, t, null, ressenti.modele.arrets); o.R.avancer(t, false); const b = o.R.bulle(); if ((b === null ? null : b.id) !== o.id) { fini(o, t); if (b !== null) { o.id = b.id; o.de = t; (o.B[b.id] ??= { venues: 0, images: 0, fausses: 0, courtes: 0 }).venues++; } }
      if (b !== null && !b.partante) { o.B[b.id].images++; if (vraie(b, vue) === false) o.B[b.id].fausses++; }
    }
  } });
  return { ...r, issue: p.issue.etat };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , quoi, joueur = '', graines = ''] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null || !['apercu', 'lignes'].includes(quoi)) { console.error('usage : node tools/sondes/ecran-t2b14.mjs <apercu|lignes> <joueur> <a-b>'); process.exit(2); }
  for (let g = +q[1]; g <= +q[2]; g++) console.log(JSON.stringify(quoi === 'apercu' ? await mesurerApercus(joueur, g) : mesurerLignes(joueur, g)));
}
