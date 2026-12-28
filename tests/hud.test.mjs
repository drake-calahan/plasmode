// B2 (cahier du J1, § 5.1, § 5.5 à § 5.7, § 6.3) : hud.js, le bandeau, les boutons de coin et de marge, la feuille du bas
// et la phrase de cause, la question, la carte de lecture et les loupes, la ligne du carnet, les puces, les cartes de titre
// et de fin avec la planche datée. Sous Node : la mise en page et le modèle (ce que chaque place montre, tiré de la
// trame, de l'état du contrôle et du carnet), puis le DOM sur un document factice (textes posés, boutons branchés). Le
// rendu à l'œil est vu au banc par le lot C.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  disposition, bandeau, debitStructure, causeDe, lectureDe, feuilleDe, questionDe, carteDe, pucesRangee, modeleHud, creerHud,
  carteTitreModele, carteFinModele, ETAGE, BOUTON, TEXTE_MIN, PUCE_TOUCHER, STYLE, boitePuce, pucesEcran,
} from '../src/interface/hud.js';
import { scene, etiquettesScene } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { trameEveil, goutte, segment, puce, partsDeliees } from './aides/eveil-trame.mjs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { attentePouls } from '../src/interface/textes/eveil.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lecteur = creerLecteur();
const vueDe = o => lecteur.lire(trameEveil(o));
const BILAN = { S: { revenu: 74, entretien: -60, pertes: -12, echanges: 0, surplus: 2, arrondi: 1, ecart: 0 } };
const camera = (largeur = 823, hauteur = 707) => {
  const d = disposition(largeur, hauteur), c = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(c, largeur, hauteur, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return c;
};
// Le point d'un rectangle le plus proche du centre du disque est-il hors du disque ?
function horsDuDisque(r, d) {
  const px = Math.min(Math.max(d.cx, r.x), r.x + r.l), py = Math.min(Math.max(d.cy, r.y), r.y + r.h);
  return Math.hypot(px - d.cx, py - d.cy) >= d.rayon - 1e-9;
}

test('B2 : mise en page à 823 × 707 — bandeau de deux étages de 40 px hors du disque, boutons de coin et de marge', () => {
  const d = disposition(823, 707);
  assert.equal(d.portrait, false);
  assert.deepEqual(d.disque, { cx: 411.5, cy: 353.5, rayon: 353.5 });
  assert.deepEqual(d.marges, { haut: 0, bas: 0, gauche: 0, droite: 0 });
  const P = d.places;
  assert.deepEqual([P.addition, P.alterne, P.tresor, P.objectif], [
    { x: 0, y: 0, l: 240, h: 40 }, { x: 0, y: 40, l: 180, h: 40 }, { x: 583, y: 0, l: 240, h: 40 }, { x: 643, y: 40, l: 180, h: 40 }]);
  assert.deepEqual([P.lentille, P.temps, P.pause, P.vitesse, P.moins, P.plus], [
    { x: 0, y: 651, l: 56, h: 56 }, { x: 711, y: 651, l: 112, h: 56 }, { x: 711, y: 651, l: 56, h: 56 }, { x: 767, y: 651, l: 56, h: 56 },
    { x: 711, y: 595, l: 56, h: 56 }, { x: 767, y: 595, l: 56, h: 56 }]);
  // rien de permanent n'entre dans le disque ; le bandeau fait 80 px, 11 % de la hauteur (la règle des 15 %)
  for (const nom of ['addition', 'alterne', 'tresor', 'objectif', 'lentille', 'temps', 'plus', 'moins']) assert.ok(horsDuDisque(P[nom], d.disque), nom);
  assert.equal(2 * ETAGE, 80); assert.ok(2 * ETAGE / 707 <= 0.15);
  // la feuille du bas : 200 px au plus, entre les boutons du bas ; la rangée de puces au-dessus d'elle ; la ligne du carnet
  assert.deepEqual(P.feuille, { x: 64, y: 507, l: 639, h: 200 });
  assert.deepEqual(P.puces, { x: 64, y: 451, l: 639, h: 48 });
  assert.ok(P.carnet.y + P.carnet.h <= 707 && P.carnet.y >= 707 - 56 && P.carnet.x >= 56 && P.carnet.x + P.carnet.l <= 711, 'la ligne du carnet au bas du disque, entre les boutons');
  // à × 1, la boîte remplit le disque : 7,07 px par cellule, centrée
  const c = camera();
  assert.ok(Math.abs(c.echelle - 7.07) < 1e-9);
  const centre = versEcran(c, 52, 52);
  assert.ok(Math.abs(centre.x - 411.5) < 1e-9 && Math.abs(centre.y - 353.5) < 1e-9);
});

test('B2 : mise en page en portrait (369 × 905) — bandeau au-dessus du disque, boutons dessous, feuille dans les 344 px restants', () => {
  const d = disposition(369, 905), P = d.places;
  assert.equal(d.portrait, true);
  assert.deepEqual(d.disque, { cx: 184.5, cy: 264.5, rayon: 184.5 });
  assert.deepEqual([P.addition, P.tresor, P.alterne, P.objectif], [
    { x: 0, y: 0, l: 180, h: 40 }, { x: 189, y: 0, l: 180, h: 40 }, { x: 0, y: 40, l: 180, h: 40 }, { x: 189, y: 40, l: 180, h: 40 }]);
  assert.deepEqual([P.lentille, P.moins, P.plus, P.temps], [
    { x: 0, y: 449, l: 56, h: 56 }, { x: 257, y: 449, l: 56, h: 56 }, { x: 313, y: 449, l: 56, h: 56 }, { x: 257, y: 505, l: 112, h: 56 }]);
  assert.equal(905 - (P.temps.y + P.temps.h), 344);
  assert.deepEqual(P.feuille, { x: 0, y: 705, l: 369, h: 200 });
  assert.deepEqual(d.marges, { haut: 80, bas: 456, gauche: 0, droite: 0 });
  // la caméra, avec ces marges : 3,69 px par cellule, le disque sous le bandeau
  const c = camera(369, 905), centre = versEcran(c, 52, 52);
  assert.ok(Math.abs(c.echelle - 3.69) < 1e-9);
  assert.ok(Math.abs(centre.x - 184.5) < 1e-9 && Math.abs(centre.y - 264.5) < 1e-9);
});

test('B2 : le bandeau — addition, trésor et jetons, décompte du verrou, objectif abrégé, les bras coupés', () => {
  const base = { tic: 50, bilan: BILAN, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0] }], objectif: { id: 1, progres: 1, cible: 3, fin: 4800 },
    epingles: [{ numero: 3, x: 60, y: 40, t0: 10 }], jetons: { libres: 1 } };
  let b = bandeau(vueDe(base), 0);
  assert.equal(b.addition, '+ 74 − 60 − 12 ± 0 = + 2');
  assert.equal(b.tresor, 'Trésor 60 / 60 S');   // (refondu, décision 249 c, T2b-19 ; forme d'avant : « 60 / 60 S »)
  assert.deepEqual(b.jetons, ['libre', 'pris']);
  assert.equal(b.decompte, null);
  assert.deepEqual(b.objectif, ['Flocons tenus 1/3', 'hors le premier · 7:55']);
  assert.equal(b.alterne, null);
  // (refondu au lot S1-1d, S1-07 : « une addition sans mots » ; avant : '+ 74 − 72 = + 2')
  assert.equal(bandeau(vueDe(base), 0, { portrait: true }).addition, 'Revenu + 74\nDépensé − 72');
  // avant la fin du premier pouls (tic 59), la trame porte un bilan tout nul : pas d'addition « ± 0 ± 0 ± 0 ± 0 = ± 0 »
  // (banc, ctr-d-02-depart), mais l'attente du premier pouls et son décompte
  const zero = { S: { revenu: 0, entretien: 0, pertes: 0, echanges: 0, surplus: 0, arrondi: 0, ecart: 0 } };
  assert.equal(bandeau(vueDe({ ...base, tic: 17, bilan: zero }), 0).addition, 'Premier pouls dans 5 s');
  assert.equal(bandeau(vueDe({ ...base, tic: 0, bilan: zero }), 0, { portrait: true }).addition, 'Premier pouls dans 6 s');
  // après le premier pouls, une addition nulle s'écrit telle quelle
  assert.equal(bandeau(vueDe({ ...base, tic: 130, bilan: zero }), 0).addition, '± 0 ± 0 ± 0 ± 0 = ± 0');
  // le jeton levé : verrouillé 1 pouls, le bandeau montre son décompte
  const verrou = { ...base, tic: 300, jetons: { libres: 0, verrous: [{ fin: 360 }] } };
  b = bandeau(vueDe(verrou), 0);
  assert.deepEqual(b.jetons, ['pris', 'verrou']);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 1 pouls' », ici et plus bas)
  assert.equal(b.decompte, 'Appel libre dans 6 s');
  assert.equal(bandeau(vueDe({ ...verrou, tic: 335 }), 0).decompte, 'Appel libre dans 3 s');
  // la ligne Délié, seule (refondu, décision 249 c, 5, T2b-19 : « Cœur repu » n'est plus au bandeau ; forme d'avant : les deux en alternance, toutes les 3 s, ALTERNANCE)
  const deux = { ...base, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }], delie: { n: 2, x: 14 }, corps: [...goutte(52, 52), ...partsDeliees(2)] };   // (T2b-4, décision 193 c) les parts que compte `delie` sont au corps, de cinq cellules chacune ; forme d'avant : le compte de la trame seul
  assert.deepEqual([0, 2.9, 3.1, 5.9, 6.2].map(t => bandeau(vueDe(deux), t).alterne),
    // (T2b-16, décision 244) Formes d'avant : « Délié : 2 corps déliés »
    Array(5).fill('2 bras coupés, −14 S'));
  assert.deepEqual([0, 3.1].map(t => bandeau(vueDe({ ...deux, delie: { n: 0, x: 0 } }), t).alterne), [null, null]);
  assert.deepEqual([0, 3.1].map(t => bandeau(vueDe({ ...base, delie: { n: 1, x: 3.2 }, corps: [...goutte(52, 52), ...partsDeliees(1)] }), t).alterne), ['1 bras coupé, −3 S', '1 bras coupé, −3 S']);
  // sans cœur : pas de trésor
  assert.equal(bandeau(vueDe({ ...base, coeurs: [] }), 0).tresor, null);
});

