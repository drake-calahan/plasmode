// J3-62 (cahier du jalon 3, partie 4 § 5 ; § 2.4 : les six objectifs neufs ; lot L1) : sur des états fabriqués, pour
// chaque type (7 stock, 8 rive, 9 sain, 10 poles, 11 sortie, 12 revenu) :
//   (1) tenu et non tenu au seuil, de part et d'autre d'une unité ;
//   (2) un corps délié et un cœur provisoire ne comptent pas ;
//   (3) le drapeau du cœur de départ survit au passage d'un relais en coeurs[0] ;
//   (4) `sortie` est perdu à la mort du cœur de départ, même si un relais vit ;
//   (5) `rive` et `poles` remettent leur compteur à 0 dès qu'une évaluation manque ;
//   (6) `poles` refuse un pôle dont le chemin fait 41 pas (rayon 40), ou dont une arête a D = 99 (dCalibre 100), et ne
//       compte jamais un gisement de `exclus` ;
//   (7) `revenu` applique le plancher ;
//   (8) `sain` perd à la première évaluation où ι ≥ 0,5 au cœur de départ ;
//   (9) `goal` reste dans [0 ; 0,999] avant l'issue, et l'évaluation n'a lieu qu'au tic ≡ 0 (mod 10).
// Mutations qui doivent faire échouer l'essai : (a) compter le corps délié (point 2) ; (b) lire coeurs[0] au lieu du
// drapeau (point 4) ; (c) oublier le plancher (point 7) ; (d) ne pas remettre `rive` à 0 (point 5) ; (e) compter un
// gisement de `exclus` (point 6).
//
// Montage : l'étape des objectifs (etapeObjectifs, regle.js) est appelée au tic voulu, posé à la main (état fabriqué) ;
// le lieu est la maille d'Éveil à l'acte II (charger.js), ou un couloir construit ici pour `poles`.
// Le cœur de départ (Choix du lot L1, écart au rapport : le drapeau `depart` dans le littéral de nouveauCoeur change
// l'empreinte de tous les journaux du J2, mesuré) est org.etatJ2.coeurDepart, son rang dans coeurs[] (−1 : mort), lu par
// coeurDeDepart(org) (coeur.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { etapeObjectifs, installerLieu } from '../src/logique/lieux/regle.js';
import { goal } from '../src/logique/lieux/objectifs.js';
import { creerMonde, retirer, arete } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import * as COEUR from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { populationColonie } from '../src/logique/retenue.js';
import * as F from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

// la maille d'Éveil à l'acte II, une colonie de P (gisement 5 du lieu, monde 6) en (30, 52) ; l'objectif donné
function lieu(objectif, fin = 9010) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiObjectif'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = fin;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'retenue'];
  d.observateur = null;
  d.objectif = objectif;
  const monde = chargerLieu(d, { graine: 1 });
  return { monde, org: monde.organismes[1], L: monde.etat.lieu };
}

// l'étape des objectifs au tic t (état fabriqué : le tic est posé à la main)
function a(monde, t) { monde.tic = t; etapeObjectifs(monde); return monde.etat.lieu.issue; }

// le corps compté : les cellules de org reliées (8 voisines) à un cœur non provisoire
function corpsCompte(monde, org) {
  const vu = new Uint8Array(monde.N), file = [];
  for (const H of org.etat.coeurs) if (H.provisoire === 0 && H.cellule >= 0 && !vu[H.cellule]) { vu[H.cellule] = 1; file.push(H.cellule); }
  for (let q = 0; q < file.length; q++) for (let d = 0; d < 8; d++) {
    const j = file[q] + monde.voisin[d];
    if (!vu[j] && monde.proprio[j] === org.id) { vu[j] = 1; file.push(j); }
  }
  return file;
}

// le stock du corps compté en k : réserves + stocks + chantiers de ses cellules, plus les trésors de ses cœurs
function stockCompte(monde, org, k) {
  const cs = corpsCompte(monde, org), dans = new Set(cs), P = org.P;
  let s = 0;
  for (const i of cs) s += monde.provision[k][i] + (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i] + monde.chantier[k][i];
  for (const H of org.etat.coeurs) if (dans.has(H.cellule)) s += H.tresor[k];
  return s;
}

