// J3-83 (cahier du jalon 3, partie 4 § 5 ; § 12 et § 18 du modèle ; lot L1) : la commande `deplacerCoeur { org, coeur,
// x, y }` (code 6), sur des états fabriqués :
//   (1) refusée « notion fermée » si la notion l'est (acte I, ou lieu qui ne la nomme pas), acceptée sinon ;
//   (2) une cible hors du corps est refusée ;
//   (3) un pas par seconde, au tic ≡ 9 (mod 10), le long d'un plus court chemin dans le corps ;
//   (4) 2 S par pas sont pris au trésor et brûlés (Pertes), exactement ;
//   (5) sous 2 S au trésor, le pas attend, et le déplacement reste actif jusqu'à la cible ;
//   (6) l'événement coeurDeplace { cause: 'commande' } est publié ;
//   (7) la migration de faim attend la fin du déplacement ; un cœur ne change jamais de corps ;
//   (164 g, décision 164 ; 191 a : dans tous les lieux, coeurFixe compris) tant que le cœur du joueur a faim (3 pouls : la condition de cette
//       marche), les pas ordonnés sont gratuits, au rythme de cette marche (un pas par pasFaim) ; dès qu'il n'a plus faim, (3) et (4) reviennent ;
//   (197 a, décision 197) l'ordre donné à un cœur affamé est gratuit jusqu'au bout : rassasié en route, il va d'un pas par seconde sans payer ;
//   (165 e, décision 165) affamé et pressé par une rivale (sa ligne de merci, dès le premier pas de contact sous sa pression, ou le sort qu'elle
//       annonce), le même pas reste gratuit et va d'un par seconde ; pressé sans faim, il paie ; la pression finie, le rythme de la marche revient ;
//   (8) sur une scène en dédale fabriquée, sans deplacerCoeur, le cœur de départ reste dedans, même après l'auto-coupe
//       (commande couper) d'une branche de 40 cellules sur un gisement dehors, graines 1 à 20 ;
//   (9) le cœur de départ (org.etatJ2.coeurDepart, écart au rapport) et le déplacement entrent dans l'instantané.
// Mutations qui doivent faire échouer l'essai : (a) prix rendu au stock (point 4) ; (b) pas fait sous 2 S (point 5) ;
// (c) cible hors du corps acceptée (point 2) ; (d) deux pas par seconde (point 3) ; (164 g) l'affamé paie encore, ou marche à un pas par
// seconde ; la faim lue avant son compte du tic ; la règle étendue aux rivales, ou refusée aux lieux coeurFixe ; un pas ordonné et un pas de faim au même tic ;
// la faim lue à l'arrivée du pas, ou au rythme de pasFaim ; (165 e) les mutations P de tools/sondes/mutations-s2a3.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, instantane, restaurer, empreinteMonde, matiere, retirer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import * as COEUR from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import * as SCENES from '../src/logique/scenes.js';
import { GENRES_INTENTION } from '../src/logique/trame-format.js';

const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

// la scène de la colonie (acte II, notions toutes ouvertes) : un disque autour de (8, 8), un pont de (12, 8) à (19, 8)
function scene() {
  const r = SCENES.sceneColonie({ graine: 1 });
  r.H = r.org.etat.coeurs[0];
  return r;
}
const jouer = (monde, c) => { const e0 = monde.evenements.length; soumettre(monde, c); avancer(monde); return monde.evenements.slice(e0); };
const refus = ev => ev.filter(e => e.type === 'refus');
// (décision 164 g) les seuils de faim (P.faimCoeur, comparé au surplus de sucre de la cellule du cœur) d'un cœur qui n'a jamais faim, et d'un cœur qui l'a toujours
const JAMAIS = -1e9, TOUJOURS = 1e9;

// la distance (pas, 8 voisines) dans le corps de org, de la cellule a à la cellule b
function distanceCorps(monde, org, a, b) {
  const d = new Int32Array(monde.N).fill(-1), f = [a]; d[a] = 0;
  for (let q = 0; q < f.length; q++) for (let k = 0; k < 8; k++) { const j = f[q] + monde.voisin[k]; if (d[j] < 0 && monde.proprio[j] === org.id) { d[j] = d[f[q]] + 1; f.push(j); } }
  return d[b];
}

test('J3-83 (1, 2) : notion fermée à l\'acte I ; acceptée à l\'acte II ; une cible hors du corps est refusée', () => {
  {
    const { monde } = scene();
    monde.etat.acte = 1;
    assert.deepEqual(refus(jouer(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 })).map(e => e.raison), ['notion fermée']);
  }
  {
    const monde = creerMonde({ largeur: 20, hauteur: 12, graine: 1, nutriments: 2, notions: ['appel'] });
    installerRegles(monde, { structures: false }); monde.etat.acte = 2;
    const org = creerCorps(monde, { nom: 'joueur', joueur: true });
    for (let x = 3; x < 8; x++) naitre(monde, org, 5 * 20 + x, 1);
    COEUR.placerCoeur(monde, org, 5 * 20 + 3);
    assert.deepEqual(refus(jouer(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 7, y: 5 })).map(e => e.raison), ['notion fermée'], 'un lieu qui ne la nomme pas');
  }
  const { monde, H } = scene();
  assert.deepEqual(refus(jouer(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 })), [], 'acceptée');
  assert.equal(H.deplacement.actif, 1);
  for (const [x, y] of [[26, 8], [2, 2], [8, 14]]) {
    const b = scene();
    assert.equal(refus(jouer(b.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x, y })).length, 1, `(${x}, ${y}) hors du corps : refusée`);
    assert.equal(b.H.deplacement.actif, 0);
  }
  const c = scene();
  assert.equal(refus(jouer(c.monde, { type: 'deplacerCoeur', org: 1, coeur: 3, x: 19, y: 8 })).length, 1, 'un cœur qui n\'existe pas');
});