// Un tronc de (56, 52) à (63, 52), relié au flocon F1 (centre (68, 52), rayon 2) par une veine qui porte le sucre vers la
// puce ; un capillaire (D = 5) entre (62, 52) et (63, 52), des veines (D = 50) ailleurs.
const TRONC = { numero: 7, t: 'tronc', cellules: segment(56, 52, 63, 52), longueur: 12 };
const CHEMIN = { corps: [...goutte(52, 52), ...segment(55, 52, 67, 52)], structures: [TRONC] };
const veine = (qm, jusque = 66) => segment(56, 52, 65, 52).map(([x]) => ({ x, y: 52, k: 0, D: x === 62 ? 5 : 50, Qm: x < jusque ? qm : 0 }));

test('B2 : la phrase de cause — en remontant le flux depuis la puce, le frein est l\'arête de plus forte perte de charge', () => {
  assert.deepEqual(puce(TRONC.cellules), [59, 52]);
  // le sucre va de F1 vers la puce (Qm négatif de x vers x + 1) : le chemin s'arrête sur une cellule du gisement
  assert.deepEqual(causeDe(vueDe({ ...CHEMIN, aretes: veine(-2) }), 59, 52), { source: 'flocon', pas: 4, calibre: 0 });
  // le flux s'arrête avant le flocon : il vient du corps
  assert.deepEqual(causeDe(vueDe({ ...CHEMIN, aretes: veine(-2, 64) }), 59, 52), { source: 'corps', pas: 4, calibre: 0 });
  // D = 50 partout : à égalité de perte de charge, le frein est l'arête la plus proche de la puce
  const egal = segment(56, 52, 65, 52).map(([x]) => ({ x, y: 52, k: 0, D: 50, Qm: -2 }));
  assert.deepEqual(causeDe(vueDe({ ...CHEMIN, aretes: egal }), 59, 52), { source: 'flocon', pas: 1, calibre: 1 });
  // aucun flux n'entre dans la puce
  assert.equal(causeDe(vueDe({ ...CHEMIN, aretes: veine(0) }), 59, 52), null);
  // le sucre va vers le flocon : il entre dans la puce par l'ouest, depuis le corps (le capillaire est en aval)
  assert.deepEqual(causeDe(vueDe({ ...CHEMIN, aretes: veine(2) }), 59, 52), { source: 'corps', pas: 1, calibre: 1 });
});

