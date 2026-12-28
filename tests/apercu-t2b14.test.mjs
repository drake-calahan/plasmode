// Lot T2b-14 (docs/v2/s1/lot-t2b-14.md), point 1 : dans un aperçu, l'étiquette du prix passe d'abord. Vu sur la vraie page à la sortie 23, à 390 × 844 : « 15 cellules, 11 S », le prix de la Poussée à
// confirmer, se posait sur « Azur perd ici : 3 s ». Les signes fuient maintenant l'étiquette comme un panneau : ailleurs à l'image même, ou tus tant que l'aperçu dure ; elle ne bouge pas pour eux.
// Mutations : tools/sondes/mutations-t2b14.mjs, P1 à P6.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, PATIENCE } from '../src/interface/signes.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import { versMonde } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { lire as lireSignes, pageDe } from './aides/signes-206.mjs';
import { mesurerApercus, partCouverte } from '../tools/sondes/ecran-t2b14.mjs';

const TAILLES = [[1400, 966], [823, 707], [390, 844]], NU = { gisements: [], taches: [] }, net = t => (t ?? '').replaceAll('\u00a0', ' '), A = F.PP_APERCU * F.PP_LARGEUR;
/** Un combat : la cellule (x, y) perd, et tombe dans `s` secondes. */
function combat(x, y, s, tic) {
  const v = lireSignes([[x, y, 1]], { ...NU, tic }); v.contactIndices.fill(F.VIDE); v.contactIndices[0] = y * v.W + x; v.cellules[F.CE_LARGEUR * (y * v.W + x) + F.CE_M] = 0.8;
  v.contactForces[F.CT_TENUE] = 0.05; v.contactForces[F.CT_PRESSION] = 0.05 + 0.8 / (REGLAGE_CONTACT.kC * s); return v;
}
/** Un bras coupé de ton cœur, son Appel au bout. */
function coupe(tic) {
  const l = new Array(F.OR_LARGEUR).fill(-1); Object.assign(l, { 0: 2, 1: 0, 2: 1, 3: 0, 4: 60, 5: 0, 6: 0, 15: 1, 16: 240 });
  return F.creerLecteur().lire(trameEveil({ corps: [...goutte(52, 52), ...segment(55, 52, 60, 52), ...segment(63, 52, 70, 52)], epingles: [{ numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }], jetons: { libres: 1 }, tic, ...NU, s1: { ordres: [l] } }));
}
// (refondu, décision 251 c, 2 : une phrase, comme les autres comptes à rebours ; forme d'avant : « Tu perds ici : 5 s »)
const SCENES = [[/^Tu perds ici dans \d s$/, tic => combat(66, 52, 5.4, tic)], [/^Azur perd ici dans \d s$/, tic => combat(67, 52, 2.4, tic)], [/^Bras coupé$/, coupe]];
/** L'aperçu d'une Poussée de neuf cellules, 0,75 S chacune, dont la dernière est la cellule `i`. */
function apercu(v, i) { const T = v.cheminsPoussee; T[A + F.PP_N] = 9; T[A + F.PP_PRIX] = 750; for (let k = 0; k < 9; k++) T[A + F.PP_PREMIER + k] = i - 8 + k; return v; }
const motDe = (q, texte) => q.signes.pose.find(o => texte.test(net(o.texte))) ?? null, dessous = q => q.signes.pose.filter(o => partCouverte(q.s.ordres.bulle, o) > 0).map(o => `${o.genre} ${net(o.texte)}`);
/** Le mot, puis une cellule où l'étiquette de l'aperçu se pose sur lui. */
function dessus(faire, texte, l, h, signes) {
  const q = pageDe(faire(301), { l, h, signes }), m = motDe(q, texte); assert.ok(m, `${l}, ${texte}`); const e = Math.max(1, q.d.e), place = { x: m.x, y: m.y, l: m.l, h: m.h };
  for (const dy of [52, -52]) { const w = versMonde(q.camera, m.x, m.y + dy * e), i = Math.floor(w.y) * q.vue.W + Math.floor(w.x), B = pageDe(apercu(faire(301), i), { l, h }).s.ordres.bulle; if (B !== null && partCouverte(B, place) > 1 / 3) return { i, place }; }
  throw new Error(`${l}, ${texte} : aucune place dessus`);
}

