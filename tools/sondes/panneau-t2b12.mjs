// Lot T2b-12, point 4 (docs/v2/s1/lot-t2b-12.md) : deux lignes du panneau Économie se contredisent-elles ? Une partie jouée par l'automate à l'écran, ou par un plan ; à chaque trame, le panneau tel que la page
// l'écrit (gain.js, modeleHud), et ce que la même trame porte. Un joueur « qui pousse » suit en plus l'alerte :
// deux secondes après « Trésor plein : dépense-le », il donne une Poussée à sa première épingle ; c'est là que l'alerte restait.
//   nice -n 19 node tools/sondes/panneau-t2b12.mjs <lieu>[:<plan>][+pousse] <a-b> [--dire]
// Une ligne par partie : { joueur, graine, gagne, poussees, tics, plein, pleinSous, venues, repuSous, repuPire, delieSans, causes }, en tics (dixièmes de seconde) : l'alerte « Trésor plein » écrite ; la même quand la
// ligne du Trésor n'écrit pas un Trésor plein ; combien de fois elle paraît ; « Cœur repu » sous neuf dixièmes du plafond, et le plus long d'une traite ; « corps délié » quand aucun ne l'est ; et `causes`, un flocon dit « coupé de toi », « perdu » ou « vide » quand il ne l'est plus :
// { etat, tics, pire : le plus long d'une traite }.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerGain } from '../../src/interface/gain.js';
import { disposition, modeleHud } from '../../src/interface/hud.js';
import { creerCamera, poserBoite, redimensionner } from '../../src/interface/camera.js';
import { ETATS_FLOCON, FAMILLES } from '../../src/interface/textes/gain.js';
import { corpsMarque } from '../../src/interface/route.js';
import { CO_X, CO_TRESOR, CO_PLAFOND, CO_LARGEUR, EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_TYPE, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, TYPE_MORSURE, VIDE, rayonDe } from '../../src/interface/lecteur-trame.js';
import { soumettreJoueur } from '../../src/jeu/partie.js';