// (décision 164 g) refondu une fois ; forme d'avant : « H.tresor[0] = 100; H.faim = 5;   // (un cœur affamé : sa migration attend la fin du
// déplacement) ». Un cœur affamé marche désormais gratuitement, au rythme de sa faim (essais « 164 g » plus bas) : ici, il n'a jamais faim.
test('J3-83 (3, 6, 7) : un pas par seconde au tic ≡ 9, le long d\'un plus court chemin, coeurDeplace { cause: commande } ; la migration attend', () => {
  const { monde, org, H } = scene();
  const L = monde.L, cible = 8 * L + 19, d0 = distanceCorps(monde, org, H.cellule, cible);
  assert.equal(d0, 11);
  H.tresor[0] = 100; org.P.faimCoeur = JAMAIS;
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 });
  let pas = 0, e0 = monde.evenements.length;
  // (forme première : « t < 200 && H.deplacement.actif === 1 » ; la commande ne s'applique qu'au premier avancer,
  //  la boucle ne tournait donc jamais : le premier tour est toujours joué)
  for (let t = 0; t < 200 && (t === 0 || H.deplacement.actif === 1); t++) {
    const avant = H.cellule, tic = monde.tic;
    avancer(monde);
    if (H.cellule !== avant) {
      assert.equal(tic % 10, 9, `tic ${tic} : un pas au tic ≡ 9 seulement`);
      assert.equal(distanceCorps(monde, org, H.cellule, cible), distanceCorps(monde, org, avant, cible) - 1, 'chaque pas rapproche d\'un pas');
      pas++;
    }
  }
  assert.equal(H.cellule, cible, 'le cœur est à la cible');
  assert.equal(pas, d0, 'un plus court chemin : 11 pas');
  assert.equal(H.deplacement.actif, 0, 'le déplacement finit à la cible');
  const ev = monde.evenements.slice(e0).filter(e => e.type === 'coeurDeplace');
  assert.equal(ev.length, d0);
  assert.ok(ev.every(e => e.cause === 'commande' && e.org === 1 && e.coeur === 0), 'cause commande, jamais faim pendant le déplacement');
  const ticsPas = ev.map(e => e.tic);
  for (let a = 1; a < ticsPas.length; a++) assert.equal(ticsPas[a] - ticsPas[a - 1], 10, 'un pas par seconde, jamais deux');
});

test('J3-83 (4, 5) : 2 S par pas, pris au trésor et brûlés exactement ; sous 2 S, le pas attend et le déplacement reste actif', () => {
  assert.equal(typeof COEUR.avancerDeplacements, 'function', 'coeur.js exporte avancerDeplacements');
  const { monde, org, H } = scene();
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 });
  avancer(monde);
  monde.tic = 9;
  H.tresor[0] = 5;
  const prov = Float64Array.from(monde.provision[0]), M0 = matiere(monde, 0);
  for (const [t0, t1, bouge] of [[5, 3, true], [3, 1, true], [1, 1, false]]) {
    const b0 = monde.brule[0], p0 = org.etat.cumul.pertes[0], c0 = H.cellule;
    assert.equal(H.tresor[0], t0);
    COEUR.avancerDeplacements(monde);
    assert.equal(H.tresor[0], t1, `trésor ${t0} → ${t1}`);
    assert.ok(proche(monde.brule[0] - b0, t0 - t1), 'le brûlé reçoit le prix');
    assert.ok(proche(org.etat.cumul.pertes[0] - p0, t0 - t1), 'aux Pertes');
    assert.equal(H.cellule !== c0, bouge, bouge ? 'un pas' : 'sous 2 S : le pas attend');
    assert.equal(H.deplacement.actif, 1, 'le déplacement reste actif');
    assert.ok(proche(matiere(monde, 0), M0), 'matière exacte');
  }
  for (let i = 0; i < monde.N; i++) assert.equal(monde.provision[0][i], prov[i], 'rien n\'est rendu au stock');
  H.tresor[0] = 50;
  COEUR.avancerDeplacements(monde);
  assert.equal(H.tresor[0], 48, 'le trésor revenu, le pas reprend');
});