test('J3-62 : codes des objectifs 7 à 12 et des causes de perte 5 à 9 (§ 3.2)', () => {
  for (const [n, c] of Object.entries({ stock: 7, rive: 8, sain: 9, poles: 10, sortie: 11, revenu: 12 })) assert.equal(F.OBJECTIFS[n], c, n);
  for (const [n, c] of Object.entries({ stockInsuffisant: 5, colonieSousSeuil: 6, fievreAuCoeur: 7, coeurDepartMort: 8, revenuEffondre: 9 })) assert.equal(F.CAUSES_PERTE[n], c, n);
});

test('J3-62 (1, 9) : stock, de part et d\'autre d\'une unité au tic a ; colonie au seuil ; évaluation au tic ≡ 0 seulement ; goal ≤ 0,999', () => {
  const cas = [['tenu', 0, -1, 'gagne', null], ['manque d\'une unité', 1, -1, 'perdu', 'stockInsuffisant'], ['colonie au seuil', 0, 0, 'perdu', 'colonieSousSeuil']];
  for (const [nom, dq, dc, etat, cause] of cas) {
    const { monde, org, L } = lieu({ type: 'stock', k: 1, quantite: 1, colonies: 1, a: 100 });
    const S = stockCompte(monde, org, 1), N = populationColonie(monde, 6);
    L.objectif.quantite = Math.floor(S) + dq; L.objectif.colonies = Math.ceil(N) + dc;
    assert.equal(a(monde, 10).etat, 'enCours');
    const c0 = L.etatObjectif.compte;
    a(monde, 15);
    assert.equal(L.etatObjectif.compte, c0, 'aucune évaluation au tic 15');
    const g = goal(monde);
    assert.equal(g.id, 7);
    assert.ok(g.avancement >= 0 && g.avancement <= 0.999, `goal ${g.avancement}`);
    const I = a(monde, 100);
    assert.equal(I.etat, etat, `${nom} (stock ${S}, quantité ${L.objectif.quantite}, N ${N}, seuil ${L.objectif.colonies})`);
    assert.equal(I.cause, etat === 'gagne' ? 'objectif' : cause, nom);
  }
});

test('267 (b) : avec `ouvre`, le stock et les colonies se jugent ensemble à chaque évaluation, de `ouvre` à `a` : gagné dès que les deux sont vrais, jamais avant ; à `a`, perdu, avec ce qui manque', () => {
  const pose = plus => { const x = lieu({ type: 'stock', k: 1, quantite: 1, colonies: 1, ouvre: 60, a: 100, ...plus }), S = stockCompte(x.monde, x.org, 1), N = populationColonie(x.monde, 6); return { ...x, q: Math.floor(S), n: Math.ceil(N) - 1 }; };
  const { monde, L, q, n } = pose(); L.objectif.quantite = q; L.objectif.colonies = n;
  assert.equal(a(monde, 50).etat, 'enCours', 'les deux sont vrais, la dernière minute n\'est pas ouverte'); assert.equal(goal(monde).avancement, 0.999);
  assert.deepEqual([a(monde, 60).etat, monde.etat.lieu.issue.tic, monde.etat.lieu.issue.cause], ['gagne', 60, 'objectif'], 'à l\'ouverture même');
  // (l'un sans l'autre ne gagne pas, même tour à tour)
  const T = pose(), o = T.L.objectif;
  o.quantite = T.q; o.colonies = T.n + 1; assert.equal(a(T.monde, 60).etat, 'enCours', 'le stock y est, la colonie est au seuil');
  o.quantite = T.q + 1; o.colonies = T.n; assert.equal(a(T.monde, 70).etat, 'enCours', 'la colonie y est, le stock non');
  o.quantite = T.q; assert.equal(a(T.monde, 80).etat, 'gagne', 'les deux ensemble');
  for (const [dq, dc, cause] of [[1, 0, 'stockInsuffisant'], [0, 1, 'colonieSousSeuil']]) {
    const x = pose(); x.L.objectif.quantite = x.q + dq; x.L.objectif.colonies = x.n + dc;
    assert.equal(a(x.monde, 90).etat, 'enCours'); assert.deepEqual([a(x.monde, 100).etat, x.L.issue.cause], ['perdu', cause]);
  }
  // (sans `ouvre`, à `a` seulement, comme avant)
  const v = pose({ ouvre: undefined }); v.L.objectif.quantite = v.q; v.L.objectif.colonies = v.n; assert.equal(a(v.monde, 90).etat, 'enCours'); assert.equal(a(v.monde, 100).etat, 'gagne');
  // (la donnée se vérifie : un entier, avant l'examen, à une évaluation)
  for (const ouvre of [0, 100, 110, -10, 65, 60.5, '60', null]) assert.throws(() => lieu({ type: 'stock', k: 1, quantite: 1, colonies: 1, a: 100, ouvre }), /ouvre/, `ouvre ${ouvre}`);
});

