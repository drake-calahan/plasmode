// Lot U1c du J3 (décisions 125 c, 125 d, 126 ; audit de la passe d'interface, § 3.5, tâche U1-9 du § 5) : les bulles de
// première rencontre. Le module src/interface/rencontres.js ne lit que la trame ; une bulle à la fois, une seule fois par
// campagne ; la liste des bulles vues est gardée par l'écran (vues()) et par l'enregistrement de la campagne
// (rencontres(), noterRencontres()) ; hud.js place la bulle et son trait sous la disposition u1.
// Mutations qui doivent faire échouer ces essais : une bulle remontrée quand la même trame repasse ; deux bulles à la fois
// (ou la seconde perdue) quand deux déclencheurs tombent au même tic ; la bulle gardée au-delà de 10 s ou après la croix ;
// la liste des vues non relue d'une séance à l'autre ; la bulle posée sur un panneau fixe ; la bulle montrée à l'acte II.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, redimensionner, poserBoite, versEcranDans } from '../src/interface/camera.js';
import { disposition, creerHud, modeleHud, STYLE } from '../src/interface/hud.js';
import { duree } from '../src/interface/textes/eveil.js';
import { creerEnregistrement } from '../src/jeu/enregistrement.js';
import { creerRencontres, BULLES, DUREE_BULLE, DUREE_EFFACEMENT, TEXTES_BULLES } from '../src/interface/rencontres.js';

// une vue factice : les champs que lit rencontres.js, vides (W × H cellules)
function vueVide(tic = 0, W = 20, H = 20) {
  const plein = (n, v) => new Float32Array(n).fill(v);
  return {
    tic, W, H, N: W * H, proprio: new Uint8Array(W * H), delieN: 0, delieX: 0,
    objectif: Float32Array.from([1, 0, 1, -1, -1, -1]),
    gisements: plein(F.GI_LIGNES * F.GI_LARGEUR, F.VIDE), taches: plein(F.TA_LIGNES * F.TA_LARGEUR, F.VIDE),
    epingles: plein(F.EP_LIGNES * F.EP_LARGEUR, F.VIDE), coeurs: plein(F.CO_LIGNES * F.CO_LARGEUR, F.VIDE),
    structures: plein(F.ST_LIGNES * F.ST_LARGEUR, F.VIDE), souches: plein(F.SO_LIGNES * F.SO_LARGEUR, F.VIDE),
    observateur: new Float32Array(F.OBS_LARGEUR), annonces: new Float32Array(F.AN_LIGNES * F.AN_LARGEUR),
    // (décision 157 j) un Appel libre, aucune Poussée en route : ce que lit offre.js
    jetons: Float32Array.from({ length: F.JE_PREMIER + F.JE_LIGNES * F.JE_LARGEUR }, (_, k) => (k === F.JE_LIBRES ? 1 : 0)), poussees: plein(F.PO_LIGNES * F.PO_LARGEUR, F.VIDE),
  };
}
const epingle = (v, x, y, numero = 1) => { const b = 0; v.epingles[b + F.EP_NUMERO] = numero; v.epingles[b + F.EP_X] = x; v.epingles[b + F.EP_Y] = y; return v; };
const delie = (v, n, x) => { v.delieN = n; v.delieX = x; return v; };
const coeur = (v, x, y, repu) => { v.coeurs[F.CO_X] = x; v.coeurs[F.CO_Y] = y; v.coeurs[F.CO_REPU] = repu ? 1 : 0; v.coeurs[F.CO_TRESOR] = 40; return v; };
const scalpel = (v, cellule, tEffet) => { const A = v.annonces; A[F.AN_GENRE] = F.GENRES_ANNONCE.prelevement; A[F.AN_T_EFFET] = tEffet; A[F.AN_C0] = cellule; A[F.AN_C1] = -1; A[F.AN_C2] = -1; A[F.AN_ETAT] = 0; return v; };
const pont = (v, x, y, numero = 7) => { const S = v.structures; S[F.ST_NUMERO] = numero; S[F.ST_TYPE] = F.coderStructure(F.TYPES_STRUCTURE.pont, 0); S[F.ST_X] = x; S[F.ST_Y] = y; return v; };
const azur = (v, x, y) => { v.souches[F.SO_LARGEUR + F.SO_NUMERO] = 2; v.souches[F.SO_LARGEUR + F.SO_SOUCHE] = F.SOUCHE_AZUR; v.proprio[y * v.W + x] = 2; return v; };
const flocon = (v, numero, x, y) => { v.objectif[F.OB_GISEMENT] = numero; v.gisements[F.GI_NUMERO] = numero; v.gisements[F.GI_X] = x; v.gisements[F.GI_Y] = y; return v; };