// Essai neuf de la contre-épreuve de L1 (docs/v2/j3/contre-l1.md, m3 ; mutation C4, le prix pris avant de savoir si la
// case est libre, survivait) : un autre cœur sur la case suivante fait attendre le pas, qui ne coûte alors rien.
test('J3-83 (4, 5) : un pas bloqué par un autre cœur sur la case suivante attend et ne coûte rien ; la case libérée, il reprend', () => {
  const { monde, org, H } = scene();
  const L = monde.L, cible = 8 * L + 19;
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 });
  avancer(monde);
  monde.tic = 9;
  H.tresor[0] = 5;
  // un cœur sur chaque voisine du cœur plus proche d'un pas de la cible (le pas suivant, quel qu'il soit)
  const c0 = H.cellule, dc = distanceCorps(monde, org, c0, cible), autres = [];
  for (let d = 0; d < 8; d++) { const v = c0 + monde.voisin[d]; if (monde.proprio[v] === org.id && distanceCorps(monde, org, v, cible) === dc - 1) autres.push(v); }
  assert.ok(autres.length > 0, 'au moins une case suivante');
  for (const v of autres) org.etat.coeurs.push(nouveauCoeur(2, v, 0, 0));
  const M0 = matiere(monde, 0), b0 = monde.brule[0], p0 = org.etat.cumul.pertes[0];
  COEUR.avancerDeplacements(monde);
  assert.equal(H.cellule, c0, 'la case suivante occupée : le pas attend');
  assert.equal(H.tresor[0], 5, 'le pas qui attend ne coûte rien');
  assert.equal(monde.brule[0], b0, 'rien au brûlé');
  assert.equal(org.etat.cumul.pertes[0], p0, 'rien aux Pertes');
  assert.equal(H.deplacement.actif, 1, 'le déplacement reste actif');
  assert.ok(proche(matiere(monde, 0), M0), 'matière exacte');
  org.etat.coeurs.length = 1;
  COEUR.avancerDeplacements(monde);
  assert.notEqual(H.cellule, c0, 'la case libérée : le pas reprend');
  assert.equal(H.tresor[0], 3, '2 S pour ce pas');
});

test('J3-83 (7) : un cœur ne change jamais de corps : un chemin coupé, il va au plus près et attend ; une cible sans passage est refusée', () => {
  const { monde, org, H } = scene();
  const L = monde.L;
  // le pont coupé en (15, 8) : (19, 8) est dans un autre corps
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 });
  avancer(monde);
  assert.equal(H.deplacement.actif, 1);
  // la cellule (15, 8) retirée : le pont est coupé
  retirer(monde, 8 * L + 15);
  H.tresor[0] = 100;
  for (let t = 0; t < 120; t++) avancer(monde);
  // (décision 230 b, lot T3-1) refondu une fois ; forme d'avant : « assert.equal(H.deplacement.actif, 0, 'le chemin coupé : le déplacement s\'arrête'); » : l'ordre reste, le cœur attend au bout
  assert.notEqual(H.deplacement.actif, 0, 'le chemin coupé : l\'ordre reste'); assert.equal(H.cellule, 8 * L + 14, 'au plus près de la cible');
  assert.ok(H.cellule % L < 15, 'le cœur reste de son côté');
  const b = scene();
  retirer(b.monde, 8 * L + 15); b.monde.mur[8 * L + 15] = 1;   // (forme d'avant : la case retirée seule ; libre, elle est un passage, 230 a)
  assert.equal(refus(jouer(b.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 })).length, 1, 'une cible dans un autre corps, sans passage');
  void org;
});

test('J3-83 (8) : dans un dédale fabriqué, sans deplacerCoeur, le cœur de départ reste dedans, même après l\'auto-coupe d\'une branche de 40 cellules sur un gisement dehors (graines 1 à 20)', () => {
  for (let graine = 1; graine <= 20; graine++) {
    // une maille de 64 × 16 : la salle (x de 2 à 9, y de 4 à 11), un couloir d'une case (y = 8) de x = 10 à 41, puis
    // la branche dehors : 40 cellules de x = 42 à 49, y de 6 à 10, sur un gisement de S centré en (46, 8)
    const W = 64, Hh = 16, monde = creerMonde({ largeur: W, hauteur: Hh, graine, nutriments: 2, bruitLongueur: 0.15, notions: ['appel', 'coupe'] });
    installerRegles(monde, { structures: false }); monde.etat.acte = 2;
    const libre = (x, y) => (x >= 2 && x <= 9 && y >= 4 && y <= 11) || (y === 8 && x >= 10 && x <= 41) || (x >= 42 && x <= 49 && y >= 6 && y <= 10);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (!libre(x, y)) monde.mur[y * W + x] = 1;
    poserGisement(monde, { k: 0, x: 46, y: 8, rayon: 3, quantite: 1e4, richesse: 1.5, odorat: 0 });
    const org = creerCorps(monde, { nom: 'joueur', joueur: true });
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (libre(x, y) && naitre(monde, org, y * W + x, 1)) for (let k = 0; k < 2; k++) { monde.phi[k][y * W + x] = 0.5; monde.provision[k][y * W + x] = org.P.capaciteReserve[k] * 0.5; }
    COEUR.placerCoeur(monde, org, 8 * W + 5);
    let branche = 0; for (let a = 0; a < org.n; a++) if (org.liste[a] % W >= 42) branche++;
    assert.equal(branche, 40, 'la branche dehors compte 40 cellules');
    // « dedans » : en deçà de la coupe (x < 30), la salle et la partie du couloir qui lui reste ; la migration de faim peut
    // avancer le cœur dans le couloir (il reste de son corps), jamais au-delà (première forme de l'essai, vue échouer
    // au tic 960 de la graine 1 : « x ≤ 9 », la salle seule, que la migration quitte par le couloir)
    const dedans = () => { const c = COEUR.coeurDeDepart(org); return c !== null && c.cellule % W < 30; };
    for (let t = 0; t < 300; t++) { avancer(monde); assert.ok(dedans(), `graine ${graine}, tic ${monde.tic} : dedans`); }
    soumettre(monde, { type: 'couper', org: 1, x0: 30, y0: 7, x1: 30, y1: 9 });
    for (let t = 0; t < 900; t++) { avancer(monde); assert.ok(dedans(), `graine ${graine}, tic ${monde.tic} : dedans après la coupe`); }
  }
});