test('J3-62 (2) : un corps délié et un cœur provisoire ne comptent pas dans le stock', () => {
  const { monde, org, L } = lieu({ type: 'stock', k: 1, quantite: 1, colonies: 1, a: 100 });
  const S = stockCompte(monde, org, 1);
  L.objectif.quantite = Math.floor(S) + 1; L.objectif.colonies = 0;
  // une cellule isolée de org, loin du corps, très riche, et un cœur provisoire sur elle, au trésor plein
  const i = 80 * monde.L + 52;
  assert.ok(naitre(monde, org, i, 1), 'la cellule isolée naît');
  monde.provision[1][i] = 1000;
  const H = nouveauCoeur(2, i, 0, 1); H.tresor[1] = 1000; org.etat.coeurs.push(H);
  assert.equal(a(monde, 100).cause, 'stockInsuffisant', 'le fragment et son cœur provisoire ne comptent pas');
});

test('J3-62 (3, 4) : le cœur de départ survit au passage d\'un relais en coeurs[0] ; sortie est perdu à sa mort, même si un relais vit', () => {
  assert.equal(typeof COEUR.coeurDeDepart, 'function', 'coeur.js exporte coeurDeDepart');
  // (3) un relais avant le cœur de départ : il meurt, le cœur de départ passe en coeurs[0] et garde le drapeau
  {
    const { monde, org, L } = lieu({ type: 'sortie', zone: { cx: 52, cy: 52, rayon: 30 } });
    const D = org.etat.coeurs[0], r = D.cellule + 2;
    assert.equal(monde.proprio[r], org.id);
    assert.equal(COEUR.coeurDeDepart(org), D, 'le cœur posé par le chargeur est le cœur de départ');
    org.etat.coeurs.unshift(nouveauCoeur(2, r, 0, 0)); org.etatJ2.coeurDepart = 1;
    COEUR.tuerCoeur(monde, org, 0);
    assert.equal(org.etat.coeurs[0].cellule, D.cellule);
    assert.equal(COEUR.coeurDeDepart(org).cellule, D.cellule, 'le drapeau suit le cœur de départ');
    assert.equal(a(monde, 10).etat, 'enCours', 'le cœur de départ vit, dans le disque');
    void L;
  }
  // (4) un relais vivant hors du disque, en coeurs[1] ; le cœur de départ meurt : sortie est perdu
  {
    const { monde, org, L } = lieu({ type: 'sortie', zone: { cx: 52, cy: 52, rayon: 1 } });
    const D = org.etat.coeurs[0];
    let r = -1;
    for (let q = 0; q < org.n; q++) { const i = org.liste[q], dx = i % monde.L - 52, dy = ((i / monde.L) | 0) - 52; if (dx * dx + dy * dy > 4) { r = i; break; } }
    org.etat.coeurs.push(nouveauCoeur(2, r, 0, 0));
    assert.equal(a(monde, 10).etat, 'enCours', 'le cœur de départ est dans le disque');
    COEUR.tuerCoeur(monde, org, 0);
    assert.equal(COEUR.coeurDeDepart(org), null, 'mort : plus de cœur de départ');
    assert.notEqual(org.etat.coeurs[0].cellule, D.cellule);
    const I = a(monde, 20);
    assert.deepEqual([I.etat, I.cause], ['perdu', 'coeurDepartMort'], 'le relais en coeurs[0], hors du disque, ne sauve pas');
    void L;
  }
  // sortie gagné à la première évaluation hors du disque
  {
    const { monde, org } = lieu({ type: 'sortie', zone: { cx: 20, cy: 20, rayon: 5 } });
    void org;
    assert.equal(a(monde, 10).etat, 'gagne');
  }
});