test('B2 : la feuille du bas — Vu / Pourquoi / Décision pour l\'épingle, le cœur, la structure et le bilan', () => {
  const monde = { tic: 420, bilan: BILAN, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }],
    epingles: [{ numero: 3, x: 68, y: 52, t0: 0 }, { numero: 5, x: 72, y: 30, t0: 100 }, { numero: 6, x: 40, y: 80, t0: 300 }], jetons: { libres: 0 } };
  let v = vueDe(monde);
  const epingle = (numero, rang) => ({ genre: 'epingle', numero, rang, x: 0, y: 0, puces: [] });
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'Son jeton est pris tant qu’elle tient.' »)
  assert.deepEqual(feuilleDe(v, epingle(3, 0)), { genre: 'epingle', vu: ['Cible : flocon de classe moyenne · âge 0:42'], pourquoi: ['Elle garde ton Appel tant qu’elle tient.'], decision: { nom: 'lever', texte: 'Lever' } });
  assert.deepEqual(feuilleDe(v, epingle(5, 1)).vu, ['Cible : tache moyenne · âge 0:32']);
  assert.deepEqual(feuilleDe(v, epingle(6, 2)).vu, ['Cible : sol · âge 0:12']);
  // (S1-2c1, décision 160 e) après [Lever], la feuille se ferme : l'état `leve` n'existe plus, le bandeau porte seul le décompte. Forme d'avant :
  // « feuilleDe(v, epingle(3, 0, true)) » rendait « jeton libre dans 1 pouls » sans bouton, avec l'épingle ou sans elle ; un état que le
  // contrôle ne posait plus (la branche était morte). Une épingle disparue n'a pas de feuille, et `leve` passé ici ne change rien.
  assert.equal(feuilleDe(vueDe({ ...monde, epingles: [] }), epingle(3, 0)), null);
  assert.deepEqual(feuilleDe(v, { ...epingle(3, 0), leve: true }), feuilleDe(v, epingle(3, 0)));
  // le cœur : trésor sur plafond, repu ; Pourquoi : le surplus du pouls ; aucun bouton
  assert.deepEqual(feuilleDe(v, { genre: 'coeur', rang: 0, leve: false, puces: [] }), { genre: 'coeur', vu: ['Trésor 60 / 60 S · ton cœur n’en prend plus'], pourquoi: ['Surplus du pouls : + 2 S'], decision: null });
  v = vueDe({ ...monde, coeurs: [{ x: 52, y: 52, tresor: [3, 0, 0], plafond: [60, 0, 0], faim: 3 }] });
  // (décision 157 e) « Cœur affamé » ne se dit que d'un corps qui ne gagne rien
  assert.deepEqual(feuilleDe(v, { genre: 'coeur', rang: 0, leve: false, puces: [] }).vu, ['Trésor 3 / 60 S']);
  v = vueDe({ ...monde, bilan: { S: { revenu: 20, entretien: -23, pertes: 0, echanges: 0, surplus: -3 } }, coeurs: [{ x: 52, y: 52, tresor: [3, 0, 0], plafond: [60, 0, 0], faim: 3 }] });
  // (décision 163 k) ni d'un cœur qui a encore du Trésor ; forme d'avant : « ['Trésor 3 / 60 S · Cœur affamé'] » avec tresor: [3, 0, 0]
  assert.deepEqual(feuilleDe(v, { genre: 'coeur', rang: 0, leve: false, puces: [] }).vu, ['Trésor 3 / 60 S']);
  v = vueDe({ ...monde, bilan: { S: { revenu: 20, entretien: -23, pertes: 0, echanges: 0, surplus: -3 } }, coeurs: [{ x: 52, y: 52, tresor: [0, 0, 0], plafond: [60, 0, 0], faim: 3 }] });
  assert.deepEqual(feuilleDe(v, { genre: 'coeur', rang: 0, leve: false, puces: [] }).vu, ['Trésor 0 / 60 S · Cœur affamé']);
  // la structure : nom, longueur, débit (tronçons dont la cellule du milieu porte son rang), phrase de cause
  const troncons = [{ x0: 56, y0: 52, x1: 62, y1: 52, debit: 14.4, classe: 1 }, { x0: 20, y0: 20, x1: 22, y1: 20, debit: 99, classe: 2 }];
  v = vueDe({ ...CHEMIN, aretes: veine(-2), troncons });
  assert.equal(debitStructure(v, 1), Math.fround(14.4));
  assert.deepEqual(feuilleDe(v, { genre: 'structure', numero: 7, rang: 0, leve: false, puces: [] }), {
    genre: 'structure', vu: ['Tronc · longueur 12 · débit 14 S par pouls'],
    pourquoi: ['Le débit vient d’un flocon ; il freine le plus à 4 cellules en amont, dans un capillaire.'], decision: null });
  v = vueDe({ ...CHEMIN, aretes: veine(0), troncons: [troncons[1]] });
  assert.equal(debitStructure(v, 1), null);
  assert.deepEqual(feuilleDe(v, { genre: 'structure', numero: 7, rang: 0, leve: false, puces: [] }).vu, ['Tronc · longueur 12 · débit —']);
  assert.deepEqual(feuilleDe(v, { genre: 'structure', numero: 7, rang: 0, leve: false, puces: [] }).pourquoi, ['Aucun débit n’entre dans sa puce.']);
  // une structure qui a disparu : pas de feuille
  assert.equal(feuilleDe(v, { genre: 'structure', numero: 99, rang: 0, leve: false, puces: [] }), null);
  // le bilan : les quatre termes et leurs lignes au dixième de S
  // refondu à la décision 198 (b) (cahier du J3, § 0.80 : la ligne d'outil quitte la feuille) ; forme d'avant : « pourquoi: ['écart 0,0 S', 'arrondi 1,0 S'] »
  v = vueDe({ bilan: { S: { ...BILAN.S, arrondi: 1, ecart: 0 } }, lignes: { S: [70.32, 4.08, -57.2, -2.91, -6, -3.5, 0, -2.5] } });
  assert.deepEqual(feuilleDe(v, { genre: 'bilan', leve: false, puces: [] }), {
    genre: 'bilan', decision: null,
    vu: ['Revenu + 74 S', '· extraction des gisements 70,3 S', '· détritus repris 4,1 S', 'Entretien − 60 S', '· entretien du tissu et des veines −57,2 S',
      '· pompe −2,9 S', 'Pertes − 12 S', '· part non recyclée −6,0 S', '· autodigestion et famine −3,5 S', '· trop-plein au-delà du Lobe gras 0,0 S',
      '· vers le sol −2,5 S', 'Échanges ± 0 S', 'Surplus + 2 S'],
    pourquoi: [] });
  assert.equal(feuilleDe(v, null), null);
});

test('B2 : « Remplacer quelle épingle ? » — l\'annonce du verrou et les épingles posées, la plus ancienne d\'abord', () => {
  const v = vueDe({ tic: 300, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 68, y: 52, t0: 50 }], jetons: { libres: 0 } });
  assert.deepEqual(questionDe(v, { x: 80, y: 40, typeAppel: 'etendue' }), {
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 1 pouls' »)
    texte: 'Remplacer quelle épingle ?', annonce: 'Un Appel se libère en 6 s',
    epingles: [{ numero: 5, rang: 1, texte: 'Cible 1 : flocon de classe moyenne · âge 0:25' }, { numero: 3, rang: 2, texte: 'Cible 2 : sol · âge 0:20' }] });
  // chaque choix porte le rang que la surcouche écrit près de son épingle sur la carte (banc, ctr-d-07-question)
  assert.equal(questionDe(v, null), null);
});