test('J3-83 (9) : le cœur de départ et le déplacement entrent dans l\'instantané', () => {
  const { monde, org, H } = scene();
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 });
  avancer(monde);
  org.etatJ2.coeurDepart = -1;   // (une valeur hors de celle du chargement, pour que l'instantané la porte)
  H.tresor[0] = 100;
  for (let t = 0; t < 25; t++) avancer(monde);
  const s = instantane(monde);
  for (let t = 0; t < 60; t++) avancer(monde);
  const e1 = empreinteMonde(monde), b = scene();
  restaurer(b.monde, s);
  assert.equal(b.org.etatJ2.coeurDepart, -1);
  assert.equal(b.monde.organismes[1].etat.coeurs[0].deplacement.actif, 1);
  for (let t = 0; t < 60; t++) avancer(b.monde);
  assert.equal(empreinteMonde(b.monde), e1);
});

// ---------------------------------------------------------------- décision 164 (g) : un cœur affamé va où on lui dit, gratuitement
// le cœur de la scène, ordonné vers (19, 8) à 11 pas, sa faim et son trésor posés, juste avant l'étape des cœurs du tic `tic`
function ordonne({ faim = 0, tresor = 5, tic = 9, seuil = JAMAIS } = {}) {
  const r = scene(); r.org.P.faimCoeur = seuil;
  soumettre(r.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 19, y: 8 }); avancer(r.monde);
  r.H.faim = faim; r.H.tresor[0] = tresor; r.monde.tic = tic;
  return r;
}
// un passage de l'étape : [fait un pas, prix pris au trésor, prix brûlé, prix aux Pertes] ; la matière est exacte
function unPas({ monde, org, H }) {
  const c = H.cellule, t = H.tresor[0], b = monde.brule[0], p = org.etat.cumul.pertes[0], m = matiere(monde, 0);
  COEUR.avancerDeplacements(monde);
  assert.ok(proche(matiere(monde, 0), m), 'matière exacte');
  return [H.cellule !== c, t - H.tresor[0], +(monde.brule[0] - b).toFixed(9), +(org.etat.cumul.pertes[0] - p).toFixed(9)];
}
const GRATUIT = [true, 0, 0, 0], PAYE = [true, 2, 2, 2], ATTEND = [false, 0, 0, 0];

test('164 g : tant que son cœur a faim (3 pouls), un pas ordonné est gratuit, au tic du pas de faim seulement, trésor vide ou plein ; à 2 pouls de faim, le prix et le rythme de J3-83', () => {
  for (const tresor of [0, 1, 5, 100]) for (const faim of [3, 7]) {
    const r = ordonne({ faim, tresor, seuil: TOUJOURS });
    for (const tic of [9, 19, 49]) { r.monde.tic = tic; assert.deepEqual(unPas(r), ATTEND, `trésor ${tresor}, faim ${faim}, tic ${tic} : pas encore`); assert.equal(r.H.deplacement.actif, 1); }
    r.monde.tic = 59; assert.deepEqual(unPas(r), GRATUIT, `trésor ${tresor}, faim ${faim}, tic 59`); assert.equal(r.H.deplacement.actif, 1);
  }
  for (const faim of [0, 1, 2]) assert.deepEqual(unPas(ordonne({ faim })), PAYE, `faim ${faim}`);
  assert.deepEqual(unPas(ordonne({ faim: 2, tresor: 1 })), ATTEND, 'sous 2 S, sans la faim : le pas attend');
  // le rythme est celui de la marche de faim : pasFaim 30 en fait deux par pouls
  const r = ordonne({ faim: 3, tresor: 0, seuil: TOUJOURS }); r.org.P.pasFaim = 30;
  assert.deepEqual([9, 29, 39, 59].map(t => { r.monde.tic = t; return unPas(r)[0]; }), [false, true, false, true]);
});

test('164 g : la faim est celle de la marche, comptée à la fin du pouls : au tic 59, le pouls qui la porte à 3 rend le pas gratuit, celui qui la finit le fait payer', () => {
  assert.deepEqual(unPas(ordonne({ faim: 2, tic: 59, seuil: TOUJOURS })), GRATUIT, '2 pouls, et un troisième affamé');
  assert.deepEqual(unPas(ordonne({ faim: 2, tresor: 0, tic: 59, seuil: TOUJOURS })), GRATUIT, 'le même, sans trésor');
  assert.deepEqual(unPas(ordonne({ faim: 1, tic: 59, seuil: TOUJOURS })), PAYE, 'un pouls, et un second');
  assert.deepEqual(unPas(ordonne({ faim: 5, tic: 59, seuil: JAMAIS })), PAYE, 'nourri à la fin de ce pouls');
  assert.deepEqual(unPas(ordonne({ faim: 5, tresor: 0, tic: 59, seuil: JAMAIS })), ATTEND, 'le même, sans trésor');
});