// Essai neuf de la contre-épreuve de L1 (docs/v2/j3/contre-l1.md, D1) : `sortie` se décide par la seule position de la
// cellule du cœur de départ (dx² + dy² > rayon², § 2.4) ; L, l'avancement, se mesure « entre les murs » (aucun organisme
// ne barre le chemin) ; un chemin introuvable n'est jamais une victoire. Le lieu : la maille d'Éveil à l'acte II, une
// salle (x 46 à 58, y 46 à 58), un couloir d'une case (y = 52, x 59 à 95), le reste en roche ; le cœur en (52, 52).
function couloirSortie(objectif) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiSortie'; d.rang = 8; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = 9010;
  d.notions = ['appel', 'cran', 'poussee', 'coupe']; d.observateur = null;
  d.murs.rectangles = [{ x0: 0, y0: 0, x1: 103, y1: 45 }, { x0: 0, y0: 59, x1: 103, y1: 103 }, { x0: 0, y0: 46, x1: 45, y1: 58 },
    { x0: 59, y0: 46, x1: 103, y1: 51 }, { x0: 59, y0: 53, x1: 103, y1: 58 }, { x0: 96, y0: 52, x1: 103, y1: 52 }];
  d.gisements = [d.gisements[0]];
  d.objectif = objectif;
  const monde = chargerLieu(d, { graine: 1 });
  return { monde, org: monde.organismes[1], L: monde.etat.lieu };
}

test('J3-62 (1, 4) : sortie se décide par la position du cœur de départ ; une branche coupée en travers du couloir ne fait pas sortir, un chemin introuvable n\'est jamais une victoire (contre-épreuve de L1, D1)', () => {
  const zone = { cx: 52, cy: 52, rayon: 20 };
  // (a) le corps étiré dans le couloir jusqu'à x = 90, puis une case vidée en x = 64 : la branche au-delà reste au joueur
  {
    const { monde, org, L } = couloirSortie({ type: 'sortie', zone });
    const H = COEUR.coeurDeDepart(org), cl = monde.L;
    assert.deepEqual([H.cellule % cl, (H.cellule / cl) | 0], [52, 52], 'le cœur de départ au centre du disque');
    assert.equal(L.etatObjectif.l0, 21, 'L0 : de (52, 52) à (73, 52), premier pas hors du disque');
    for (let x = 53; x <= 90; x++) { const i = 52 * cl + x; if (monde.proprio[i] === 0) naitre(monde, org, i, 1); }
    assert.equal(a(monde, 10).etat, 'enCours', 'sans coupe');
    const p0 = L.etatObjectif.progres;
    assert.ok(retirer(monde, 52 * cl + 64), 'la case (64, 52) vidée');
    assert.equal(monde.proprio[52 * cl + 65], org.id, 'la branche au-delà de la coupe');
    const I = a(monde, 20);
    assert.equal(I.etat, 'enCours', `coupe en travers du couloir, cœur en (52, 52) : ${JSON.stringify(I)}`);
    assert.equal(L.etatObjectif.progres, p0, 'L se mesure entre les murs : la coupe ne change pas l\'avancement');
  }
  // (b) un anneau de cellules du joueur détachées du corps, autour de la salle, au travers du couloir (x = 60)
  {
    const { monde, org, L } = couloirSortie({ type: 'sortie', zone });
    const cl = monde.L;
    for (let x = 60; x <= 62; x++) assert.ok(naitre(monde, org, 52 * cl + x, 1), `cellule détachée (${x}, 52)`);
    const I = a(monde, 10);
    assert.equal(I.etat, 'enCours', `cellules détachées en travers du couloir : ${JSON.stringify(I)}`);
    assert.equal(L.etatObjectif.progres, 0, 'L = L0 : rien n\'a bougé');
  }
  // (c) un mur en travers du couloir : aucun chemin ; jamais une victoire, et l'issue `avant` est une défaite
  {
    const { monde, L } = couloirSortie({ type: 'sortie', zone, avant: 30 });
    monde.mur[52 * monde.L + 60] = 1;
    for (const t of [10, 20]) {
      const I = a(monde, t);
      assert.equal(I.etat, 'enCours', `chemin introuvable au tic ${t} : ${JSON.stringify(I)}`);
      assert.equal(L.etatObjectif.progres, 0, 'sans chemin, aucun avancement');
    }
    const I = a(monde, 30);
    assert.deepEqual([I.etat, I.cause], ['perdu', 'objectifManque'], 'au tic avant, toujours dedans : perdu');
  }
  // (d) de part et d'autre d'une unité : d² = rayon² est dedans, d² > rayon² est dehors
  {
    const { monde } = couloirSortie({ type: 'sortie', zone: { cx: 52, cy: 47, rayon: 5 } });
    assert.equal(a(monde, 10).etat, 'enCours', 'd² = 25 = rayon² : dedans');
  }
  {
    const { monde } = couloirSortie({ type: 'sortie', zone: { cx: 52, cy: 47, rayon: 4 } });
    assert.equal(a(monde, 10).etat, 'gagne', 'd² = 25 > 16 : dehors');
  }
});