test('U1-9 : les textes des bulles (audit § 3.5, décision 125 c) passent le relevé du lexique', () => {
  // (refondu au lot I5-carmin : les bulles de l'acte II s'ajoutent à la suite, les bits d'avant ne bougent pas ; forme
  // d'avant : assert.deepEqual([...BULLES], ['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur']);)
  assert.deepEqual([...BULLES], ['objectif', 'epingle', 'menace', 'repu', 'delie', 'pont', 'azur', 'colonie', 'citerne', 'carmin', 'raid', 'morsure', 'tenir', 'relier']);   // (S1-2c3, 173 a, 4) forme d'avant : la liste finissait à 'raid'
  assert.equal(DUREE_BULLE, 10);
  const R = creerRencontres({ lieu: 'detour', notions: ['poussee'] });
  const v = coeur(pont(azur(scalpel(delie(epingle(flocon(vueVide(3), 4, 6, 6), 3, 3), 1, 9.2), 5, 1793), 8, 8), 4, 4), 2, 2, true);
  const vus = [];
  R.trame(v, 0, {});
  for (let k = 0; k < 7 && R.bulle(); k++) { const b = R.bulle(); vus.push([b.id, b.titre, b.texte]); R.fermer(); }
  assert.deepEqual(vus, [
    ['objectif', 'Le détour', 'Le flocon riche est derrière la pierre. Relie-le par un côté, puis par l\'autre.'],
    ['epingle', 'Première fois', 'Ton Appel : ton corps pousse vers cette épingle.'],
    ['menace', 'Première fois', `Le scalpel coupera ici dans ${duree(1790)}. Un second chemin autour de la pierre te garde relié.`],
    // lot U1e (relecture finale, décision 138 c) : repu nomme l'épingle (la marque de l'Appel) et [Poussée] sur sa feuille,
    // le Délié dit comment recoudre. Anciennes formes :
    //   'Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche une épingle pour une Poussée.'
    //   'Délié : une part de ton corps n\'est plus reliée au cœur. Elle coûte 9 S par pouls.'
    // L'épingle (3, 3) est dans cette vue : la bulle repu s'y ancre (« cette épingle ») ; vueVide n'a pas de veines,
    // la part déliée n'est pas trouvée et la bulle Délié reste sous l'Économie (« une part »).
    // (refondu, décision 249 c, 5, T2b-19) forme d'avant : « Cœur repu : ton Trésor est plein, ton cœur ne tire plus. »
    ['repu', 'Première fois', 'Ton Trésor est plein, ton cœur n\'en prend plus. Touche cette épingle, la marque de ton Appel : sa feuille offre [Poussée].'],
    // (T2b-16, décision 244) Formes d'avant : « Délié : une part de ton corps… », « Coupé, ce qui est derrière se délie. », « 1 corps délié »
    ['delie', 'Première fois', 'Bras coupé : une part de ton corps n\'est plus reliée au cœur. Elle coûte 9 S par pouls. Pour la recoudre, pose un Appel sur elle.'],
    ['pont', 'Première fois', 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.'],
    ['azur', 'Première rencontre', 'Azur, la rivale. Ses fils ne se rejoignent jamais.'],
  ]);
  assert.equal(vus[2][2].includes('2:59'), true, 'le temps du scalpel, lu dans la trame (tEffet − tic)');
  for (const [, titre, texte] of vus) for (const t of [titre, texte]) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
  for (const t of Object.values(TEXTES_BULLES)) assert.equal(typeof t.titre, 'string');
});

test('U1-9 : rejouer la trame d\'un déclencheur ne remontre pas sa bulle ; deux déclencheurs au même tic sortent l\'un après l\'autre', () => {
  const R = creerRencontres({ lieu: 'detour', notions: [] });
  R.trame(vueVide(0), 0, {});
  assert.equal(R.bulle(), null, 'rien à montrer sans déclencheur (l\'objectif d\'un lieu sans texte, ni flocon visé)');
  // l'épingle et le Délié au même tic : l'épingle d'abord (ordre de BULLES), le Délié ensuite, jamais deux à la fois
  const v = delie(epingle(vueVide(5), 3, 4), 1, 9.2);
  R.trame(v, 1, {});
  assert.equal(R.bulle().id, 'epingle');
  assert.deepEqual({ genre: R.bulle().ancre.genre, x: R.bulle().ancre.x, y: R.bulle().ancre.y }, { genre: 'monde', x: 3, y: 4 });
  R.trame(v, 2, {});
  assert.equal(R.bulle().id, 'epingle', 'la même trame relue : la même bulle, pas la suivante');
  const v0 = R.version();
  R.fermer();
  assert.ok(R.version() > v0, 'la croix change la version (l\'image se refait)');
  assert.equal(R.bulle().id, 'delie', 'le second déclencheur du même tic suit');
  assert.deepEqual({ genre: R.bulle().ancre.genre, place: R.bulle().ancre.place }, { genre: 'place', place: 'economie' });
  // 10 s : elle s'en va d'elle-même (avancer, sans trame) ; (décision 157 j) elle s'efface d'abord à sa place
  R.avancer(2 + DUREE_BULLE - 0.1);
  assert.equal(R.bulle().id, 'delie');
  R.avancer(2 + DUREE_BULLE + 0.1);
  assert.deepEqual([R.bulle().id, R.bulle().partante], ['delie', true]);
  R.avancer(2 + DUREE_BULLE + 0.2 + DUREE_EFFACEMENT);
  assert.equal(R.bulle(), null);
  // la même trame rejouée deux fois : plus rien
  R.trame(v, 20, {}); R.trame(v, 21, {});
  assert.equal(R.bulle(), null, 'une bulle vue ne revient pas');
  // une séance neuve de la même campagne (la liste des vues relue) : rien non plus
  const R2 = creerRencontres({ vues: R.vues(), lieu: 'detour', notions: [] });
  R2.trame(v, 0, {});
  assert.equal(R2.bulle(), null, 'la liste des vues passe d\'une séance à l\'autre');
  const R3 = creerRencontres({ lieu: 'detour', notions: [] });
  R3.trame(v, 0, {});
  assert.equal(R3.bulle().id, 'epingle', 'une campagne neuve les remontre');
});

test('U1-9 : la bulle se ferme au premier geste sur ce qu\'elle désigne ; l\'objectif au premier Appel ; Cœur repu seulement quand la Poussée est ouverte', () => {
  const R = creerRencontres({ lieu: 'detour', notions: [] });
  R.trame(epingle(vueVide(4), 3, 4), 0, {});
  assert.equal(R.bulle().id, 'epingle');
  R.trame(epingle(vueVide(5), 3, 4), 0.1, { feuille: { genre: 'epingle', numero: 1 } });
  assert.equal(R.bulle(), null, 'la feuille de l\'épingle ouverte ferme sa bulle');
  // l'objectif du Détour : au tic 0, jusqu'au premier Appel ; puis l'épingle suit
  const O = creerRencontres({ lieu: 'detour', notions: [] });
  O.trame(flocon(vueVide(0), 4, 10, 12), 0, {});
  assert.equal(O.bulle().id, 'objectif');
  assert.deepEqual([O.bulle().ancre.x, O.bulle().ancre.y], [10, 12]);
  O.trame(epingle(flocon(vueVide(8), 4, 10, 12), 3, 4), 0.8, {});
  assert.equal(O.bulle().id, 'epingle', 'le premier Appel ferme l\'objectif ; la bulle de l\'épingle suit');
  // un autre lieu : pas de bulle d'objectif (le texte est celui du Détour, audit § 3.5)
  const A = creerRencontres({ lieu: 'contact', notions: [] });
  A.trame(flocon(vueVide(0), 4, 10, 12), 0, {});
  assert.equal(A.bulle(), null);
  // Cœur repu : tant que la Poussée n'est pas ouverte, la bulle (qui dit de la faire) attend
  const P = creerRencontres({ lieu: 'detour', notions: ['appel'] });
  P.trame(coeur(vueVide(9), 6, 6, true), 0, {});
  assert.equal(P.bulle(), null);
  const Q = creerRencontres({ lieu: 'contact', notions: ['appel', 'poussee'] });
  // (refondu, décision 157 j ; forme d'avant : la bulle venait sans épingle, sur le cœur (6, 6), et envoyait le joueur vers un refus)
  Q.trame(coeur(vueVide(9), 6, 6, true), 0, {});
  assert.equal(Q.bulle(), null, 'aucune épingle : rien à toucher');
  Q.trame(epingle(coeur(vueVide(10), 6, 6, true), 3, 4), 0.1, {}); Q.fermer();
  assert.equal(Q.bulle().id, 'repu');
  assert.deepEqual([Q.bulle().ancre.x, Q.bulle().ancre.y], [3, 4]);
});

test('157 (j), N5 : la bulle « Cœur repu » ne vient que sur une épingle dont la feuille offre [Poussée], et s\'en va si elle ne l\'offre plus', () => {
  // (S1-2c3, 173 a, 4) la bulle de la Morsure, vue elle aussi ; forme d'avant : `const vues = 1 << BULLES.indexOf('epingle')`
  const vues = (1 << BULLES.indexOf('epingle')) | (1 << BULLES.indexOf('morsure')), v = tic => epingle(coeur(vueVide(tic), 6, 6, true), 3, 4);
  const neuve = (o = {}) => creerRencontres({ lieu: 'contact', notions: ['appel', 'poussee'], vues, ...o });
  const refus = {
    'aucun Appel libre': w => { w.jetons[F.JE_LIBRES] = 0; }, 'une Morsure': w => { w.epingles[F.EP_TYPE] = 5; },
    'une Poussée en route': w => { w.poussees.set([1, 0, 3, 20, 340]); }, 'trésor sous le seuil': w => { w.coeurs[F.CO_TRESOR] = 4; },
  };
  for (const [nom, casse] of Object.entries(refus)) {
    const R = neuve(), w = v(9); casse(w);
    R.trame(w, 0, {}); assert.equal(R.bulle(), null, nom);
    R.trame(v(10), 0.1, {}); assert.equal(R.bulle()?.id, 'repu', `${nom}, levé : elle vient`);
    const x = v(11); casse(x); R.trame(x, 0.2, {}); assert.equal(R.bulle(), null, `${nom}, revenu : elle s'en va`);
  }
  // le seuil est celui du lieu
  const bas = v(9); bas.coeurs[F.CO_TRESOR] = 4; const C = neuve({ seuilPoussee: 1 }); C.trame(bas, 0, {}); assert.equal(C.bulle()?.id, 'repu');
  // deux épingles, la première est une Morsure : la bulle va sur l'autre
  const deux = v(9); deux.epingles[F.EP_TYPE] = 5; deux.epingles.set([2, 11, 12], F.EP_LARGEUR); deux.epingles[F.EP_LARGEUR + F.EP_TYPE] = 1;
  const D = neuve(); D.trame(deux, 0, {}); assert.deepEqual([D.bulle().ancre.x, D.bulle().ancre.y], [11, 12]);
});

test('S1-2c1, décisions 158 (c) et 161 (c) : la bulle « Cœur repu » suit son épingle ; sur une Route, elle passe avec elle au jalon suivant, montrée ou en attente', () => {
  // vu sur la vraie page au Détour (capture 009) : la bulle dit « Touche cette épingle » et restait sur le jalon 2, déjà passé ;
  // le toucher y posait un Appel. Forme d'avant : l'ancre se fixait à la naissance de la bulle.
  const epinglee = 1 << BULLES.indexOf('epingle');
  const v = (tic, x, y) => epingle(coeur(vueVide(tic), 6, 6, true), x, y);
  const R = creerRencontres({ lieu: 'contact', notions: ['appel', 'poussee'], vues: epinglee });
  R.trame(v(9, 3, 4), 0, {}); assert.deepEqual([R.bulle().id, R.bulle().ancre.x, R.bulle().ancre.y], ['repu', 3, 4]);
  R.trame(v(10, 11, 12), 0.1, {}); assert.deepEqual([R.bulle().ancre.x, R.bulle().ancre.y], [11, 12], 'montrée : au jalon courant');
  // en attente derrière la bulle de l'épingle, elle vient là où l'épingle est
  const A = creerRencontres({ lieu: 'contact', notions: ['appel', 'poussee'] });
  A.trame(v(9, 3, 4), 0, {}); assert.equal(A.bulle().id, 'epingle');
  A.trame(v(10, 11, 12), 0.1, {}); A.fermer();
  assert.deepEqual([A.bulle().id, A.bulle().ancre.x, A.bulle().ancre.y], ['repu', 11, 12], 'en attente : au jalon courant');
  // deux épingles : elle garde la sienne tant que celle-ci l'offre, puis va sur l'autre
  const deux = (tic, un) => { const w = v(tic, 3, 4); w.epingles[F.EP_TYPE] = un; w.epingles.set([2, 11, 12], F.EP_LARGEUR); w.epingles[F.EP_LARGEUR + F.EP_TYPE] = 1; return w; };
  const D = creerRencontres({ lieu: 'contact', notions: ['appel', 'poussee'], vues: epinglee });
  D.trame(deux(9, 5), 0, {}); assert.deepEqual([D.bulle().ancre.x, D.bulle().ancre.y], [11, 12], 'la première est une Morsure');
  D.trame(deux(10, 1), 0.1, {}); assert.deepEqual([D.bulle().ancre.x, D.bulle().ancre.y], [11, 12], 'elle ne saute pas d\'une épingle à l\'autre');
  D.trame(v(11, 3, 4), 0.2, {}); assert.deepEqual([D.bulle().ancre.x, D.bulle().ancre.y], [3, 4], 'la sienne levée : elle va sur celle qui l\'offre');
});

test('157 (j), N12 : en pause, une bulle reste ; échue, elle s\'efface à sa place avant de s\'en aller ; la croix la ferme aussitôt', () => {
  const R = creerRencontres({ lieu: 'detour', notions: [] }), v = delie(epingle(vueVide(4), 3, 4), 1, 9.2);
  R.trame(v, 0, {}); assert.equal(R.bulle().id, 'epingle');
  for (let t = 0; t <= 60; t += 0.5) R.avancer(t, true);
  assert.deepEqual([R.bulle().id, R.bulle().partante], ['epingle', false], 'une minute de pause : elle est là');
  R.avancer(60 + DUREE_BULLE - 0.1); assert.equal(R.bulle().partante, false);
  const avant = R.version(); R.avancer(60 + DUREE_BULLE + 0.1);
  assert.deepEqual([R.bulle().id, R.bulle().partante], ['epingle', true], 'elle s\'efface, encore là pour le doigt qui la visait'); assert.ok(R.version() > avant);
  R.avancer(60 + DUREE_BULLE + 0.1 + DUREE_EFFACEMENT / 2, true); assert.equal(R.bulle().id, 'epingle');
  R.avancer(60 + DUREE_BULLE + 0.2 + DUREE_EFFACEMENT, true);
  assert.deepEqual([R.bulle().id, R.bulle().partante], ['delie', false], 'la suivante vient, entière');
  R.fermer(); assert.equal(R.bulle(), null, 'la croix : aussitôt');
});

// la vraie trame du Détour, tic 1 : la bulle de l'objectif sur le flocon riche (OB_GISEMENT)
function vueDuLieu(nom, tic) {
  const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  const P = creerPartie(lire(`../src/logique/lieux/${nom}.json`), { graine: 1 });
  avancerPartie(P, tic);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}
const recouvre = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

// (refondu, décisions 206 d et 208 b 4 : elle se lit à la ligne du bas, à sa largeur, et le flocon est entouré ; formes d'avant : près du flocon, 270 px de large, « un trait vers la chose »)
test('U1-9 : au Détour, la bulle de l\'objectif (tic 1) se pose à la ligne du bas, sans couvrir un panneau ni le flocon riche, qu\'elle désigne ; en 823 × 707 et 1400 × 966', () => {
  const v = vueDuLieu('detour', 1), g = v.objectif[F.OB_GISEMENT];
  assert.ok(g >= 0, 'le Détour vise un flocon (OB_GISEMENT)');
  const R = creerRencontres({ lieu: 'detour', notions: [] });
  R.trame(v, 0, {});
  assert.equal(R.bulle().id, 'objectif');
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle() });
    const b = m.bulle;
    assert.ok(b, `${L} × ${H} : la bulle est au modèle`);
    assert.equal(b.texte, R.bulle().texte);
    assert.equal(b.l, d.places.carnet.l, 'la largeur de la ligne du bas');
    assert.ok(b.x >= 8 && b.y >= 8 && b.x + b.l <= L - 8 && b.y + b.h <= H - 8, `${L} × ${H} : dans l'écran (${JSON.stringify(b)})`);
    for (const k of ['objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame']) {
      const q = d.places[k];
      if (q) assert.ok(!recouvre(b, q), `${L} × ${H} : la bulle couvre ${k} (${JSON.stringify(b)} contre ${JSON.stringify(q)})`);
    }
    const p = versEcranDans(c, 2 * R.bulle().ancre.x + 1, 2 * R.bulle().ancre.y + 1, {}, 0.5);
    assert.ok(Math.hypot(b.vise.x - p.x, b.vise.y - p.y) < 1, 'elle désigne le flocon');
    assert.ok(!(p.x >= b.x && p.x <= b.x + b.l && p.y >= b.y && p.y <= b.y + b.h), 'la bulle ne couvre pas ce qu\'elle désigne');
  }
  // l'acte II (disposition sans u1) : pas de bulle
  const d2 = disposition(823, 707, { j2: true }), c2 = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c2, 823, 707);
  assert.equal(modeleHud({ vue: v, etat: {}, camera: c2, disposition: d2, bulle: R.bulle() }).bulle, null);
});