test('164 g : la partie entière : un cœur affamé sans trésor suit l\'ordre, un pas tous les 60 tics, cause « commande », jamais un pas de faim de plus au même tic ; l\'ordre fini, il choisit seul comme avant ; rassasié en route, il ne paie pas (197 a)', () => {
  const { monde, org, H } = scene(), L = monde.L; org.P.faimCoeur = TOUJOURS; org.P.prelevement[0] = 0; H.faim = 3; H.tresor[0] = 0;
  const cible = H.cellule + 3 * 1, d = distanceCorps(monde, org, H.cellule, cible); assert.equal(d, 3);
  soumettre(monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: cible % L, y: Math.floor(cible / L) });
  const vus = [], brule = [];
  for (let t = 0; t < 420; t++) {
    const e0 = monde.evenements.length, b = org.etat.cumul.pertes[0]; avancer(monde);
    for (const e of monde.evenements.slice(e0)) if (e.type === 'coeurDeplace' && e.org === 1) { vus.push([e.tic, e.cause]); brule.push(org.etat.cumul.pertes[0] - b); }
    if (vus.length === 3 && vus.at(-1)[0] === monde.tic - 1) assert.equal(H.cellule, cible, 'arrivé au troisième pas');
  }
  assert.deepEqual(vus.slice(0, 3), [[59, 'commande'], [119, 'commande'], [179, 'commande']]);
  assert.equal(new Set(vus.map(v => v[0])).size, vus.length, `un pas par tic au plus : ${JSON.stringify(vus)}`);
  assert.ok(vus.slice(3).every(([t, c]) => c === 'faim' && t % 60 === 59) && vus.length > 3, `puis la marche de faim : ${JSON.stringify(vus)}`);
  assert.equal(H.tresor[0], 0); assert.ok(brule.every(b => b < 2), 'aucun prix aux Pertes');
  // rassasié en route : le même ordre, la faim finie après le premier pas : un pas par seconde, et toujours gratuit (refondu à la décision 197 a, qui corrige 164 g :
  // un ordre vaut le prix annoncé quand on le donne ; forme d'avant : « [[59, 'commande', 0], [119, 'commande', 2], [129, 'commande', 2]] », 2 S le pas dès la faim finie)
  const b = scene(); b.org.P.faimCoeur = TOUJOURS; b.org.P.prelevement[0] = 0; b.H.faim = 3; b.H.tresor[0] = 10; const pas = [];
  soumettre(b.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x: cible % L, y: Math.floor(cible / L) });
  for (let t = 0; t < 200; t++) {
    const e0 = b.monde.evenements.length, a = b.H.tresor[0]; avancer(b.monde);
    for (const e of b.monde.evenements.slice(e0)) if (e.type === 'coeurDeplace' && e.org === 1) pas.push([e.tic, e.cause, a - b.H.tresor[0]]);
    if (pas.length === 1) b.org.P.faimCoeur = JAMAIS;
  }
  assert.deepEqual(pas, [[59, 'commande', 0], [119, 'commande', 0], [129, 'commande', 0]]);
});

test('197 (a) : un ordre garde le prix de son instant : donné affamé, gratuit jusqu\'au bout, Trésor vide ou plein ; un autre ordre se juge de nouveau ; donné sans faim, il se paie, sauf les pas que la faim rend gratuits', () => {
  const partir = (faim, tresor) => { const r = scene(); r.org.P.faimCoeur = JAMAIS; r.H.faim = faim; r.H.tresor[0] = tresor; r.org.P.prelevement[0] = 0; return r; };
  const envoyer = (r, x) => { soumettre(r.monde, { type: 'deplacerCoeur', org: 1, coeur: 0, x, y: 8 }); avancer(r.monde); };
  // (la faim finit au tic 59 : le premier pas, au tic 59, la quitte déjà)
  for (const tresor of [0, 100]) {
    const r = partir(3, tresor); envoyer(r, 19); const t0 = r.H.tresor[0];
    for (let t = 0; t < 180 && r.H.deplacement.actif !== 0; t++) avancer(r.monde);
    assert.deepEqual([r.H.cellule, r.H.tresor[0], r.H.faim], [8 * r.monde.L + 19, t0, 0], `Trésor ${tresor} : onze pas, arrivé, rien de payé`);
  }
  // le même cœur, rassasié en route, renvoyé ailleurs : ce nouvel ordre se paie
  const b = partir(3, 100); envoyer(b, 19); while (b.monde.tic < 75) avancer(b.monde);
  assert.equal(b.H.faim, 0); envoyer(b, 8); const t1 = b.H.tresor[0], c1 = b.H.cellule; while (b.monde.tic < 90) avancer(b.monde);
  assert.ok(b.H.cellule !== c1 && t1 - b.H.tresor[0] >= 2, `le second ordre : ${t1 - b.H.tresor[0]} S`);
  // une rivale envoie son cœur affamé : elle paie toujours (164 g)
  const { monde } = scene(), autre = creerCorps(monde, { nom: 'autre' }), L = monde.L;
  for (let x = 21; x < 28; x++) { monde.mur[13 * L + x] = 0; assert.ok(naitre(monde, autre, 13 * L + x, 1)); }
  COEUR.placerCoeur(monde, autre, 13 * L + 27); const A = autre.etat.coeurs[0]; autre.P.faimCoeur = TOUJOURS; A.faim = 5; A.tresor[0] = 5;
  soumettre(monde, { type: 'deplacerCoeur', org: 2, coeur: 0, x: 22, y: 13 }); avancer(monde); A.tresor[0] = 5; monde.tic = 9;
  assert.deepEqual(unPas({ monde, org: autre, H: A }), PAYE);
});