// Suite de l'essai précédent (contre-épreuve de L1, D1) : l'avancement de `sortie`, 1 − L/L0, se mesure entre les murs. Le
// cœur de départ posé dans le couloir, en (62, 52) (état fabriqué) : L = 11 (premier pas dehors en (73, 52)), L0 = 21 ;
// une case vidée devant lui, en (64, 52), la branche au-delà restant au joueur, ne change ni L ni l'avancement (un parcours
// que les cases d'un organisme barrent rendrait « aucun chemin », et un avancement nul).
test('J3-62 (1) : l\'avancement de sortie se mesure entre les murs : une case vidée devant le cœur, la branche au-delà au joueur, ne le change pas', () => {
  const { monde, org, L } = couloirSortie({ type: 'sortie', zone: { cx: 52, cy: 52, rayon: 20 } });
  const cl = monde.L, H = COEUR.coeurDeDepart(org);
  for (let x = 53; x <= 90; x++) { const i = 52 * cl + x; if (monde.proprio[i] === 0) naitre(monde, org, i, 1); }
  monde.tissu[H.cellule] = 0; H.cellule = 52 * cl + 62; monde.tissu[H.cellule] = 1;
  assert.equal(a(monde, 10).etat, 'enCours');
  const attendu = Math.floor(1000 * (1 - 11 / 21));
  assert.equal(L.etatObjectif.progres, attendu, 'L = 11 pour L0 = 21');
  assert.ok(retirer(monde, 52 * cl + 64), 'la case (64, 52) vidée');
  assert.equal(a(monde, 20).etat, 'enCours');
  assert.equal(L.etatObjectif.progres, attendu, 'la coupe devant le cœur ne change pas L');
});

test('J3-62 (1, 5) : rive tient au seuil (± 1 cellule) et remet son compteur à 0 dès qu\'une évaluation manque', () => {
  const zone = { x0: 40, y0: 40, x1: 51, y1: 64 };
  const dans = (monde, i) => { const x = i % monde.L, y = (i / monde.L) | 0; return x >= zone.x0 && x <= zone.x1 && y >= zone.y0 && y <= zone.y1; };
  {
    const { monde, org, L } = lieu({ type: 'rive', zone, cellules: 1, duree: 30 });
    const n = corpsCompte(monde, org).filter(i => dans(monde, i)).length;
    assert.ok(n > 2, `des cellules dans la zone (${n})`);
    L.objectif.cellules = n + 1;
    a(monde, 10); a(monde, 20); a(monde, 30); a(monde, 40);
    assert.equal(L.issue.etat, 'enCours', `${n} cellules pour ${n + 1} : jamais tenu`);
    assert.equal(L.etatObjectif.tenus, 0);
    L.objectif.cellules = n;
    a(monde, 50); a(monde, 60); a(monde, 70);
    assert.equal(L.etatObjectif.tenus, 20, 'tenu aux tics 50, 60, 70 : 20 tics de suite');
    assert.equal(L.issue.etat, 'enCours');
    // une évaluation manque (une cellule de la zone meurt), puis la zone tient de nouveau
    const i = corpsCompte(monde, org).find(j => dans(monde, j) && org.etat.coeurs.every(H => H.cellule !== j));
    retirer(monde, i);
    a(monde, 80);
    assert.equal(L.etatObjectif.tenus, 0, 'une évaluation manque : le compteur revient à 0');
    L.objectif.cellules = n - 1;
    a(monde, 90); a(monde, 100);
    assert.equal(L.etatObjectif.tenus, 10);
    assert.equal(L.issue.etat, 'enCours', 'sans remise à 0, 50 tics auraient gagné');
    const g = goal(monde);
    assert.ok(g.avancement >= 0 && g.avancement <= 0.999 && g.id === 8);
    a(monde, 110); a(monde, 120);
    assert.equal(L.issue.etat, 'gagne', 'tenu 30 tics de suite (tics 90 à 120)');
  }
});