// (refondu, décisions 206 d et 208 b 4 ; formes d'avant : « son trait », et « le Délié sous l'Économie, sans trait »)
test('U1-9 : le DOM — la bulle crème (#f1ead6, texte #17130c, 14 px, coins 10 px), son titre, sa croix qui la ferme', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  let fermee = 0;
  const hud = creerHud({ document, racine: document.body, controle, fermerBulle: () => { fermee++; } });
  // (le bandeau lit une vraie trame : celle du Détour ; les déclencheurs viennent d'une vue factice de même taille)
  const d = hud.disposer(823, 707, { u1: true }), v = vueDuLieu('detour', 1);
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, 823, 707); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  const R = creerRencontres({ lieu: 'detour', notions: [] });
  R.trame(delie(epingle(vueVide(5, v.W, v.H), Math.round(v.W / 2), Math.round(v.H / 2)), 1, 9.2), 0, {});
  hud.image(modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle() }));
  const b = role(document.body, 'bulle');
  assert.ok(b && visible(b), 'la bulle est montrée');
  assert.equal(role(b, 'bulle-titre').textContent, 'Première fois');
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : une espace ordinaire)
  assert.equal(role(b, 'bulle-texte').textContent, 'Ton Appel\u00a0: ton corps pousse vers cette épingle.');
  assert.equal(role(document.body, 'bulle-trait'), null, 'sans trait (208 b 4)');
  for (const s of ['.hud .bulle', '#f1ead6', '#17130c', 'border-radius: 10px']) assert.ok(STYLE.includes(s), s);
  assert.match(STYLE, /\.hud \.bulle \{[^}]*font-size: var\(--t, 14px\)/, 'le texte à la taille de base (14 px × e)');
  const croix = chercher(b, e => e.tagName === 'BUTTON' && e.getAttribute('data-nom') === 'fermer')[0];
  assert.ok(croix, 'la croix');
  croix.ecouteurs.get('click')[0]({});
  assert.equal(fermee, 1, 'la croix appelle fermerBulle');
  // (refondu à S1-2c2, décision 164 h : la bulle ne prend le doigt que sur sa croix ; un toucher sur son titre ou son texte va à la carte,
  // il garde donc un effet. Forme d'avant, S1-1d, § 3.2, S1-04 : « un clic sur le titre ou le texte la ferme aussi », lu par
  // « b.ecouteurs.get('click')[0]({ target: role(b, 'bulle-texte') }); assert.equal(fermee, 2, 'le texte aussi') »)
  for (const target of [role(b, 'bulle-texte'), croix]) for (const f of b.ecouteurs.get('click') ?? []) f({ target });
  assert.equal(fermee, 1, 'ni le texte, ni le clic de la croix qui remonte ne la ferment une seconde fois');
  assert.match(STYLE, /\.hud \.bulle \{[^}]*pointer-events: none/, 'le toucher passe au travers');
  R.fermer();
  hud.image(modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle() }));
  assert.equal(R.bulle().id, 'delie');
  const C = d.places.carnet;
  assert.ok(Number.parseFloat(b.style.top) >= C.y && Number.parseFloat(b.style.top) < C.y + C.h, 'le Délié aussi à la ligne du bas');
  R.fermer();
  hud.image(modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle() }));
  assert.ok(!visible(b), 'plus de bulle');
});