test('164 g : arrivé par un pas gratuit, le cœur n\'en fait pas un second au même tic, même quand la nourriture est ailleurs : la marche de faim reprend au pouls suivant', () => {
  const r = ordonne({ faim: 3, tresor: 0, tic: 59, seuil: TOUJOURS }), { monde, org, H } = r, L = monde.L, E = org.etat, c = H.cellule;
  // l'ordre : la cellule voisine ; l'absorption : au bout du bras, à dix cellules de là
  Object.assign(H.deplacement, { x: c % L + 1, y: Math.floor(c / L) }); Object.assign(E, { baryPoids: 1, baryX: 19, baryY: 8 });
  const pas = tic => { const e0 = monde.evenements.length; monde.tic = tic; COEUR.etapeCoeurs(monde); return monde.evenements.slice(e0).filter(e => e.type === 'coeurDeplace').map(e => [e.vers, e.cause]); };
  assert.deepEqual(pas(59), [[c + 1, 'commande']]); assert.equal(H.cellule, c + 1);
  assert.deepEqual(pas(69), []); assert.equal(H.deplacement.actif, 0, 'l\'ordre fini à la seconde suivante');
  const [[vers, cause], ...reste] = pas(119); assert.deepEqual([reste.length, cause], [0, 'faim']); assert.notEqual(vers, c + 1);
});

// (refondu, décision 191 a ; forme d'avant, sous coeurFixe : [PAYE, PAYE, ATTEND], « 5 S font deux pas »)
test('164 g, 191 a : pas une rivale : affamé, un pas ordonné y coûte 2 S, un par seconde ; un lieu où le cœur reste en place (coeurFixe, 155 c), gratuit ; ni le corps à jeun ni une rivale proche n\'arrêtent l\'ordre gratuit', () => {
  const f = ordonne({ faim: 5, seuil: TOUJOURS }); f.monde.etatJ2.lieu.coeurFixe = 1;
  assert.deepEqual([9, 19, 59].map(t => { f.monde.tic = t; return unPas(f); }), [ATTEND, ATTEND, GRATUIT], 'coeurFixe : au rythme de la marche');
  // (le même corps, tenu pour celui d'une rivale : la règle ne regarde que l'organisme 1)
  const { monde } = scene(), autre = creerCorps(monde, { nom: 'autre' }), L = monde.L; assert.equal(autre.id, 2);
  for (let x = 21; x < 28; x++) { monde.mur[13 * L + x] = 0; assert.ok(naitre(monde, autre, 13 * L + x, 1)); }
  COEUR.placerCoeur(monde, autre, 13 * L + 27);
  const H2 = autre.etat.coeurs[0]; autre.P.faimCoeur = TOUJOURS; H2.faim = 5; H2.tresor[0] = 5; Object.assign(H2.deplacement, { actif: 1, x: 22, y: 13 });
  monde.tic = 9; assert.deepEqual(unPas({ monde, org: autre, H: H2 }), PAYE, 'une rivale paie');
  // les conditions du choix qu'il fait seul (un corps qui absorbe, aucun autre à 6 cellules) ne sont pas celles de la faim : un ordre passe outre
  const r = ordonne({ faim: 3, tresor: 0, tic: 59, seuil: TOUJOURS }); r.org.etat.baryPoids = 0;
  const etr = creerCorps(r.monde, { nom: 'proche' }); r.monde.mur[13 * L + 8] = 0; assert.ok(naitre(r.monde, etr, 13 * L + 8, 1));   // (à 5 cellules du cœur)
  assert.deepEqual(unPas(r), GRATUIT);
});

// ---------------------------------------------------------------- décision 165 (e) : affamé, un cœur marche ; affamé et pressé, il court
// une rivale (organisme 2, une cellule loin de la scène), et sa pression telle que l'état la garde : la ligne de merci (evaluerMercis, traiter.js)
// comptée dès le premier pas de contact sous sa pression (fin −1), puis la merci (fin) ; ou le sort qu'elle annonce (télégraphe, rivale.js)
function rivale(monde) { const o = creerCorps(monde, { nom: 'rivale' }); assert.equal(o.id, 2); const i = 13 * monde.L + 27; monde.mur[i] = 0; assert.ok(naitre(monde, o, i, 1)); return o; }
const presser = (monde, l) => Object.assign(monde.etatJ2.mercis[0], { org: 1, coeur: 0, fin: -1, attaquant: 2, compte: 1, ...l });
const annoncer = (monde, o, l) => Object.assign(o.etatJ2.telegraphes[0], { genre: GENRES_INTENTION.sort, x: 8, y: 8, cible: 1, tEffet: monde.tic + 60, ...l });
const aux = (r, tics) => tics.map(t => { r.monde.tic = t; return unPas(r); });