test('B2 : la carte de lecture — biomasse, concentration, Stock, veine la plus forte, reste ; flocon et tache ; elle ne masque pas ce qu\'elle décrit', () => {
  const aretes = [{ x: 52, y: 52, k: 0, D: 120, Qm: 0.5 }, { x: 51, y: 51, k: 2, D: 30, Qm: -4 }];
  const v = vueDe({ m: (x, y) => (x === 52 && y === 52 ? 0.63 : 1), phi: 0.41, stock: 2.25, aretes });
  // les 8 arêtes de (52, 52) : la plus forte (D = 120, un tronc), débit 6·|Qm| = 3 S par pouls
  assert.deepEqual(lectureDe(v, 52, 52), { biomasse: Math.fround(0.63), concentration: Math.fround(0.41), stock: 2.25, calibre: 2, debit: 3, reste: 299, cache: false,
    flocon: { reste: 299, resteInitial: 299, debit: 0, tenu: false, distance: 0, org: 0, lettre: 'S' }, tache: null });   // (décision 160 i : `org`, la rivale qui le tient ; lot T3-6, 279 d : `lettre`, la réserve d'une colonie est en P. Forme d'avant : sans elle)
  const cam = camera(), d = disposition(823, 707), ecran = (x, y, doigt) => ({ ...versEcran(cam, x, y), doigt });
  const c = carteDe(v, ecran(52.5, 52.5, false), cam, d);
  assert.deepEqual(c.lignes.slice(0, 5), ['biomasse 63 %', 'concentration 0,41', 'Stock 2,3 S', 'calibre tronc · débit 3 S par pouls', 'reste 299 S']);
  assert.deepEqual(c.lignes.slice(5), ['Flocon de classe moyenne · reste 299 S · débit 0 S par pouls · pas tenu', 'Une de tes cellules y touche.']);
  // sur une tache : « reste caché », sa classe et la distance
  const t = lectureDe(v, 72, 30);
  assert.equal(t.cache, true); assert.equal(t.reste, null);
  assert.equal(t.tache.classe, 1); assert.ok(t.tache.distance > 10);
  assert.ok(carteDe(v, ecran(72.5, 30.5, false), cam, d).lignes.includes('reste caché'));
  // hors de la boîte ou sur un mur : rien
  assert.equal(lectureDe(v, 0, 0), null);
  assert.equal(carteDe(v, ecran(0.5, 0.5, true), cam, d), null);
  // au doigt : une loupe × 2 en cadre pointillé au-dessus du doigt (au-dessous près du haut), la carte à côté ; à la
  // souris, la carte suit le pointeur (de l'autre côté près d'un bord)
  for (const [lecture, loupe] of [[ecran(52.5, 52.5, true), true], [ecran(52.5, 52.5, false), false], [ecran(52.5, 5.5, true), true], [ecran(97.5, 52.5, false), false], [ecran(30.5, 95.5, false), false]]) {
    const k = carteDe(v, lecture, cam, d), p = { x: lecture.x, y: lecture.y };
    assert.equal(k.loupe !== null, loupe);
    const dedans = (r, q) => q.x >= r.x && q.x <= r.x + r.l && q.y >= r.y && q.y <= r.y + r.h;
    assert.ok(!dedans(k, p), 'la carte ne couvre pas le point lu');
    assert.ok(k.x >= 0 && k.y >= 0 && k.x + k.l <= 823 && k.y + k.h <= 707, 'la carte tient dans l\'écran');
    if (loupe) {
      assert.deepEqual([k.loupe.rayon, k.loupe.facteur, k.loupe.pointille, k.loupe.x, k.loupe.y], [80, 2, true, p.x, p.y]);
      assert.ok(Math.hypot(k.loupe.cx - p.x, k.loupe.cy - p.y) >= k.loupe.rayon, 'la loupe ne se pose pas sous le doigt');
      assert.ok(k.loupe.cy - 80 >= 0 && k.loupe.cy + 80 <= 707);
      const r = { x: k.loupe.cx - 80, y: k.loupe.cy - 80, l: 160, h: 160 };
      assert.ok(k.x >= r.x + r.l || k.x + k.l <= r.x || k.y >= r.y + r.h || k.y + k.h <= r.y, 'la carte ne couvre pas la loupe');
    }
  }
});

test('B2 : les puces — une rangée de 4 au plus, qui nomme les candidats, la puce ouverte marquée', () => {
  const v = vueDe({ ...CHEMIN, epingles: [{ numero: 3, x: 60, y: 40 }] });
  const feuille = { genre: 'structure', numero: 7, rang: 0, x: 59, y: 52, leve: false,
    puces: [{ genre: 'structure', numero: 7, rang: 0 }, { genre: 'coeur', rang: 0 }, { genre: 'epingle', numero: 3, rang: 0 }] };
  assert.deepEqual(pucesRangee(v, feuille), [{ k: 0, texte: 'Tronc', ouverte: true }, { k: 1, texte: 'Cœur', ouverte: false }, { k: 2, texte: 'Épingle', ouverte: false }]);
  assert.deepEqual(pucesRangee(v, null), []);
  assert.deepEqual(pucesRangee(v, { genre: 'bilan', leve: false, puces: [] }), []);
});

test('B2 : le modèle de l\'écran — états du contrôle, ligne du carnet, vitesse effective, loupe de sélection en cadre plein', () => {
  const v = vueDe({ tic: 50, bilan: BILAN, coeurs: [{ x: 52, y: 52, tresor: [20, 0, 0], plafond: [60, 0, 0] }], objectif: { id: 1, progres: 0, cible: 3, fin: 4800 } });
  const cam = camera(), d = disposition(823, 707);
  const etat = { feuille: null, question: null, loupe: { x: 400, y: 300, cx: 400, cy: 300, rayon: 80, facteur: 2, candidats: [] }, ruban: null, lecture: null,
    pause: false, vitesse: 4, lent: false, lentille: 1, palier: 0 };
  const m = modeleHud({ vue: v, etat, ligne: { cle: 'appel', voix: 'conseil', texte: 'Glisse depuis ton corps vers un flocon.', debut: 0, fin: 6 }, temps: 1,
    vitesse: { choisie: 4, effective: 2.6 }, camera: cam, disposition: d, emergences: [] });
  assert.equal(m.bandeau.addition, '+ 74 − 60 − 12 ± 0 = + 2');
  assert.deepEqual(m.temps, { pause: false, vitesse: '× 4 → × 2,6' });
  assert.deepEqual(m.lentille, { active: true, texte: 'Lentille' });
  assert.deepEqual(m.loupe, { x: 400, y: 300, cx: 400, cy: 300, rayon: 80, facteur: 2, plein: true });
  assert.deepEqual(m.carnet, { voix: 'conseil', texte: 'Glisse depuis ton corps vers un flocon.', place: d.places.carnet });
  // les deux gestes du second contrôle du lot C (point 3) sont des conseils dits dans la voix du carnet : data-voix « carnet »
  const geste = modeleHud({ vue: v, etat, ligne: { cle: 'tenu', voix: 'conseil', carnet: true, texte: 'Ce flocon est déjà tenu.', debut: 0, fin: Infinity }, temps: 1,
    vitesse: { choisie: 4, effective: null }, camera: cam, disposition: d, emergences: [] });
  assert.equal(geste.carnet.voix, 'carnet');
  assert.equal(m.feuille, null); assert.equal(m.question, null); assert.equal(m.lecture, null);
  const pause = modeleHud({ vue: v, etat: { ...etat, loupe: null, pause: true, vitesse: 0, lentille: 0 }, ligne: null, temps: 1, vitesse: { choisie: 0, effective: null }, camera: cam, disposition: d, emergences: [] });
  assert.deepEqual(pause.temps, { pause: true, vitesse: 'pause' });
  assert.equal(pause.loupe, null); assert.equal(pause.carnet, null); assert.equal(pause.lentille.active, false);
  // une feuille ouverte : la ligne du carnet monte au-dessus de la rangée de puces
  const f = modeleHud({ vue: v, etat: { ...etat, loupe: null, feuille: { genre: 'coeur', rang: 0, x: 52, y: 52, leve: false, puces: [{ genre: 'coeur', rang: 0 }] } },
    ligne: { cle: 'appel', voix: 'conseil', texte: 'x', debut: 0, fin: 6 }, temps: 1, vitesse: { choisie: 4, effective: null }, camera: cam, disposition: d, emergences: [] });
  assert.ok(f.carnet.place.y + f.carnet.place.h <= d.places.puces.y, 'la ligne du carnet reste visible au-dessus de la feuille');
  assert.deepEqual(f.puces, [{ k: 0, texte: 'Cœur', ouverte: true }]);
  // « Remplacer quelle épingle ? » ouverte : la ligne du carnet ne transparaît pas sous elle, elle monte au-dessus
  const q = modeleHud({ vue: vueDe({ tic: 300, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 68, y: 52, t0: 50 }], jetons: { libres: 0 } }),
    etat: { ...etat, loupe: null, question: { x: 80, y: 40, typeAppel: 'etendue' } }, ligne: { cle: 'deuxJetons', voix: 'conseil', texte: 'x', debut: 0, fin: 6 }, temps: 1,
    vitesse: { choisie: 1, effective: null }, camera: cam, disposition: d, emergences: [] });
  assert.ok(q.question && q.carnet.place.y + q.carnet.place.h <= d.places.feuille.y, 'la ligne du carnet au-dessus de la question');
});

