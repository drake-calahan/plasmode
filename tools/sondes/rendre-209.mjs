// PLASMODE v2 — décision 209-3 (cahier du J3, § 0.91 ; docs/v2/s1/lot-t2b-6.md) : « Ce bras tient : lève l'épingle » dit-il vrai ? Le plan `vivres` à Premier contact pose, à partir du
// tic POSE, un [Tenir] au milieu de son plus long bras (sans Appel libre, il lève d'abord l'épingle qu'un joueur lèverait) ; quand l'écran dit de le lever, il le lève REACTION
// tics après (ou, avec --garde, ne fait rien : le témoin). `suite` : dix secondes par dix secondes depuis la bulle, la cellule tenue est 2 : à ton corps, reliée à ton cœur ;
// 1 : à toi, coupée du cœur ; 0 : plus à toi. Vrai : reliée une minute après. --relier : au Détour, le joueur qui suit l'écran ; dix secondes par dix secondes, le passage de son
// Relier est-il nécessaire (N : sans ses cellules, plus de trois autres perdent ton cœur) ou non (R) ? « ! » : un scalpel est annoncé.
//
//   node tools/sondes/rendre-209.mjs [--graines 1-60] [--garde | --relier]      une ligne JSON par partie, puis le résumé
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerMarche, suivreEcran, REACTION } from './suivre-ecran.mjs';
import { soumettreJoueur } from '../../src/jeu/partie.js';
import { jetonsLibres } from '../../src/interface/automates/scripte.js';
import { coeursMobiles } from '../../src/interface/ordres.js';
import { cheminRelier } from '../../src/interface/relier.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_TYPE, OR_LARGEUR, OR_TENU, AN_LIGNES, AN_LARGEUR, AN_GENRE, AN_ETAT, GENRES_ANNONCE, TYPES_EPINGLE, JOUEUR, VIDE } from '../../src/interface/lecteur-trame.js';

const POSE = 1200, APRES = 1200;
/** Les cellules de ton corps par leur distance au cœur, sans celles de `sauf` : `{ pas, de, file }`. */
function depuisLeCoeur(v, sauf = null) {
  const pas = new Int32Array(v.N).fill(-1), de = new Int32Array(v.N).fill(-1), file = [];
  for (const i of coeursMobiles(v)) if (i >= 0 && !sauf?.has(i)) { pas[i] = 0; file.push(i); }
  for (let q = 0; q < file.length; q++) {
    const i = file[q], x = i % v.W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * v.W + dx; if (x + dx < 0 || x + dx >= v.W || j < 0 || j >= v.N || pas[j] >= 0 || v.proprio[j] !== JOUEUR || sauf?.has(j)) continue; pas[j] = pas[i] + 1; de[j] = i; file.push(j); }
  }
  return { pas, de, file };
}
/** Le milieu du plus long bras, douze cellules au moins ; −1 : aucun. */
function milieu(v) { const { pas, de, file } = depuisLeCoeur(v); let i = file.at(-1) ?? -1; if (i < 0 || pas[i] < 12) return -1; for (let n = pas[i] >> 1; n > 0; n--) i = de[i]; return i; }