const JOUEUR = 1, NOMS = Object.fromEntries(Object.entries(ETATS_FLOCON).map(([n, k]) => [k, n]));
/** Ce que porte la trame du flocon `g` : { vide, relies : tes cellules reliées dessus, miennes : toutes }. */
export function flocon(vue, g) {
  const G = vue.gisements, relie = corpsMarque(vue);
  for (let r = 0; r < GI_LIGNES; r++) {
    const b = r * GI_LARGEUR; if (G[b + GI_NUMERO] !== g) continue; const q = rayonDe(G[b + GI_TENU_RAYON]), f = { vide: G[b + GI_RESTE] < 0.5, relies: 0, miennes: 0 };
    for (let v = -q; v <= q; v++) for (let u = -q; u <= q; u++) { const i = (G[b + GI_Y] + v) * vue.W + G[b + GI_X] + u; if (u * u + v * v <= q * q && vue.proprio[i] === JOUEUR) { f.miennes++; f.relies += relie[i] === 1 ? 1 : 0; } }
    return f;
  }
  return null;
}
/** Le relevé d'une partie : `lire(vue)` à chaque trame ; `dire(texte, tic)` : les premiers exemples. */
export function releveur(nom, dire = null) {
  const lieu = lireLieu(nom), d = disposition(823, 707, { u1: true, j2: true }), camera = creerCamera({ largeur: lieu.largeur, hauteur: lieu.hauteur, j2: true }), B = lieu.murs.boiteRonde; redimensionner(camera, 823, 707, d.marges); poserBoite(camera, B);
  const gain = creerGain(), notions = [...new Set([...(lieu.notions ?? []), ...(lieu.aides ?? []), 'poussee', 'deplacerCoeur'])], sortie = {}, etat = { jalons: [] }, R = { tics: 0, plein: 0, pleinSous: 0, venues: 0, repuSous: 0, repuPire: 0, delieSans: 0, causes: {} }, suites = {};
  let vus = 0, depuis = 0, repu = 0; const exemple = (quoi, vue, E) => { if (dire !== null && vus++ < 12) dire(`${vue.tic} ${quoi} : ${[E.surplus, E.cause, E.addition, E.tresor, E.plein, E.corps, E.puces.repu ? 'Cœur repu' : null, E.puces.delie].filter(Boolean).join(' | ')}`); };
  return { R, plein: () => depuis, lire(vue) {
    gain.trame(vue, true); const E = modeleHud({ vue, etat, camera, disposition: d, notions, gain: gain.modele }, sortie).bandeau.economie; R.tics++;
    let h = 0; while (h < 4 * CO_LARGEUR && vue.coeurs[h + CO_X] < 0) h += CO_LARGEUR; if (h >= 4 * CO_LARGEUR) return;
    const t = vue.coeurs[h + CO_TRESOR], p = vue.coeurs[h + CO_PLAFOND];
    if (E.plein !== null && depuis === 0) R.venues++;
    depuis = E.plein !== null ? depuis + 1 : 0;
    if (E.plein !== null) { R.plein++; if (Math.round(t) < Math.round(p)) { if (R.pleinSous++ % 20 === 0) exemple('plein', vue, E); } }
    repu = E.puces.repu && t < 0.9 * p ? repu + 1 : 0; R.repuPire = Math.max(R.repuPire, repu);
    if (E.puces.repu && t < 0.9 * p) { if (R.repuSous++ % 20 === 0) exemple('repu', vue, E); }
    if (E.puces.delie !== null) { const M = corpsMarque(vue); let n = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === JOUEUR && M[i] === 0) n++; if (n === 0) R.delieSans++; }
    const c = gain.modele.cause; let faux = null;
    if (c !== null && !c.hausse && c.famille === FAMILLES.flocon) {
      const f = flocon(vue, c.flocon); if (f !== null && ((c.etat === ETATS_FLOCON.vide && !f.vide) || (c.etat === ETATS_FLOCON.coupe && f.relies > 0) || (c.etat === ETATS_FLOCON.perdu && f.miennes > 0))) faux = NOMS[c.etat];
    } else if (c !== null && c.famille === FAMILLES.delie) { const M = corpsMarque(vue); let n = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === JOUEUR && M[i] === 0) n++; if (n === 0) faux = 'fragment'; }
    for (const k in suites) if (k !== faux) suites[k] = 0;
    if (faux !== null) { const o = R.causes[faux] ??= { tics: 0, pire: 0 }; o.tics++; suites[faux] = (suites[faux] ?? 0) + 1; o.pire = Math.max(o.pire, suites[faux]); if (suites[faux] === 1) exemple(`cause ${faux}`, vue, E); }
  } };
}
/** Une partie : `joueur`, « <lieu>[:<plan de Premier contact>][+pousse] » ; `duree` : jusqu'à ce tic. */
export function mesurer(joueur, graine, dire = null, duree = null) {
  const m = /^(eveil|detour|contact|lampe)(?::(\w+))?(\+pousse)?$/.exec(joueur); if (m === null) throw new RangeError(`panneau-t2b12 : joueur « ${joueur} »`);
  const L = releveur(m[1], dire); let vue = null, dernier = -999, P = null, poussees = 0;
  const r = partieEcranJ2(m[1], graine, { duree, ...(m[2] ? { decider: joueurDePlan(m[2]) } : {}), suivre: p => { P = p; }, voir: v => {
    vue = v; L.lire(v); if (!m[3] || v.tic - dernier < 150 || L.plein() < 20) return;
    for (let k = 0; k < EP_LIGNES; k++) { const b = k * EP_LARGEUR, n = v.epingles[b + EP_NUMERO]; if (n !== VIDE && v.epingles[b + EP_TYPE] !== TYPE_MORSURE) { soumettreJoueur(P, { type: 'pousser', epingle: n }); dernier = v.tic; poussees++; return; } }
  } });
  return { joueur, graine, gagne: r.gagne, poussees: poussees + (r.soumises.pousser ?? 0), ...L.R };
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const q = /^(\d+)-(\d+)$/.exec(process.argv[3] ?? ''); if (q === null) { console.error('usage : node tools/sondes/panneau-t2b12.mjs <lieu>[:<plan>][+pousse][,…] <a-b> [--dire]'); process.exit(2); }
  for (const j of process.argv[2].split(',')) for (let g = +q[1]; g <= +q[2]; g++) console.log(JSON.stringify(mesurer(j, g, process.argv.includes('--dire') ? t => console.error(j, g, t) : null)));
}