test('B2 : les cartes de titre et de fin, et la planche datée dans l\'ordre du temps', () => {
  assert.deepEqual(carteTitreModele({ sauvegarde: true }), {
    jeu: 'PLASMODE', lieu: 'Éveil', page: { titre: 'Jour 1', texte: 'Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas encore.' },
    boutons: [{ nom: 'continuer', texte: 'Continuer' }, { nom: 'commencer', texte: 'Commencer' }] });
  assert.deepEqual(carteTitreModele({ sauvegarde: false }).boutons, [{ nom: 'commencer', texte: 'Commencer' }]);
  const planche = [{ nom: 'Avancée', numero: 31, tic: 1500, image: null }, { nom: 'Tronc', numero: 11, tic: 720, image: 'data:image/png;base64,AA' }];
  assert.deepEqual(carteFinModele({ cause: 'objectif', tics: 2380, pic: 812, tenus: 3, cible: 3 }, planche), {
    // (refondu au lot V1 du J3, décision 148 c : la victoire dit ce qui l'a donnée, textes/fins.js) ; forme d'avant :
    //   titre: 'Objectif tenu', lignes: ['Durée 3:58', 'Pic de cellules : 812', 'Flocons tenus 3/3'], bouton: 'Rejouer',
    titre: 'Objectif tenu', lignes: ['Durée 3:58', 'Pic de cellules : 812', 'Flocons tenus 3/3', 'Tu as tenu 3 flocons à la fois.'], bouton: 'Rejouer',
    planche: { titre: 'Planche datée', entrees: [{ nom: 'Tronc', tic: 720, texte: 'Tronc · 1:12', image: 'data:image/png;base64,AA' }, { nom: 'Avancée', tic: 1500, texte: 'Avancée · 2:30', image: null }] } });
});

test('B2 : tous les textes du bandeau, des feuilles et des cartes passent le relevé du lexique', () => {
  const v = vueDe({ tic: 420, bilan: BILAN, lignes: { S: [70, 4, -57, -3, -6, -3, 0, -2] }, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }],
    delie: { n: 2, x: 14 }, corps: [...goutte(52, 52), ...partsDeliees(2)], objectif: { id: 1, progres: 1, cible: 3, fin: 4800 }, epingles: [{ numero: 3, x: 68, y: 52 }], jetons: { libres: 0, verrous: [{ fin: 450 }] } });
  const textes = [];
  for (const t of [0, 3.5]) { const b = bandeau(v, t); textes.push(b.addition, b.alterne, b.tresor, b.decompte, ...b.objectif); }
  textes.push(attentePouls(0), attentePouls(58));
  for (const f of [{ genre: 'epingle', numero: 3, rang: 0 }, { genre: 'coeur', rang: 0 }, { genre: 'bilan' }]) { const s = feuilleDe(v, { leve: false, puces: [], ...f }); textes.push(...s.vu, ...s.pourquoi, s.decision?.texte ?? ''); }
  const q = questionDe(v, { x: 80, y: 40, typeAppel: 'etendue' });
  textes.push(q.texte, q.annonce, ...q.epingles.map(e => e.texte));
  const cam = camera();
  textes.push(...carteDe(v, { ...versEcran(cam, 52.5, 52.5), doigt: true }, cam, disposition(823, 707)).lignes);
  const titre = carteTitreModele({ sauvegarde: true }), fin = carteFinModele({ cause: 'plusDeCoeur', tics: 999, pic: 300, tenus: 1, cible: 3 }, [{ nom: 'Étoile', tic: 900, image: null }]);
  textes.push(titre.jeu, titre.lieu, titre.page.titre, titre.page.texte, ...titre.boutons.map(b => b.texte), fin.titre, ...fin.lignes, fin.bouton, fin.planche.titre, ...fin.planche.entrees.map(e => e.texte));
  for (const s of textes.filter(Boolean)) { const m = relever(s); assert.equal(m.length, 0, decrireManques(s, m)); }
});

// ---------------------------------------------------------------- le DOM, sur un document factice

function hudFactice({ largeur = 823, hauteur = 707 } = {}) {
  const document = creerDocument(), boutons = [], rappels = [];
  const controle = { bouton: (nom, k) => { boutons.push(k === undefined ? [nom] : [nom, k]); return true; } };
  const hud = creerHud({ document, racine: document.body, controle, commencer: () => rappels.push('commencer'), continuer: () => rappels.push('continuer'), rejouer: () => rappels.push('rejouer') });
  hud.disposer(largeur, hauteur);
  return { document, hud, boutons, rappels, racine: document.body };
}
const MODELE = () => {
  const v = vueDe({ tic: 420, bilan: BILAN, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 }], objectif: { id: 1, progres: 1, cible: 3, fin: 4800 },
    epingles: [{ numero: 3, x: 68, y: 52, t0: 0 }, { numero: 5, x: 72, y: 30, t0: 100 }], jetons: { libres: 0 }, structures: [TRONC], corps: CHEMIN.corps });
  const etat = { feuille: { genre: 'epingle', numero: 3, rang: 0, x: 68, y: 52, leve: false, puces: [{ genre: 'epingle', numero: 3, rang: 0 }, { genre: 'coeur', rang: 0 }] },
    question: null, loupe: null, ruban: null, lecture: null, pause: false, vitesse: 2, lent: false, lentille: 0, palier: 0 };
  return { v, etat, modele: modeleHud({ vue: v, etat, ligne: { cle: 'coeurRepu', voix: 'aparte', texte: 'Le centre ne grossit plus. Le reste pousse.', debut: 0, fin: 6 }, temps: 1,
    vitesse: { choisie: 2, effective: null }, camera: camera(), disposition: disposition(823, 707), emergences: [{ numero: 7, nom: 'Tronc', x: 59, y: 52 }] }) };
};