/** Une partie de Premier contact, un [Tenir] posé à partir du tic POSE ; `garde` : la bulle lue, il ne le lève pas. */
export function rendreTenir(graine, { garde = false } = {}) {
  const r = { graine, garde, x: null, y: null, pose: null, dit: null, leve: null, suite: '', tient: null }, S = suivreEcran('contact', { suit: false }), M = creerMarche(), plan = joueurDePlan('vivres');
  let P = null, demande = false;
  const p = partieEcranJ2('contact', graine, { duree: POSE + 600 + 120 + APRES, decider: plan, suivre: (q, ev) => { P = q; S.suivre(q, ev); }, voir: v => {
    M.voir(v); S.voir(v);
    if (r.pose === null && v.tic >= POSE && P !== null) {
      if (jetonsLibres(v) > 0) { const i = milieu(v); if (i >= 0) { r.x = i % v.W; r.y = (i - r.x) / v.W; r.pose = v.tic; soumettreJoueur(P, { type: 'appeler', ordre: 'tenir', x: r.x, y: r.y }); } }
      else if (!demande) { demande = true; const n = M.quiLever(v); if (n !== undefined) soumettreJoueur(P, { type: 'rappeler', epingle: n }); }
    }
    r.dit ??= S.propositions.find(q => q.id === 'lever')?.tic ?? null;
    if (r.dit === null) return;
    if (!garde && r.leve === null && v.tic >= r.dit + REACTION) for (let k = 0; k < EP_LIGNES; k++) { const b = k * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] !== VIDE && v.epingles[b + EP_TYPE] === TYPES_EPINGLE.tenir) { r.leve = v.tic; soumettreJoueur(P, { type: 'rappeler', epingle: v.epingles[b + EP_NUMERO] }); } }
    if ((v.tic - r.dit) % 100 === 0 && r.suite.length <= APRES / 100) { const i = r.y * v.W + r.x; r.suite += v.proprio[i] !== JOUEUR ? 0 : depuisLeCoeur(v).pas[i] >= 0 ? 2 : 1; }
  } });
  if (r.suite.length > 6) r.tient = r.suite[6] === '2';
  return { ...r, etat: p.issue.etat, fin: p.issue.tic };
}
/** Une partie du Détour où le joueur suit l'écran : à partir de l'ouverture du passage de son Relier, est-il nécessaire ? */
export function rendreRelier(graine, { duree = null } = {}) {
  const r = { graine, relier: true, ouvert: null, suite: '' }, S = suivreEcran('detour');
  const p = partieEcranJ2('detour', graine, { duree, suivre: S.suivre, voir: v => {
    S.voir(v); if (v.tic % 100 !== 0) return;
    for (let k = 0; k < EP_LIGNES; k++) {
      const b = k * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] === VIDE || v.epingles[b + EP_TYPE] !== TYPES_EPINGLE.relier || v.ordres[k * OR_LARGEUR + OR_TENU] !== 1) continue;
      let scalpel = ''; for (let q = 0; q < AN_LIGNES; q++) if (v.annonces[q * AN_LARGEUR + AN_GENRE] === GENRES_ANNONCE.prelevement && v.annonces[q * AN_LARGEUR + AN_ETAT] === 0) scalpel = '!';
      const c = new Set(cheminRelier(v, k) ?? []), A = depuisLeCoeur(v), B = depuisLeCoeur(v, c), siennes = [...c].filter(i => A.pas[i] >= 0).length;
      r.ouvert ??= v.tic; r.suite += (A.file.length - siennes - B.file.length > 3 ? 'N' : 'R') + scalpel;
    }
  } });
  return { ...r, etat: p.issue.etat, fin: p.issue.tic };
}
/** Combien de bras tenus, dits, levés, et encore là une minute après ; combien de passages dont ton corps aurait pu se passer, le scalpel passé. */
export function resumer(l) {
  const T = l.filter(r => !r.relier), R = l.filter(r => r.relier && r.ouvert !== null);
  return { resume: true, parties: l.length, ...(T.length ? { posees: T.filter(r => r.pose !== null).length, dites: T.filter(r => r.dit !== null).length, levees: T.filter(r => r.leve !== null).length, jugees: T.filter(r => r.tient !== null).length, tiennent: T.filter(r => r.tient === true).length } : {}),
    ...(l.some(r => r.relier) ? { ouverts: R.length, inutilesApresLeScalpel: R.filter(r => /R(?!!)/.test(r.suite)).length } : {}) };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const k = process.argv.indexOf('--graines'), [a, b = a] = (k < 0 ? '1-60' : process.argv[k + 1]).split('-').map(Number), l = [];
  for (let g = a; g <= b; g++) { l.push(process.argv.includes('--relier') ? rendreRelier(g) : rendreTenir(g, { garde: process.argv.includes('--garde') })); console.log(JSON.stringify(l.at(-1))); }
  console.log(JSON.stringify(resumer(l)));
}