// un couloir pour `poles` : une maille de 70 × 21, un cœur en (5, 10), un couloir d'une cellule de large jusqu'au disque
// d'un gisement de rayon 2 centré en (gx, 10), que le corps recouvre ; toutes les arêtes du corps à D = 100
function couloir(gx, { exclus = [], dTrou = null } = {}) {
  const monde = creerMonde({ largeur: 70, hauteur: 21, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const L = monde.L;
  for (let x = 0; x < L; x++) { monde.mur[x] = 1; monde.mur[20 * L + x] = 1; }
  for (let y = 0; y < 21; y++) { monde.mur[y * L] = 1; monde.mur[y * L + L - 1] = 1; }
  poserGisement(monde, { k: 0, x: gx, y: 10, rayon: 2, quantite: 50, richesse: 1.5, odorat: 0 });
  const org = creerCorps(monde, { nom: 'joueur', joueur: true });
  for (let x = 5; x <= gx; x++) naitre(monde, org, 10 * L + x, 1);
  for (let y = 8; y <= 12; y++) for (let x = gx - 2; x <= gx + 2; x++) if ((x - gx) ** 2 + (y - 10) ** 2 <= 4) naitre(monde, org, y * L + x, 1);
  COEUR.placerCoeur(monde, org, 10 * L + 5);
  for (let q = 0; q < org.n; q++) for (let d = 0; d < 8; d++) monde.D[arete(monde, org.liste[q], d)] = 100;
  if (dTrou !== null) for (let d = 0; d < 8; d++) monde.D[arete(monde, 10 * L + 20, d)] = dTrou;
  installerLieu(monde, { nom: 'couloir', fin: -1, objectif: { type: 'poles', n: 1, rayon: 40, dCalibre: 100, duree: 20, exclus } });
  return { monde, org, L: monde.etat.lieu };
}

test('J3-62 (5, 6) : poles refuse un chemin de 41 pas, une arête à D = 99, un gisement exclu ; son compteur revient à 0 quand une évaluation manque', () => {
  // chemin de 40 pas : (5, 10) → (45, 10), bord du disque du gisement centré en (47, 10)
  {
    const { monde, L } = couloir(47);
    a(monde, 10); a(monde, 20);
    assert.equal(L.etatObjectif.tenus, 10, '40 pas : le pôle compte');
    a(monde, 30);
    assert.equal(L.issue.etat, 'gagne', 'tenu 20 tics de suite');
  }
  {
    const { monde, L } = couloir(48);
    a(monde, 10); a(monde, 20); a(monde, 30);
    assert.deepEqual([L.issue.etat, L.etatObjectif.tenus], ['enCours', 0], '41 pas : refusé');
  }
  {
    const { monde, L } = couloir(47, { dTrou: 99 });
    a(monde, 10); a(monde, 20); a(monde, 30);
    assert.deepEqual([L.issue.etat, L.etatObjectif.tenus], ['enCours', 0], 'une arête à D = 99 : refusé');
  }
  {
    const { monde, L } = couloir(47, { exclus: [0] });
    a(monde, 10); a(monde, 20); a(monde, 30);
    assert.deepEqual([L.issue.etat, L.etatObjectif.tenus], ['enCours', 0], 'un gisement de exclus ne compte jamais');
  }
  {
    const { monde, L } = couloir(47);
    a(monde, 10);
    for (let d = 0; d < 8; d++) monde.D[arete(monde, 10 * monde.L + 20, d)] = 99;
    a(monde, 20);
    assert.equal(L.etatObjectif.tenus, 0, 'une évaluation manque : 0');
    for (let d = 0; d < 8; d++) monde.D[arete(monde, 10 * monde.L + 20, d)] = 100;
    a(monde, 30); a(monde, 40);
    assert.deepEqual([L.issue.etat, L.etatObjectif.tenus], ['enCours', 10], 'recommence à 0');
    assert.ok(goal(monde).avancement <= 0.999);
  }
});

test('J3-62 (7) : revenu applique le plancher', () => {
  // R(r) : l'extraction sur les gisements de la ronde r, S et P, par pouls (30 pouls par ronde)
  const jouer = (R2, R5) => {
    const { monde, org, L } = lieu({ type: 'revenu', rondeRef: 2, ronde: 5, part1000: 600, plancher10: 40 });
    const cu = org.etat.cumul.extraitGisement, R = [0, 1, R2, 1, 1, R5];
    a(monde, 0);
    let total = 0;
    for (let r = 1; r <= 5; r++) {
      total += 30 * R[r]; cu[0] = total / 2; cu[1] = total / 2;
      a(monde, 1800 * r);
      if (r < 5) assert.equal(L.issue.etat, 'enCours', `ronde ${r}`);
      assert.ok(goal(monde).avancement <= 0.999 || L.issue.etat !== 'enCours');
    }
    return L.issue;
  };
  // R(2) = 1 : le plancher (4) l'emporte ; seuil 0,6 × 4 = 2,4
  assert.deepEqual([jouer(1, 2.4).etat], ['gagne'], 'R(5) = 2,4 ≥ 0,6 × max(1 ; 4)');
  const p = jouer(1, 2.3);
  assert.deepEqual([p.etat, p.cause], ['perdu', 'revenuEffondre'], 'R(5) = 2,3 < 2,4 : le plancher compte');
  // R(2) = 10 : seuil 6
  assert.equal(jouer(10, 6).etat, 'gagne');
  assert.equal(jouer(10, 5.9).cause, 'revenuEffondre');
});

test('J3-62 (1, 8) : sain perd à la première évaluation où ι ≥ 0,5 au cœur de départ ; tenu au tic a, le stock décide', () => {
  const base = { type: 'sain', iota1000: 500, k: 1, quantite: 1, a: 100 };
  {
    const { monde, org, L } = lieu(base);
    monde.iota = new Float32Array(monde.N);   // (le champ du Phage de la partie 2, fabriqué ici)
    const c = COEUR.coeurDeDepart(org).cellule;
    L.objectif.quantite = Math.floor(stockCompte(monde, org, 1));
    monde.iota[c] = 0.499;
    assert.equal(a(monde, 10).etat, 'enCours', 'ι = 0,499 : sain');
    monde.iota[c] = 0.5;
    const I = a(monde, 20);
    assert.deepEqual([I.etat, I.cause], ['perdu', 'fievreAuCoeur'], 'ι = 0,5 au cœur : perdu');
  }
  // le cœur de départ est lu par son drapeau (org.etatJ2.coeurDepart), jamais comme coeurs[0] (mutation (b) de J3-62,
  // survivante à 98a4651 sous tools/sondes/mutations-l1.mjs : essai renforcé, rien d'ôté) : un second cœur fabriqué au
  // rang 1, cœur de départ ; ι haut sous coeurs[0] ne compte pas, ι ≥ 0,5 sous le rang 1 perd ; drapeau à −1 (mort)
  // avec coeurs[0] vivant : coeurDepartMort
  {
    const { monde, org, L } = lieu(base);
    monde.iota = new Float32Array(monde.N);
    L.objectif.quantite = Math.floor(stockCompte(monde, org, 1));
    const H0 = org.etat.coeurs[0], c1 = H0.cellule + 1;
    assert.equal(monde.proprio[c1], org.id, 'la voisine est du corps');
    org.etat.coeurs.push({ ...structuredClone(H0), cellule: c1 });
    org.etatJ2.coeurDepart = 1;
    assert.equal(COEUR.coeurDeDepart(org).cellule, c1);
    monde.iota[H0.cellule] = 0.9;
    assert.equal(a(monde, 10).etat, 'enCours', 'ι = 0,9 sous coeurs[0], qui n\'est pas le cœur de départ : sain');
    monde.iota[c1] = 0.5;
    assert.deepEqual([a(monde, 20).etat, monde.etat.lieu.issue.cause], ['perdu', 'fievreAuCoeur'], 'ι = 0,5 au cœur de départ (rang 1)');
  }
  {
    const { monde, org, L } = lieu(base);
    monde.iota = new Float32Array(monde.N);
    L.objectif.quantite = Math.floor(stockCompte(monde, org, 1));
    org.etatJ2.coeurDepart = -1;
    assert.ok(org.etat.coeurs.length > 0 && org.etat.coeurs[0].cellule >= 0, 'coeurs[0] vivant');
    const I = a(monde, 10);
    assert.deepEqual([I.etat, I.cause], ['perdu', 'coeurDepartMort'], 'drapeau à −1 : le cœur de départ est mort');
  }
  for (const [dq, etat] of [[0, 'gagne'], [1, 'perdu']]) {
    const { monde, org, L } = lieu(base);
    L.objectif.quantite = Math.floor(stockCompte(monde, org, 1)) + dq;
    a(monde, 50);
    assert.ok(goal(monde).avancement <= 0.999);
    assert.equal(a(monde, 100).etat, etat, `stock au tic a, quantité + ${dq}`);
  }
});

// Décision 89 (j) du cahier du J3 (mineur n1 de la seconde contre-épreuve de L1, contre-l1-b.md : « diagonale fermée par
// un mur de coin ignorée dans longueurSortie », 0 échec sur 10) : longueurSortie suit les pas que seul un mur ferme, et une
// diagonale est fermée si l'une de ses deux cellules de coin est un mur (comme ouverte() pour les murs, comme le « BFS sur
// la grille, 8 voisines, diagonale fermée » du Dédale). Le cœur de départ posé en (58, 52), au bout de la salle (état
// fabriqué) : L = 15 dans le couloir droit (premier pas dehors en (73, 52)), L0 = 21.
//   (a) un mur en (61, 52), la case (61, 51) ouverte : le seul passage est une diagonale dont les deux cellules de coin
//       sont des murs, de (60, 52) à (61, 51) puis à (62, 52) ; aucun chemin : l'avancement reste 0, jamais gagné ;
//   (b) un mur en (61, 52), les cases (60, 51), (61, 51) et (62, 51) ouvertes : chaque diagonale autour de (61, 52) n'a
//       qu'une cellule de coin murée et reste fermée ; le chemin passe par (60, 51), (61, 51), (62, 51) : L = 17.
// Mutation qui doit faire échouer l'essai : la condition des cellules de coin ôtée de longueurSortie (le chemin passerait
// en diagonale : L = 15 dans les deux cas).
test('J3-62 (1), décision 89 (j) : longueurSortie ferme une diagonale dont une cellule de coin est un mur (aucun chemin par deux coins murés ; un détour de 2 pas par un seul)', () => {
  const zone = { cx: 52, cy: 52, rayon: 20 };
  const poser = () => {
    const { monde, org, L } = couloirSortie({ type: 'sortie', zone });
    const cl = monde.L, H = COEUR.coeurDeDepart(org);
    assert.equal(L.etatObjectif.l0, 21);
    for (let x = 53; x <= 58; x++) { const i = 52 * cl + x; if (monde.proprio[i] === 0) naitre(monde, org, i, 1); }
    monde.tissu[H.cellule] = 0; H.cellule = 52 * cl + 58; monde.tissu[H.cellule] = 1;
    assert.equal(a(monde, 10).etat, 'enCours');
    assert.equal(L.etatObjectif.progres, Math.floor(1000 * (1 - 15 / 21)), 'couloir droit : L = 15');
    return { monde, L, cl };
  };
  {
    const { monde, L, cl } = poser();
    monde.mur[52 * cl + 61] = 1; monde.mur[51 * cl + 61] = 0;
    assert.equal(monde.mur[51 * cl + 60] | monde.mur[51 * cl + 62], 1, 'les cellules de coin (60, 51) et (62, 51) sont des murs');
    for (const t of [20, 30]) {
      const I = a(monde, t);
      assert.equal(I.etat, 'enCours', `diagonale entre deux coins murés, tic ${t} : ${JSON.stringify(I)}`);
      assert.equal(L.etatObjectif.progres, 0, 'aucun chemin vers le dehors : aucun avancement');
    }
  }
  {
    const { monde, L, cl } = poser();
    monde.mur[52 * cl + 61] = 1; monde.mur[51 * cl + 60] = 0; monde.mur[51 * cl + 61] = 0; monde.mur[51 * cl + 62] = 0;
    const I = a(monde, 20);
    assert.equal(I.etat, 'enCours');
    assert.equal(L.etatObjectif.progres, Math.floor(1000 * (1 - 17 / 21)), 'un seul coin muré ferme la diagonale : L = 17, par (60, 51), (61, 51), (62, 51)');
  }
});