test('B2 : le DOM — chaque place reçoit son texte, un texte inchangé n\'est pas réécrit, aucun texte sous 14 px', () => {
  const { hud, racine } = hudFactice(), { modele } = MODELE();
  hud.image(modele);
  assert.equal(role(racine, 'addition').textContent, '+ 74 − 60 − 12 ± 0 = + 2');
  assert.equal(role(racine, 'alterne').textContent, '');   // (249 c, 5) forme d'avant : « Cœur repu »
  assert.match(role(racine, 'tresor').textContent, /^Trésor 60 \/ 60 S/);
  assert.deepEqual(chercher(role(racine, 'jetons'), e => e.getAttribute('data-etat') !== null).map(e => e.getAttribute('data-etat')), ['pris', 'pris']);
  assert.equal(role(racine, 'objectif').textContent, 'Flocons tenus 1/3hors le premier · 7:18');
  assert.equal(role(racine, 'vitesse').textContent, '× 2');
  assert.equal(role(racine, 'carnet').textContent, 'Le centre ne grossit plus. Le reste pousse.');
  assert.equal(role(racine, 'carnet').getAttribute('data-voix'), 'aparte');
  const feuille = role(racine, 'feuille');
  assert.ok(visible(feuille));
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : une espace ordinaire)
  assert.equal(role(feuille, 'vu').textContent, 'VuCible\u00a0: flocon de classe moyenne · âge 0:42');
  assert.equal(role(feuille, 'decision').textContent, 'DécisionLever');
  assert.deepEqual(chercher(role(racine, 'puces'), e => e.getAttribute('data-puce') !== null).map(e => e.textContent), ['Épingle', 'Cœur']);
  assert.deepEqual(chercher(role(racine, 'emergences'), e => e.getAttribute('data-numero') !== null).map(e => e.textContent), ['Tronc']);
  assert.ok(!visible(role(racine, 'question')) && !visible(role(racine, 'lecture')) && !visible(role(racine, 'loupe')));
  // la même image : aucune réécriture
  const avant = chercher(racine, () => true).reduce((s, e) => s + e.ecritures, 0);
  hud.image(modele);
  assert.equal(chercher(racine, () => true).reduce((s, e) => s + e.ecritures, 0), avant);
  // les tailles : aucun texte sous 14 px, les puces à 48 px au toucher, les boutons de 56 px
  const tailles = [...STYLE.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]));
  assert.ok(tailles.length > 0 && tailles.every(t => t >= TEXTE_MIN), `tailles : ${tailles.join(', ')}`);
  assert.equal(TEXTE_MIN, 14); assert.equal(PUCE_TOUCHER, 48); assert.equal(BOUTON, 56);
  assert.match(STYLE, /\.puce\s*\{[^}]*min-width:\s*48px[^}]*min-height:\s*48px/);
  // les places suivent la mise en page
  assert.deepEqual([role(racine, 'addition').style.left, role(racine, 'addition').style.top, role(racine, 'addition').style.width, role(racine, 'addition').style.height], ['0px', '0px', '240px', '40px']);
  assert.deepEqual([role(racine, 'temps').style.left, role(racine, 'temps').style.top], ['711px', '651px']);
});

test('B2 : le DOM — les boutons rendent leur nom au contrôle, les cartes leurs rappels ; aucun ne prend le clavier', () => {
  const { hud, racine, boutons, rappels } = hudFactice(), { v, etat, modele } = MODELE();
  hud.image(modele);
  for (const r of ['lentille', 'pause', 'vitesse', 'plus', 'moins', 'addition']) role(racine, r).declencher('click');
  role(role(racine, 'feuille'), 'lever').declencher('click');
  chercher(role(racine, 'puces'), e => e.getAttribute('data-puce') === '1')[0].declencher('click');
  chercher(role(racine, 'emergences'), e => e.getAttribute('data-numero') === '7')[0].declencher('click');
  // la question : ses épingles, la plus ancienne d'abord, rendent remplacer
  hud.image(modeleHud({ vue: v, etat: { ...etat, feuille: null, question: { x: 80, y: 40, typeAppel: 'etendue' } }, ligne: null, temps: 2, vitesse: { choisie: 2, effective: null },
    camera: camera(), disposition: disposition(823, 707), emergences: [] }));
  const q = role(racine, 'question');
  assert.ok(visible(q) && !visible(role(racine, 'feuille')));
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : une espace ordinaire)
  assert.equal(role(q, 'texte').textContent, 'Remplacer quelle épingle\u00a0?');
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 1 pouls' »)
  assert.equal(role(q, 'annonce').textContent, 'Un Appel se libère en 6 s');
  const choix = chercher(q, e => e.getAttribute('data-epingle') !== null);
  assert.deepEqual(choix.map(e => e.getAttribute('data-epingle')), ['3', '5']);
  choix[1].declencher('click');
  assert.deepEqual(boutons, [['lentille'], ['pause'], ['vitesse'], ['plus'], ['moins'], ['bilan'], ['lever'], ['puce', 1], ['structure', 7], ['remplacer', 5]]);
  assert.ok(chercher(racine, e => e.tagName === 'BUTTON').every(e => e.tabIndex === -1), 'aucun bouton ne prend le focus (Espace reste la pause)');
  // la carte de titre, puis la carte de fin et sa planche
  hud.titre({ sauvegarde: true });
  const titre = role(racine, 'titre');
  assert.ok(visible(titre));
  assert.match(titre.textContent, /^PLASMODEÉveilJour 1Boîte 7, premier jour\./);
  chercher(titre, e => e.getAttribute('data-nom') === 'continuer')[0].declencher('click');
  chercher(titre, e => e.getAttribute('data-nom') === 'commencer')[0].declencher('click');
  hud.cacher();
  assert.ok(!visible(titre));
  hud.fin({ cause: 'finDatee', tics: 4800, pic: 640, tenus: 2, cible: 3 }, [{ nom: 'Tronc', numero: 11, tic: 720, image: 'data:image/png;base64,AA' }, { nom: 'Delta', numero: 21, tic: 1100, image: null }]);
  const fin = role(racine, 'fin');
  assert.ok(visible(fin));
  // (refondu au lot V1 du J3, décision 148 c : « Fin datée » devient « Temps écoulé », la carte dit la cause et ce qui
  // aurait gagné, textes/fins.js) ; forme d'avant :
  //   assert.match(fin.textContent, /^Fin datéeDurée 8:00Pic de cellules : 640Flocons tenus 2\/3Rejouer/);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : des espaces ordinaires)
  assert.match(fin.textContent, /^Temps écouléDurée 8:00Pic de cellules\u00a0: 640Flocons tenus 2\/3Tu n'as pas tenu 3 flocons à la fois\.Pour gagner\u00a0: tiens 3 flocons à la fois, hors le premier\.Rejouer/);
  assert.deepEqual(chercher(role(fin, 'planche'), e => e.getAttribute('data-tic') !== null).map(e => [e.getAttribute('data-tic'), e.textContent]), [['720', 'Tronc · 1:12'], ['1100', 'Delta · 1:50']]);
  assert.equal(chercher(role(fin, 'planche'), e => e.tagName === 'IMG')[0].getAttribute('src'), 'data:image/png;base64,AA');
  chercher(fin, e => e.getAttribute('data-nom') === 'rejouer')[0].declencher('click');
  assert.deepEqual(rappels, ['continuer', 'commencer', 'rejouer']);
});