test('U1-9 : la liste des bulles vues est gardée avec la sauvegarde de la campagne (sans changer le conteneur PLSM) ; une ancienne sauvegarde n\'en a pas : 0', () => {
  const table = new Map(), memoire = { getItem: k => (table.has(k) ? table.get(k) : null), setItem: (k, v) => { table.set(k, String(v)); }, removeItem: k => { table.delete(k); } };
  const E = creerEnregistrement({ memoire, nom: 'acte1' });
  assert.equal(E.rencontres(), 0, 'une sauvegarde d\'avant le lot (sans la clé) : aucune bulle vue');
  E.noterRencontres(0b1010011);
  assert.equal(creerEnregistrement({ memoire, nom: 'acte1' }).rencontres(), 0b1010011, 'relue par la séance suivante (après rechargement)');
  assert.equal(creerEnregistrement({ memoire, nom: 'eveil' }).rencontres(), 0, 'propre à la campagne (au nom)');
  table.set('plasmode.v2.rencontres.acte1', 'n\'importe quoi');
  assert.equal(creerEnregistrement({ memoire, nom: 'acte1' }).rencontres(), 0, 'une valeur illisible : 0');
  E.noterRencontres(5);
  E.effacer();
  assert.equal(creerEnregistrement({ memoire, nom: 'acte1' }).rencontres(), 0, '[Rejouer l\'acte] (effacer) : une campagne neuve les remontre');
  const S = creerEnregistrement({ memoire: null, nom: 'acte1' });
  assert.equal(S.rencontres(), 0); assert.doesNotThrow(() => S.noterRencontres(3), 'sans mémoire locale : rien, sans erreur');
});