test('165 e : affamé et pressé, le pas ordonné reste gratuit et va d\'un par seconde, trésor vide ou plein, dès le premier pas compté comme pendant la merci ; pressé sans faim, il paie ; la pression finie, le rythme de la marche revient', () => {
  for (const tresor of [0, 1, 100]) for (const l of [{}, { fin: 400, compte: 6 }]) {
    const r = ordonne({ faim: 3, tresor, seuil: TOUJOURS }); rivale(r.monde); presser(r.monde, l);
    assert.deepEqual(aux(r, [9, 19, 49, 59]), [GRATUIT, GRATUIT, GRATUIT, GRATUIT], `trésor ${tresor}, ${JSON.stringify(l)}`);
    Object.assign(r.monde.etatJ2.mercis[0], { org: 0, coeur: -1, fin: -1, attaquant: 0, compte: 0 });   // (liberer, traiter.js : un pas de contact sans pression)
    assert.deepEqual(aux(r, [69, 79, 109, 119]), [ATTEND, ATTEND, ATTEND, GRATUIT], 'dégagé : un pas par pouls');
  }
  for (const faim of [0, 2]) { const r = ordonne({ faim, tresor: 3 }); rivale(r.monde); presser(r.monde, {}); assert.deepEqual(aux(r, [9, 19]), [PAYE, ATTEND], `pressé, ${faim} pouls de faim : 2 S, puis il attend`); }
});

test('165 e : le sort annoncé contre lui presse aussi son cœur ; ni une autre annonce, ni un sort sur un autre, ni la pression sur un autre cœur ou celui d\'une rivale ; coeurFixe : il court aussi', () => {
  const pas = f => { const r = ordonne({ faim: 3, tresor: 0, seuil: TOUJOURS }), o = rivale(r.monde); f(r.monde, o); return aux(r, [9, 19]); }, COURT = [GRATUIT, GRATUIT], MARCHE = [ATTEND, ATTEND];
  assert.deepEqual(pas((m, o) => annoncer(m, o, {})), COURT, 'annoncé, la ligne de merci entre deux');
  // (décision 169 c ; contre-s1-2a3-b.md, n2') ni la ligne de télégraphe où il est écrit, ni la rivale qui le porte ne compte (mutations W2 et W3)
  assert.deepEqual(pas((m, o) => { const T = o.etatJ2.telegraphes; assert.ok(T.length > 1); Object.assign(T[T.length - 1], { genre: GENRES_INTENTION.sort, x: 8, y: 8, cible: 1, tEffet: m.tic + 60 }); }), COURT, 'à la dernière ligne de télégraphe');
  assert.deepEqual(pas(m => { const o = creerCorps(m, { nom: 'seconde rivale' }), i = 13 * m.L + 26; assert.equal(o.id, 3); m.mur[i] = 0; assert.ok(naitre(m, o, i, 1)); annoncer(m, o, {}); }), COURT, 'porté par la seconde rivale');
  assert.deepEqual(pas((m, o) => annoncer(m, o, { genre: GENRES_INTENTION.morsure })), MARCHE, 'une Morsure annoncée');
  assert.deepEqual(pas((m, o) => annoncer(m, o, { genre: 0 })), MARCHE, 'une ligne vide');
  assert.deepEqual(pas((m, o) => annoncer(m, o, { cible: 3 })), MARCHE, 'le sort d\'une autre');
  assert.deepEqual(pas(m => presser(m, { coeur: 1 })), MARCHE, 'un autre cœur');
  assert.deepEqual(pas(m => presser(m, { org: 2, attaquant: 1 })), MARCHE, 'le cœur d\'une rivale');
  assert.deepEqual(pas(m => presser(m, { org: 2, attaquant: 3 })), MARCHE, 'le cœur d\'une rivale, pressé par une autre (mutation P7)');
  assert.deepEqual(pas(m => { presser(m, { org: 2, attaquant: 1 }); Object.assign(m.etatJ2.mercis[3], { org: 1, coeur: 0, attaquant: 2, compte: 1 }); }), COURT, 'la dernière ligne');
  const f = ordonne({ faim: 5, tresor: 3, seuil: TOUJOURS }); rivale(f.monde); presser(f.monde, {}); f.monde.etatJ2.lieu.coeurFixe = 1;
  assert.deepEqual(aux(f, [9, 19]), COURT, 'coeurFixe (refondu, décision 191 a ; forme d\'avant : [PAYE, ATTEND])');
});