test('B2 : le DOM — la loupe de sélection en cadre plein, la loupe de lecture en pointillé, la carte à côté', () => {
  const { hud, racine } = hudFactice(), v = vueDe({ phi: 0.4 });
  const base = { feuille: null, question: null, ruban: null, pause: false, vitesse: 1, lent: false, lentille: 0, palier: 0 };
  hud.image(modeleHud({ vue: v, etat: { ...base, loupe: { x: 300, y: 300, cx: 300, cy: 300, rayon: 80, facteur: 2, candidats: [] }, lecture: null }, ligne: null, temps: 0,
    vitesse: { choisie: 1, effective: null }, camera: camera(), disposition: disposition(823, 707), emergences: [] }));
  const loupe = role(racine, 'loupe');
  assert.ok(visible(loupe));
  assert.equal(loupe.getAttribute('data-cadre'), 'plein');
  assert.deepEqual([loupe.style.left, loupe.style.top, loupe.style.width], ['220px', '220px', '160px']);
  hud.image(modeleHud({ vue: v, etat: { ...base, loupe: null, lecture: { ...versEcran(camera(), 52.5, 52.5), doigt: true } }, ligne: null, temps: 0,
    vitesse: { choisie: 1, effective: null }, camera: camera(), disposition: disposition(823, 707), emergences: [] }));
  assert.ok(!visible(loupe));
  const lecture = role(racine, 'lecture');
  assert.ok(visible(lecture));
  assert.equal(role(lecture, 'loupe-lecture').getAttribute('data-cadre'), 'pointille');
  assert.match(role(lecture, 'carte').textContent, /^biomasse 100 %concentration 0,40Stock 0 S/);
});

// Arbitrages du directeur sur le second contrôle du lot C (point 4) : la puce « Tronc » d'une première apparition se
// posait au-dessus de sa pointe quoi qu'il y ait là, et couvrait l'étiquette de la flèche de faim (banc). Elle prend la
// première place libre parmi dessus, dessous, à droite, à gauche, en évitant les étiquettes de la toile (etiquettesScene :
// la flèche de faim, les rangs de la question, les nombres de Flux) et les puces déjà posées.
test('B2 : la puce d\'une première apparition évite les étiquettes de la toile (flèche de faim)', () => {
  const v = vueDe({ tic: 420, bilan: BILAN, coeurs: [{ x: 52, y: 52, tresor: [0, 0, 0], plafond: [60, 0, 0], faim: 3, cible: [68, 52] }],
    objectif: { id: 1, progres: 0, cible: 3, fin: 4800 }, structures: [TRONC], corps: CHEMIN.corps });
  // (T2b-29, décision 274 d) au téléphone, un nom se pose à côté du corps, relié par un fil : cette règle-ci est celle d'un grand écran, `e` au-dessus de 1, mêmes places ; forme d'avant : « disposition(823, 707) » telle quelle
  const cam = camera(), telephone = disposition(823, 707), d = { ...telephone, e: 1.01 }, etat = { feuille: null, question: null, loupe: null, ruban: null, lecture: null, pause: false, vitesse: 1, lent: false, lentille: 0, palier: 0 };
  const s = scene(v, etat, cam), etiquettes = etiquettesScene(s, []);
  assert.equal(etiquettes.length, 1, 'l\'étiquette de la flèche de faim');
  const f = etiquettes[0];
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → flocon' »
  // (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part vers ce qui te nourrit »)
  assert.equal(f.texte, 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit');
  assert.ok(f.l > 0 && f.h === 18 && f.y < s.fleche.y0, 'au-dessus du milieu de la flèche');
  // (T2b-4, décision 203 b) à trois cellules de plus du cœur : une puce ne prend plus son toucher, et au-dessus de (59, 52) elle le couvrait
  const apparition = [{ numero: 7, t: 0, nom: 'Tronc', x: 62, y: 52 }];
  const entree = { vue: v, etat, ligne: null, temps: 1, vitesse: { choisie: 1, effective: null }, camera: cam, disposition: d, emergences: apparition };
  const croise = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
  const rect = e => ({ x: e.x - e.l / 2, y: e.y - e.h / 2, l: e.l, h: e.h });
  // sans étiquettes données : au-dessus, comme avant, et sur l'étiquette
  const avant = modeleHud(entree).emergences[0];
  assert.equal(avant.place, 'dessus');
  assert.ok(croise(boitePuce(avant, {}), rect(f)), 'la puce au-dessus couvre l\'étiquette de la flèche (le défaut du banc)');
  // avec les étiquettes de la toile : une autre place, qui ne couvre rien
  const apres = modeleHud({ ...entree, etiquettes }).emergences[0];
  assert.notEqual(apres.place, 'dessus');
  assert.equal(apres.dessus, false);
  const b = boitePuce(apres, {});
  assert.ok(!croise(b, rect(f)), `puce ${JSON.stringify(b)} contre étiquette ${JSON.stringify(rect(f))}`);
  assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.l <= 823 && b.y + b.h <= 707, 'dans l\'écran');
  const auTelephone = modeleHud({ ...entree, disposition: telephone, etiquettes }).emergences[0]; assert.equal(auTelephone.place, 'cote'); assert.ok(!croise(boitePuce(auTelephone, {}), rect(f)), 'au téléphone non plus');
  // le DOM suit la place (data-place), et la garde (modèle repris) aussi
  const { hud, racine } = hudFactice();
  hud.image(modeleHud({ ...entree, etiquettes }, {}));
  const bouton = chercher(role(racine, 'emergences'), e => e.getAttribute('data-numero') === '7')[0];
  assert.equal(bouton.getAttribute('data-place'), apres.place);
});

// Arbitrages du directeur sur le troisième contrôle du lot C (08/12, 3 h 30, point 4) : le placement de la puce évite aussi
// les places fixes du HUD (bandeau, carte d'objectif, ligne du carnet, boutons de coin). Une structure près du bas du
// disque, l'étiquette de la flèche au-dessus de sa pointe : dessus couvre l'étiquette, dessous couvrait la ligne du carnet
// (recouvrement() ne recevait pas les places de la disposition) ; la puce se pose à droite.
test('B2 : la puce d\'une première apparition évite les places fixes du HUD (structure près du bas, flèche au-dessus)', () => {
  const v = vueDe({ tic: 420, bilan: BILAN, structures: [{ numero: 9, t: 'tronc', cellules: segment(48, 90, 56, 90), longueur: 9 }] });
  // (T2b-29, décision 274 d) au téléphone, un nom se pose à côté du corps, relié par un fil : cette règle-ci est celle d'un grand écran, `e` au-dessus de 1, mêmes places ; forme d'avant : « disposition(823, 707) » telle quelle
  const cam = camera(), telephone = disposition(823, 707), d = { ...telephone, e: 1.01 }, etat = { feuille: null, question: null, loupe: null, ruban: null, lecture: null, pause: false, vitesse: 1, lent: false, lentille: 0, palier: 0 };
  const pointe = versEcran(cam, 52.5, 90.5);
  assert.ok(pointe.y > d.places.carnet.y - PUCE_TOUCHER - 6 && pointe.y + 6 + PUCE_TOUCHER <= 707, 'dessous tient dans l\'écran mais touche la ligne du carnet');
  const fleche = { texte: 'Ton cœur → flocon', x: pointe.x, y: pointe.y - 36, l: 160, h: 18 };
  const apparition = [{ numero: 9, t: 0, nom: 'Tronc', x: 52, y: 90 }];
  const ligne = { cle: 'lire', voix: 'conseil', texte: 'Clique un flocon.', debut: 0, fin: Infinity };
  const entree = { vue: v, etat, ligne, temps: 1, vitesse: { choisie: 1, effective: null }, camera: cam, disposition: d, emergences: apparition, etiquettes: [fleche] };
  const croise = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
  const P = d.places, fixes = ['addition', 'alterne', 'tresor', 'objectif', 'carnet', 'lentille', 'temps', 'plus', 'moins'];
  for (const m of [modeleHud(entree), modeleHud(entree, {})]) {
    const a = m.emergences[0], b = boitePuce(a, {});
    assert.ok(m.carnet !== null, 'la ligne du carnet est montrée');
    assert.ok(!croise(b, m.carnet.place), `puce ${JSON.stringify(b)} (${a.place}) sur la ligne du carnet ${JSON.stringify(m.carnet.place)}`);
    for (const f of fixes) assert.ok(!croise(b, P[f]), `puce ${JSON.stringify(b)} (${a.place}) sur la place ${f}`);
    assert.ok(!croise(b, { x: fleche.x - fleche.l / 2, y: fleche.y - fleche.h / 2, l: fleche.l, h: fleche.h }), 'ni sur l\'étiquette de la flèche');
    assert.equal(a.place, 'droite');
  }
  const auTelephone = modeleHud({ ...entree, disposition: telephone }), t = boitePuce(auTelephone.emergences[0], {}); assert.equal(auTelephone.emergences[0].place, 'cote');
  for (const q of [auTelephone.carnet.place, ...fixes.map(f => P[f]), { x: fleche.x - fleche.l / 2, y: fleche.y - fleche.h / 2, l: fleche.l, h: fleche.h }]) assert.ok(!croise(t, q), `au téléphone : ${JSON.stringify(t)} sur ${JSON.stringify(q)}`);
  // sans ligne affichée, la place de la ligne du carnet reste évitée (place fixe)
  const sans = modeleHud({ ...entree, ligne: null }).emergences[0];
  assert.ok(!croise(boitePuce(sans, {}), P.carnet));
  // pucesEcran, la fonction publique, prend les places à éviter
  const seule = pucesEcran(v, apparition, cam, [fleche], fixes.map(f => P[f]))[0];
  assert.equal(seule.place, 'droite');
});