// (Lot U1c, U1-9, banc) Sur la capture du banc u1-9/detour-04-bulle-objectif (tic 0, 823 × 707), la bulle « Le détour »
// couvre le coin droit de la pierre, la chose même dont elle parle ; sur detour-06 et detour-18, elle couvre le corps du
// joueur (son cœur, le chemin que le scalpel vise). La bulle évite donc aussi, sur la toile, les murs (PROPRIO_MUR), le
// corps (proprio du joueur) et les étiquettes de la toile (etiquettes de modeleHud) quand l'une des six places est libre.
// Les murs comptés sont ceux du dedans de la boîte ronde (camera.boite) : le dehors du disque est fait de murs aussi.
// (refondu, décisions 206 d et 208 b 4 : à la ligne du bas, la bulle n'a plus à choisir sa place parmi les murs et le corps ; ce sont les étiquettes de la toile qui la lui cèdent, comme à la
// ligne du carnet. Forme d'avant : elle allait ailleurs quand une étiquette, un mur ou le corps était dessous.)
import { cellule } from '../src/interface/camera.js';
test('U1-9 : la bulle ne couvre ni un mur, ni le corps (Le détour, tic 1, 823 × 707 et 1400 × 966) ; une étiquette de la toile ne la déplace pas, la page la lui fait céder', () => {
  const v = vueDuLieu('detour', 1);
  const R = creerRencontres({ lieu: 'detour', notions: [] });
  R.trame(v, 0, {});
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    const compter = b => {
      let murs = 0, corps = 0;
      for (let y = b.y; y <= b.y + b.h; y += 4) for (let x = b.x; x <= b.x + b.l; x += 4) {
        const i = cellule(c, x, y);
        if (i < 0) continue;
        // (un mur du dedans de la boîte : la pierre ; le dehors de la boîte ronde est fait de murs aussi, la vignette sombre
        // où une bulle ne cache rien)
        const cx = (i % v.W) + 0.5 - c.boite.cx, cy = Math.floor(i / v.W) + 0.5 - c.boite.cy;
        if (v.proprio[i] === F.PROPRIO_MUR && cx * cx + cy * cy < (c.boite.rayon - 1) ** 2) murs++;
        else if (v.proprio[i] === F.JOUEUR) corps++;
      }
      return { murs, corps };
    };
    const b = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle() }).bulle;
    assert.deepEqual(compter(b), { murs: 0, corps: 0 }, `${L} × ${H} : la bulle (${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.l)} × ${Math.round(b.h)}) sur la pierre ou le corps`);
    const etiquette = { texte: 'x', x: b.x + b.l / 2, y: b.y + b.h / 2, l: 40, h: 18 };
    const b2 = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle: R.bulle(), etiquettes: [etiquette] }).bulle; assert.deepEqual([b2.x, b2.y], [b.x, b.y]);
  }
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /if \(bulleVue !== null\) entreeLentilles\.carnet = \(mImage !== null \? mImage\.bulle : null\) \?\? d\.places\.carnet/);
});