test('T2b-14 (1) : l\'étiquette du prix d\'un aperçu passe d\'abord : dès sa première image, aucun mot ni aucun signe n\'est dessous, aux trois tailles', () => {
  let ailleurs = 0; for (const [l, h] of TAILLES) for (const [texte, faire] of SCENES) {
    const signes = creerSignes(), { i, place } = dessus(faire, texte, l, h, signes);
    for (let k = 1; k <= 30; k++) {
      const q = pageDe(apercu(faire(301 + k), i), { l, h, signes }), B = q.s.ordres.bulle; assert.equal(net(B.texte), '9 cellules, 7 S'); assert.deepEqual(dessous(q), [], `${l}, ${texte}, image ${k}`);
      assert.ok(partCouverte(B, place) > 1 / 3, 'l\'étiquette, elle, ne bouge pas'); if (motDe(q, texte) !== null) ailleurs++;
    }
    // l'aperçu fermé, un mot tu revient dans la seconde ; écrit ailleurs, il n'a pas à sauter une seconde fois (206 f)
    let q = null; for (let k = 31; k <= 31 + PATIENCE; k++) q = pageDe(faire(301 + k), { l, h, signes }); assert.ok(motDe(q, texte), `${l}, ${texte} : il revient`);
  }
  assert.ok(ailleurs >= 30 * 6, `le plus souvent, le mot se dit ailleurs : ${ailleurs} images sur 270`);
});

test('T2b-14 (1) : l\'aperçu d\'un déplacement du cœur aussi : son étiquette passe devant les signes', () => {
  for (const [l, h] of TAILLES) for (const [texte, faire] of SCENES) {
    const signes = creerSignes(), { i } = dessus(faire, texte, l, h, signes), v = faire(302); v.apercuActe[F.AA_CODE] = F.COMMANDES.deplacerCoeur; v.apercuActe[F.AA_RAISON] = 0; v.apercuActe[F.AA_CIBLE] = i;
    const q = pageDe(v, { l, h, signes, etat: { feuille: { genre: 'coeur', rang: 0, cible: 'choisie' } } }); assert.ok(q.s.ordres.bulle, 'son étiquette'); assert.deepEqual(dessous(q), [], `${l}, ${texte}`);
  }
});

test('T2b-14 (1) : le mot d\'une visée suit la souris : les signes ne sautent pas devant elle', () => {
  for (const [l, h] of TAILLES) for (const [texte, faire] of SCENES) {
    const signes = creerSignes(), { i, place } = dessus(faire, texte, l, h, signes), W = 104, visee = { nom: 'appel', x: i % W, y: Math.floor(i / W), mot: 'Ton corps pousse ici', refus: false, chemin: null };
    const q = pageDe(faire(302), { l, h, signes, etat: { visee } }), m = motDe(q, texte); assert.ok(q.s.ordres.bulle, 'le mot de la visée'); assert.ok(m, texte); assert.deepEqual([m.x, m.y], [place.x, place.y], `${l}, ${texte}`);
    // la même toile, un aperçu juste avant : rien n'en reste
    const lentilles = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }); assert.deepEqual(dessous(pageDe(apercu(faire(301), i), { l, h, lentilles })), []);
    const n = motDe(pageDe(faire(301), { l, h, lentilles, etat: { visee } }), texte); assert.deepEqual([n?.x, n?.y], [place.x, place.y], `${l}, ${texte}, après un aperçu`);
  }
});

test('T2b-14 (1) : une vraie partie, un aperçu de Poussée ouvert toutes les trois secondes : l\'étiquette n\'est jamais sur un mot ni sur un signe, aux trois tailles', async () => {
  const r = await mesurerApercus('trancher', 2, { duree: 1900 }); assert.ok(r.ouverts >= 15, `${r.ouverts} aperçus`);
  for (const [t, c] of Object.entries(r.tailles)) { assert.equal(c.images, r.ouverts, t); assert.ok(c.avant > 10, `${t} : ${c.avant} aperçus où un mot était écrit`); assert.deepEqual([c.touches, c.fleches], [0, 0], `${t} : ${JSON.stringify(c)}`); }
});