// Troisième contrôle du lot C, arbitrage 2 du 08/12 à 3 h 30 : le modèle gardé (modeleHud avec `sortie`, relu à chaque trame
// dans ses objets repris, ses lignes gardées par leurs valeurs) montre exactement ce que montre le modèle neuf (sans sortie,
// fait par carteDe, questionDe, feuilleDe et pucesRangee), trame après trame, sur 300 trames réelles d'Éveil (graine 1,
// journal de J1-01, tics 900 à 1 199), avec chaque panneau ouvert : la carte de lecture (doigt et souris, en plusieurs
// points : un flocon, une tache, le corps, le sol), la question, la feuille de l'épingle, du cœur, d'une structure et du
// bilan, et la rangée de puces.
test('B2 : le modèle gardé d\'un panneau ouvert montre ce que montre le modèle neuf, sur 300 trames réelles', async () => {
  const { readFileSync } = await import('node:fs');
  const { creerPartie, avancerPartie, prendreTrame, rendreTrame } = await import('../src/jeu/partie.js');
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
  const journal = JSON.parse(readFileSync(new URL('./donnees/j1-01-g1.json', import.meta.url), 'utf8')).journal;
  const P = creerPartie(sansS1(lieu), { graine: 1, journal });   // (S1 § 0.4 : journal d'avant les données S1)
  avancerPartie(P, 900, { auDela: true });
  const d = disposition(823, 707), cam = camera(), lire = creerLecteur();
  const sorties = new Map(), points = [[411, 353], [300, 250], [520, 420], [600, 300], [200, 500], [450, 200]];
  let vues = 0, ouverts = { lecture: 0, question: 0, epingle: 0, coeur: 0, structure: 0, bilan: 0 };
  const comparer = (cle, etat, vue) => {
    if (!sorties.has(cle)) sorties.set(cle, {});
    const entree = { vue, etat, ligne: null, temps: vue.tic / 10, camera: cam, disposition: d, emergences: [], etiquettes: [] };
    const garde = modeleHud(entree, sorties.get(cle)), neuf = modeleHud(entree);
    const lignes = m => (m.lecture ? { lignes: [...m.lecture.lignes], x: m.lecture.x, y: m.lecture.y, h: m.lecture.h, loupe: m.lecture.loupe && { ...m.lecture.loupe } } : null);
    assert.deepEqual(lignes(garde), lignes(neuf), `${cle}, tic ${vue.tic} : carte de lecture`);
    assert.deepEqual(garde.question && { ...garde.question, epingles: garde.question.epingles.map(e => ({ ...e })) }, neuf.question, `${cle}, tic ${vue.tic} : question`);
    assert.deepEqual(garde.feuille && { ...garde.feuille, vu: [...garde.feuille.vu], pourquoi: [...garde.feuille.pourquoi] }, neuf.feuille, `${cle}, tic ${vue.tic} : feuille`);
    assert.deepEqual(garde.puces.map(p => ({ ...p })), neuf.puces, `${cle}, tic ${vue.tic} : puces`);
    if (neuf.lecture) ouverts.lecture++;
    if (neuf.question && neuf.question.epingles.length > 0) ouverts.question++;
    if (neuf.feuille) ouverts[neuf.feuille.genre]++;
  };
  const etats = new Map();   // un état par panneau, gardé d'une trame à l'autre (comme celui du contrôle)
  const etatDe = (cle, f) => { if (!etats.has(cle)) etats.set(cle, f()); return etats.get(cle); };
  let prise = null;
  while (vues < 300) {
    avancerPartie(P, 1, { auDela: true });
    const t = prendreTrame(P);
    if (t === null) continue;
    if (prise !== null) rendreTrame(P, prise.buffer);
    prise = t;
    const vue = lire.lire(t.buffer);
    vues++;
    for (const [k, [x, y]] of points.entries()) {
      comparer(`doigt ${k}`, etatDe(`doigt ${k}`, () => ({ lecture: { x, y, doigt: true } })), vue);
      comparer(`souris ${k}`, etatDe(`souris ${k}`, () => ({ lecture: { x, y, doigt: false } })), vue);
    }
    comparer('question', etatDe('question', () => ({ question: { x: 60, y: 52, typeAppel: 'etendue' } })), vue);
    const E = vue.epingles;
    if (E[0] >= 0) comparer(`épingle ${E[0]}`, etatDe(`épingle ${E[0]}`, () => ({ feuille: { genre: 'epingle', numero: E[0], rang: 0, leve: false, puces: [{ genre: 'epingle', numero: E[0] }] } })), vue);
    comparer('cœur', etatDe('cœur', () => ({ feuille: { genre: 'coeur', rang: 0, leve: false, puces: [{ genre: 'coeur', rang: 0 }] } })), vue);
    comparer('bilan', etatDe('bilan', () => ({ feuille: { genre: 'bilan', leve: false, puces: [] } })), vue);
    const S = vue.structures;
    if (S[0] >= 0) {
      const numero = S[0], t = S[1] & 15;
      comparer(`structure ${numero}`, etatDe(`structure ${numero}/${t}`, () => ({ feuille: { genre: 'structure', numero, t, rang: 0, leve: false, puces: [{ genre: 'structure', numero, t }, { genre: 'coeur', rang: 0 }] } })), vue);
    }
  }
  for (const [nom, n] of Object.entries(ouverts)) assert.ok(n > 0, `aucun panneau ${nom} ouvert`);
});