test('165 e : dans un corps à deux cœurs, chacun a sa faim et sa pression : l\'affamé pressé court, l\'affamé marche, le pressé nourri paie', () => {
  const { monde, org, H } = scene(), L = monde.L; rivale(monde);
  const c2 = 8 * L + 14, H2 = nouveauCoeur(2, c2, 0, 0); assert.equal(monde.proprio[c2], 1); org.etat.coeurs.push(H2); monde.tissu[c2] = 1;
  const pas = (faims, presse) => {
    org.P.faimCoeur = JAMAIS; [H.faim, H2.faim] = faims; H.tresor[0] = H2.tresor[0] = 10; if (presse === null) monde.etatJ2.mercis[0].org = 0; else presser(monde, { coeur: presse });
    H.cellule = 8 * L + 8; H2.cellule = c2; Object.assign(H.deplacement, { actif: 1, x: 10, y: 8 }); Object.assign(H2.deplacement, { actif: 1, x: 19, y: 8 }); monde.tic = 9;
    COEUR.avancerDeplacements(monde); return [[H.cellule !== 8 * L + 8, 10 - H.tresor[0]], [H2.cellule !== c2, 10 - H2.tresor[0]]];
  };
  const court = [true, 0], marche = [false, 0], paie = [true, 2];
  assert.deepEqual(pas([3, 3], 1), [marche, court]); assert.deepEqual(pas([3, 3], 0), [court, marche]);
  assert.deepEqual(pas([0, 3], 1), [paie, court]); assert.deepEqual(pas([3, 0], 1), [marche, paie]); assert.deepEqual(pas([3, 0], null), [marche, paie]);
});

test('165 e : la partie entière : un pas gratuit pressé qui arrive ne laisse pas la marche de faim en ajouter un second au même tic ; sans ordre, un cœur affamé et pressé ne court pas', () => {
  const r = ordonne({ faim: 3, tresor: 0, tic: 59, seuil: TOUJOURS }), { monde, org, H } = r, L = monde.L, c = H.cellule; rivale(monde); presser(monde, {});
  Object.assign(H.deplacement, { x: c % L + 1, y: Math.floor(c / L) }); Object.assign(org.etat, { baryPoids: 1, baryX: 19, baryY: 8 });
  const pas = tic => { const e0 = monde.evenements.length; monde.tic = tic; COEUR.etapeCoeurs(monde); return monde.evenements.slice(e0).filter(e => e.type === 'coeurDeplace').map(e => [e.vers, e.cause]); };
  assert.deepEqual(pas(59), [[c + 1, 'commande']]); assert.deepEqual(pas(69), []); assert.equal(H.deplacement.actif, 0);
  assert.deepEqual([79, 89, 99, 109].flatMap(pas), [], 'sans ordre, rien ne change');
  assert.equal(pas(119)[0]?.[1], 'faim');
});

// (contre-épreuve de S1-2a3, m2, Z10 et Z7) la faim d'un pas ordonné se lit sur la cellule que le cœur quitte ; la marche de faim la compte ensuite sur
// celle où il arrive : au même pouls, les deux peuvent différer, et c'est la cellule quittée qui dit le prix
test('164 g, m2 : la faim qui dit le prix est celle de la cellule quittée, comptée ensuite sur la cellule d\'arrivée : le pas qui mène au sucre est gratuit et la faim finit ; celui qui quitte le sucre est payé et la faim continue', () => {
  const sucre = (ici, ailleurs, faim) => {
    const r = ordonne({ faim, tresor: 5, tic: 59, seuil: 0.1 }), { monde, org, H } = r, phi = monde.phi[0], c = H.cellule, v = x => org.P.phiCoeur[0] + (x ? 0.2 : 0);
    for (let a = 0; a < org.n; a++) phi[org.liste[a]] = v(ailleurs); phi[c] = v(ici);
    const t = H.tresor[0]; COEUR.etapeCoeurs(monde); return [H.cellule !== c, t - H.tresor[0], H.faim];
  };
  assert.deepEqual(sucre(false, true, 5), [true, 0, 0], 'affamé là d\'où il part, nourri où il arrive');
  assert.deepEqual(sucre(false, true, 2), [true, 0, 0], 'le troisième pouls de faim, lu avant le pas, compté après');
  assert.deepEqual(sucre(true, false, 5), [true, 2, 6], 'nourri là d\'où il part, affamé où il arrive');
  assert.deepEqual(sucre(false, false, 5), [true, 0, 6]); assert.deepEqual(sucre(true, true, 5), [true, 2, 0]);
});

test('164 g, Z7 : la faim du tic se compte à la fin du pouls du corps (periodePouls), quel que soit le rythme de sa marche (pasFaim)', () => {
  const vite = ordonne({ faim: 2, tic: 29, seuil: TOUJOURS }); Object.assign(vite.org.P, { periodePouls: 30, pasFaim: 60 });
  assert.deepEqual(aux(vite, [29]), [ATTEND], 'un pouls de 30 tics finit au tic 29 : le troisième de faim, le pas est gratuit et attend sa marche');
  const lent = ordonne({ faim: 2, tic: 59, seuil: TOUJOURS }); Object.assign(lent.org.P, { periodePouls: 120, pasFaim: 60 });
  assert.deepEqual(aux(lent, [59]), [PAYE], 'un pouls de 120 tics ne finit pas au tic 59 : deux pouls de faim, le pas est payé');
  assert.deepEqual(aux(lent, [119]), [GRATUIT], 'il finit au tic 119');
});
