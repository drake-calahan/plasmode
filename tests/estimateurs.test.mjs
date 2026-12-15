// Cahier du jalon 2, § 3.10.8 (lot R, tâche 2) : les estimateurs des rivales, partagés avec l'expert. Un cas fixe par
// estimateur, valeur exacte sur un état fabriqué (b = 0 : distances du chanfrein 5-7 entières, d/5 cellules).
// Constantes (données, donnees.js) : v = 3 cellules par pouls, q_ref = 6 S par pouls et par unité de richesse, e = 0,6 S,
// largeur de front 3, taches 100, 600, 1 200 S. Sortie de estimer : [g_V, g_E, g_P, g_R, g_F] ; estimer rend le prix.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { nouveauCoeur } from '../src/logique/corps.js';
import { poserGisement, tache } from '../src/logique/sol.js';
import { appelerEpingle, TYPE_GISEMENT } from '../src/logique/intention.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { estimer, preparerEstimateurs, nouveauCandidat, distanceRivale, GENRE_CRAN } from '../src/logique/rivales/estimateurs.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';

const V = 0, E = 1, P = 2, R = 3, F = 4;
const pres = (a, b, quoi) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${quoi} : ${a} au lieu de ${b}`);
const chanfrein = (dx, dy) => { const a = Math.abs(dx), b = Math.abs(dy); return 7 * Math.min(a, b) + 5 * (Math.max(a, b) - Math.min(a, b)); };

// un monde vide ; 1 le joueur, 2 Azur (souche 2, rivale)
function monde0(L = 60, H = 40) {
  const monde = creerMonde({ largeur: L, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' });
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  return { monde, joueur, azur };
}
function bloc(monde, org, x0, y0, x1, y1, m = 1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!naitre(monde, org, y * monde.L + x, m)) throw new Error(`(${x}, ${y}) non libre`);
}
function cas(monde, azur, champs) {
  const c = nouveauCandidat(); Object.assign(c, champs);
  const g = new Float64Array(5);
  preparerEstimateurs(monde, azur.id);
  const prix = estimer(monde, azur.id, c, g);
  return { g, prix };
}

test('estimateurs : les constantes sont des données (§ 3.10.8)', () => {
  const D = DONNEES_RIVALES.estimateurs;
  assert.equal(D.v, 3); assert.equal(D.qRef, 6); assert.equal(D.e, 0.6); assert.equal(D.largeurFront, 3);
  assert.deepEqual([...D.valeursTache], [100, 600, 1200]);
  assert.equal(D.horizon, 10); assert.equal(D.portee, 60);
  assert.deepEqual([...D.partPonts], [1, 0.92, 0.8]); assert.deepEqual([...D.longueurCran], [293, 387, 554]);
  assert.equal(D.prixMorsure, 50); assert.equal(D.prixCoupe, 15); assert.equal(D.prixPoussee, 5);
  assert.equal(GENRE_CRAN, 9);
});

test('estimateurs : d_r(c), distance du § 0 des cellules de r, bornée à 60 cellules, les cellules étrangères vues bloquent', () => {
  const { monde, joueur, azur } = monde0(120, 24);
  bloc(monde, azur, 5, 10, 9, 14);
  preparerEstimateurs(monde, azur.id);
  assert.equal(distanceRivale(monde, 20 + 12 * monde.L), 11);
  assert.equal(distanceRivale(monde, 9 + 12 * monde.L), 0);
  assert.equal(distanceRivale(monde, 12 + 20 * monde.L), chanfrein(3, 6) / 5);
  assert.equal(distanceRivale(monde, 75 + 12 * monde.L), Infinity, 'au-delà de 60 cellules');
  // un mur de cellules du joueur, de y = 1 à 22 en x = 12 : vu (révélé à Azur), il bloque
  for (let y = 1; y < 23; y++) naitre(monde, joueur, y * monde.L + 12, 1);
  preparerEstimateurs(monde, azur.id);
  assert.equal(distanceRivale(monde, 14 + 12 * monde.L), Infinity);
});

test('estimateurs : Appel de gisement — g_V = min(reste ; q_ref·richesse·max(0 ; 10 − t)) ; prix = 3·e·d + 5·min(10 ; t)', () => {
  const { monde, azur } = monde0();
  bloc(monde, azur, 5, 10, 9, 14);
  const g = poserGisement(monde, { x: 20, y: 12, rayon: 2, quantite: 10, richesse: 1.5 });
  // 13 cellules dans le disque : reste 130 ; d = 11 cellules, t = 11/3 pouls
  const { g: s, prix } = cas(monde, azur, { genre: G.appelGisement, cible: g, x: 20, y: 12 });
  pres(s[V], 9 * (10 - 11 / 3), 'g_V'); assert.equal(s[E] + s[P] + s[R] + s[F], 0);
  pres(prix, 3 * 0.6 * 11 + 5 * 11 / 3, 'prix');
  // un gisement plus pauvre que le flux : borné par son reste
  const g2 = poserGisement(monde, { x: 9, y: 25, rayon: 0, quantite: 7, richesse: 1.5 });
  const r2 = cas(monde, azur, { genre: G.appelGisement, cible: g2, x: 9, y: 25 });
  pres(r2.g[V], 7, 'g_V borné par le reste');
});

test('estimateurs : Appel d\'étendue — g_E = e × cellules à ≤ 6 de c hors de son territoire', () => {
  const { monde, azur } = monde0();
  bloc(monde, azur, 5, 10, 9, 14);
  for (let y = 10; y <= 14; y++) monde.territoire[y * monde.L + 10] = azur.id;
  // disque de rayon 6 autour de (12, 12) : 113 cellules ; 16 cellules d'Azur et 5 de son territoire dedans
  const { g: s, prix } = cas(monde, azur, { genre: G.appelEtendue, x: 12, y: 12 });
  pres(s[E], 0.6 * 92, 'g_E'); assert.equal(s[V] + s[P] + s[R] + s[F], 0);
  pres(prix, 3 * 0.6 * 3 + 5 * 1, 'prix (d = 3)');
});

test('estimateurs : Appel de flair — g_F = 0,1 × Σ des valeurs des taches à ≤ 10·v cellules', () => {
  const { monde, azur } = monde0(120, 40);
  bloc(monde, azur, 5, 10, 9, 14);
  const a = poserGisement(monde, { x: 45, y: 20, rayon: 1, quantite: 100 });   // 500 : classe 1, 600 S
  poserGisement(monde, { x: 50, y: 24, rayon: 1, quantite: 300 });            // 1 500 : classe 2, 1 200 S
  poserGisement(monde, { x: 100, y: 20, rayon: 1, quantite: 10 });            // 50 : classe 0, loin
  const t = tache(monde, a);
  const { g: s, prix } = cas(monde, azur, { genre: G.appelFlair, cible: a, x: t.cx, y: t.cy });
  pres(s[F], 0.1 * (600 + 1200), 'g_F'); assert.equal(s[V] + s[E] + s[P] + s[R], 0);
  const d = chanfrein(t.cx - 9, t.cy - Math.min(14, Math.max(10, t.cy))) / 5;
  pres(prix, 3 * 0.6 * d + 5 * Math.min(10, d / 3), 'prix');
});

test('estimateurs : Rétracter — g_P = 10 × (entretien − revenu) par pouls ; prix = 0,2 × matière + e × cellules', () => {
  const { monde, azur } = monde0();
  bloc(monde, azur, 5, 10, 14, 10, 1);
  const cellules = Int32Array.from({ length: 10 }, (_, k) => 10 * monde.L + 5 + k);
  const { g: s, prix } = cas(monde, azur, { genre: G.retracter, cellules, n: 10 });
  pres(s[P], 10 * (0.06 * 10 - 0), 'g_P'); assert.equal(s[V] + s[E] + s[R] + s[F], 0);
  pres(prix, 0.2 * 10 + 0.6 * 10, 'prix');
  // une branche qui sert un gisement (q_ref·richesse = 9 S par pouls > 0,6) : revenu positif, rien à gagner
  poserGisement(monde, { x: 14, y: 11, rayon: 1, quantite: 10, richesse: 1.5 });
  const r2 = cas(monde, azur, { genre: G.retracter, cellules, n: 10 });
  assert.equal(r2.g[P], 0);
});

test('estimateurs : Morsure — g_R = prise × 1 ou 0,5 ; g_V = 0,5 × Σ couloir min(m ; 60·kC·max(0 ; N^M − R)) × matière/m', () => {
  const { monde, joueur, azur } = monde0();
  const L = monde.L, at = (x, y) => y * L + x;
  bloc(monde, azur, 10, 10, 10, 11, 1);
  bloc(monde, joueur, 11, 10, 11, 11, 1);
  // φ d'Azur 1,3 : F = γM·(1,3 − 0,3) = 2 par cellule, partagé entre ses 2 voisines étrangères : N^M = 2 sur chaque
  // cellule du joueur ; φ du joueur 0,3 : sa propre force est nulle ; R = r0·m·paroi·(0,5 + s) = 1·1·1·(0,5 + 0,5) = 1
  for (const i of [at(10, 10), at(10, 11)]) monde.phi[0][i] = 1.3;
  for (const i of [at(11, 10), at(11, 11)]) { monde.phi[0][i] = 0.3; monde.sat[i] = 0.5; monde.provision[0][i] = 0.5; }
  azur.etatJ2.prise[joueur.id] = 40;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 40 »)
  monde.contactN[at(10, 10)] = 7;   // une cellule d'Azur au contact tombe dans 7 pouls
  const { g: s, prix } = cas(monde, azur, { genre: G.morsure, cible: joueur.id, x: 11, y: 10 });
  pres(s[R], 40, 'g_R (× 1)');
  pres(s[V], 0.5 * 2 * Math.min(1, 60 * 0.1 * (2 - 1)) * (1 + 0.5 / 1), 'g_V');
  assert.equal(s[E] + s[P] + s[F], 0); assert.equal(prix, 50);
  monde.contactN[at(10, 10)] = 255;  // au contact sans perte : × 0,5
  pres(cas(monde, azur, { genre: G.morsure, cible: joueur.id, x: 11, y: 10 }).g[R], 20, 'g_R (× 0,5)');
});

// Décision 74 (d) du cahier du jalon 2 (§ 0.14 ; contre-épreuve du lot corps, défaut 25) : l'estimateur de Morsure lit
// REGLAGE_CONTACT, la règle qui se joue (contact.js), et divise la perte par paroi^e. Forme jouée par pas de contact :
// F_i = mordant × force propre, f_ij = F_i/k_i (F_i sans division par k si le bit 2 de force est posé), N_j = Σ f_ij − F_j,
// R_j = r0·m_j·paroi_j·(0,5 + s_j), perte min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j^e), e = REGLAGE_CONTACT.paroiPerte ; sur
// 10 pouls (60 pas), g_V = 0,5 × Σ couloir min(m ; 60·kC·max(0 ; N^M − F − R)/paroi^e) × matière/m. Avant (lot R), la
// formule lisait les constantes du cahier (r0 1, kC 0,1, sans mordant ni paroi au dénominateur).
test('estimateurs, décision 74 (d) : Morsure — g_V suit REGLAGE_CONTACT (r0, kC, mordant, force, paroiPerte) et divise la perte par paroi^e', () => {
  const { monde, joueur, azur } = monde0();
  const L = monde.L, at = (x, y) => y * L + x;
  bloc(monde, azur, 10, 10, 10, 11, 1);
  bloc(monde, joueur, 11, 10, 11, 11, 20);
  // φ d'Azur 1,3 : force propre γM·(1,3 − 0,3) = 2 par cellule, 2 voisines étrangères ; φ du joueur 0,3 : sa force est
  // nulle ; m = 20, s = 0,5, réserve 0,5, paroi du joueur 1,5 (celle de la Chitineuse)
  for (const i of [at(10, 10), at(10, 11)]) monde.phi[0][i] = 1.3;
  for (const i of [at(11, 10), at(11, 11)]) { monde.phi[0][i] = 0.3; monde.sat[i] = 0.5; monde.provision[0][i] = 0.5; }
  joueur.etatJ2.paroi = 1.5;
  const gV = () => cas(monde, azur, { genre: G.morsure, cible: joueur.id, x: 11, y: 10 }).g[V];
  // la même formule, écrite ici pour chaque réglage : 2 cellules du joueur, chacune touchée par les 2 cellules d'Azur
  const attendu = ({ r0, kC, mordant, force, paroiPerte }) => {
    const F = 2 * mordant, f = (force & 2) === 2 ? F : F / 2, N = 2 * f, Rj = r0 * 20 * 1.5 * (0.5 + 0.5);
    return 0.5 * 2 * Math.min(20, 60 * kC * Math.max(0, N - 0 - Rj) / 1.5 ** paroiPerte) * (1 + 0.5 / 20);
  };
  const garde = { ...REGLAGE_CONTACT };
  try {
    // le point adopté (décision 71) : N = 4, R = 3, perte sur 10 pouls 60 × 0,667 × 1/2,25 = 17,787 (sous m = 20)
    assert.deepEqual({ ...REGLAGE_CONTACT }, { r0: 0.1, kC: 0.667, force: 0, mordant: 2, paroiPerte: 2 });
    pres(gV(), 0.5 * 2 * (60 * 0.667 * (4 - 3) / 2.25) * 1.025, 'g_V au point adopté');
    // chaque champ du réglage est lu : exposant de la paroi, mordant, force sans division par k, r0, kC
    const reglages = [];
    for (const paroiPerte of [0, 1, 2]) for (const mordant of [1, 2, 4]) for (const force of [0, 2]) reglages.push({ r0: 0.1, kC: 0.667, force, mordant, paroiPerte });
    reglages.push({ r0: 0.05, kC: 0.5, force: 0, mordant: 2, paroiPerte: 2 }, { r0: 0.1, kC: 1, force: 0, mordant: 4, paroiPerte: 1 });
    let positifs = 0;
    for (const r of reglages) {
      Object.assign(REGLAGE_CONTACT, r);
      const a = attendu(r); if (a > 0) positifs++;
      pres(gV(), a, `g_V sous ${JSON.stringify(r)}`);
    }
    assert.ok(positifs >= 12, `réglages où la Morsure gagne : ${positifs}`);
    // au point du cahier (r0 1, kC 0,1, mordant 1, force 0, paroiPerte 0), la formule d'avant : sur l'état du cas du lot R
    // (m = 1, paroi 1), g_V = 0,5 × 2 × min(1 ; 6 × (2 − 1)) × 1,5
    Object.assign(REGLAGE_CONTACT, { r0: 1, kC: 0.1, force: 0, mordant: 1, paroiPerte: 0 });
    for (const i of [at(11, 10), at(11, 11)]) monde.m[i] = 1;
    joueur.etatJ2.paroi = 1;
    pres(gV(), 0.5 * 2 * Math.min(1, 60 * 0.1 * (2 - 1)) * (1 + 0.5 / 1), 'g_V au point du cahier');
  } finally { Object.assign(REGLAGE_CONTACT, garde); }
  assert.deepEqual({ ...REGLAGE_CONTACT }, garde, 'le réglage en jeu est rendu');
});

test('estimateurs : coupe étrangère — g_R comme la Morsure ; g_E = e × cellules du joueur déliées ; prix 15', () => {
  const { monde, joueur, azur } = monde0();
  const L = monde.L;
  bloc(monde, azur, 25, 20, 25, 20);
  bloc(monde, joueur, 20, 15, 30, 15);
  joueur.etat.coeurs.push(nouveauCoeur(monde.K)); joueur.etat.coeurs[0].cellule = 15 * L + 20;
  azur.etatJ2.prise[joueur.id] = 10;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « azur.etatJ2.prise = 10 »)
  // le segment x = 25, y de 13 à 17 ôte (24..26, 15) ; (27..30, 15) sont déliées du cœur
  const { g: s, prix } = cas(monde, azur, { genre: G.coupeEtrangere, cible: joueur.id, x: 25, y: 13, x1: 25, y1: 17 });
  pres(s[E], 0.6 * 4, 'g_E'); pres(s[R], 5, 'g_R (× 0,5)');
  assert.equal(s[V] + s[P] + s[F], 0); assert.equal(prix, 15);
});

test('estimateurs : Poussée — gain de l\'Appel à 2v moins le gain à v ; prix 5', () => {
  const { monde, azur } = monde0();
  bloc(monde, azur, 5, 10, 9, 14);
  poserGisement(monde, { x: 20, y: 12, rayon: 2, quantite: 10, richesse: 1.5 });
  const n = appelerEpingle(monde, azur, 20, 12, TYPE_GISEMENT);
  assert.ok(n > 0);
  const { g: s, prix } = cas(monde, azur, { genre: G.poussee, cible: n, x: 20, y: 12 });
  pres(s[V], 9 * (10 - 11 / 6) - 9 * (10 - 11 / 3), 'g_V');
  assert.equal(s[E] + s[P] + s[R] + s[F], 0); assert.equal(prix, 5);
});

test('estimateurs : cran — g_P = R_iso × (P(c) − P(c\'))/P(c) (+ économie) ; prix = max(0 ; 10·E_veines·(L(c\') − L(c))/L(c))', () => {
  const { monde, azur } = monde0();
  bloc(monde, azur, 5, 10, 14, 10);       // 10 cellules : E_veines = e/10 × 10 = 0,6 S par pouls (Choix)
  const r1 = cas(monde, azur, { genre: GENRE_CRAN, cible: 2, valeur: 50 });
  pres(r1.g[P], 50 * (1 - 0.92), 'g_P (1 → 2)'); pres(r1.prix, 10 * 0.6 * (387 - 293) / 293, 'prix (1 → 2)');
  azur.etat.cran = 2;
  const r2 = cas(monde, azur, { genre: GENRE_CRAN, cible: 1, valeur: 50 });
  pres(r2.g[P], 50 * (0.92 - 1) / 0.92 + 10 * 0.6 * (387 - 293) / 387, 'g_P (2 → 1, avec l\'économie)');
  assert.equal(r2.prix, 0);
});

// Corrections après contre-épreuve (docs/v2/j2/contre-r.md, D10) : estimer ne lit jamais un d_r périmé. Appelé hors d'une
// décision (l'expert du lot L), après une modification du monde au même tic, il rend ce que rend un monde neuf qui porte
// déjà cette modification.
const murer = monde => { for (let y = 1; y < 39; y++) monde.mur[y * monde.L + 20] = y === 22 ? 0 : 1; };
test('estimateurs : estimer recalcule d_r après une modification du monde au même tic (aucun d_r périmé)', () => {
  const faire = mur => {
    const { monde, azur } = monde0();
    bloc(monde, azur, 10, 18, 12, 20);
    poserGisement(monde, { x: 30, y: 19, rayon: 1, quantite: 50 });
    if (mur) murer(monde);
    return { monde, azur };
  };
  const c = nouveauCandidat(); Object.assign(c, { genre: G.appelGisement, cible: 1, x: 30, y: 19 });
  const g = new Float64Array(5);
  const { monde, azur } = faire(false);
  monde.tic = 4;
  const avant = estimer(monde, azur.id, c, g);
  // même tic : un mur, percé en (20, 22), entre Azur et le gisement
  murer(monde);
  const apres = estimer(monde, azur.id, c, g);
  const ref = faire(true); ref.monde.tic = 4;
  const attendu = estimer(ref.monde, ref.azur.id, c, new Float64Array(5));
  assert.ok(attendu > avant, `le mur allonge le chemin (${attendu} contre ${avant})`);
  pres(apres, attendu, 'prix après le mur, au même tic');
});