// (banc d'u1c, Premier contact, captures u1-10/contact-10 à contact-14 : la bulle du Pont, posée à gauche du panneau
// Économie, le couvrait de 20 × 38 px : le panneau s'élargit vers la gauche pour la puce Délié, au-delà de sa place)
// Mutation qui fait échouer cet essai : placeBulle ne compte que la place nominale de l'Économie.
test('U1-9 : la bulle évite le panneau Économie élargi par sa puce Délié (au-delà de sa place nominale)', () => {
  const v = vueDuLieu('contact', 1);
  v.delieN = 1; v.delieX = 0;
  // (T2b-4, décisions 193 c et 204 e : la puce compte les parts de cinq cellules au moins ; forme d'avant : `delieN` seul, sans une cellule)
  for (let k = 0; k < 5; k++) { assert.equal(v.proprio[20 * v.W + 50 + k], 0); v.proprio[20 * v.W + 50 + k] = 1; }
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const d = disposition(L, H, { j2: true, u1: true }), e = d.e, E = d.places.economie, c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
    redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
    // l'ancre : la cellule dont le centre tombe le plus près d'un point juste sous le coin bas gauche de l'Économie
    const cible = { x: E.x - 10 * e, y: E.y + E.h + 30 * e }, q = { x: 0, y: 0 };
    let ax = 0, ay = 0, mieux = Infinity;
    for (let y = 0; y < v.H; y++) for (let x = 0; x < v.W; x++) {
      versEcranDans(c, 2 * x + 1, 2 * y + 1, q, 0.5);
      const dd = (q.x - cible.x) ** 2 + (q.y - cible.y) ** 2;
      if (dd < mieux) { mieux = dd; ax = x; ay = y; }
    }
    const bulle = { id: 'pont', titre: 'Première fois', texte: TEXTES_BULLES.pont.texte(), ancre: { genre: 'cellule', x: ax, y: ay } };
    // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas ; ici tout ce qui est sous l'Économie est pris, elle monte à côté d'elle. Forme d'avant : la bulle près de cette ancre)
    const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, bulle, datees: [{ x: 0, y: E.y + E.h + 150 * e, l: L, h: H }] });
    const puce = m.bandeau.economie.puces.delie;
    assert.equal(puce, '1 bras coupé · ± 0 S par pouls');
    // la largeur que la puce demande (7,4 px par signe à 14 px, « ◌ » compris ; padding 10 + 10, bord 1 + 1), plus le
    // padding du panneau (12 + 12 px × e) et son bord : le panneau, ancré à droite, s'étend jusque-là vers la gauche
    const w = Math.max(E.l, 7.4 * e * [...`◌ ${puce}`].length + 22 + 24 * e + 2);
    const large = { x: E.x + E.l - w, y: E.y, l: w, h: E.h }, b = m.bulle;
    assert.ok(!recouvre(b, large), `${L} × ${H} : la bulle (${Math.round(b.x)}, ${Math.round(b.y)}, ${Math.round(b.l)} × ${Math.round(b.h)}) sur l'Économie élargie (${Math.round(large.x)}, ${large.y}, ${Math.round(large.l)} × ${large.h})`);
  }
});
