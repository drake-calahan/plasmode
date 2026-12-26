// Cahier du jalon 2, § 3.10.1 et J2-01 (a à f) : le contact entre deux organismes de souches différentes. Demande γ dans
// le seul système de S (diag += γ, rhs += γ·φM), consommation κ = γ·max(0 ; φ* − φM) brûlée (Entretien de l'attaquante)
// et mise au livre ; au tic ≡ 1, forces sur l'état figé (F = livre/(10·dt), f_ij = F/k, N = Σ f − F, tenue
// R = r0·m·paroi·(0,5 + s), moitié en diastole), perte Δm = min(m ; kC·max(0 ; N − R)), puis transferts au prorata de
// f_ij (moitié à la réserve de l'attaquante, moitié au sol « combat »), morts sans refuge, livre remis à zéro. Naissance
// disputée à 1e-12 près ; « tombe dans N pouls » (champ 21) ; souche touchée après 6 pas de contact de suite et
// contactNoue au premier contact de la paire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, creerMonde, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { bourgeonner } from '../src/logique/croissance.js';
import { matiereOrganisme } from '../src/logique/bilan.js';
import { sceneContact, MIROIR_FIXE } from '../src/logique/scenes.js';
import * as Scenes from '../src/logique/scenes.js';
import { BORNES } from '../src/logique/parametres.js';
import { CONTACT, etapeContacts, REGLAGE_CONTACT, CALME_FIGE, releverEpisodes, creerSuiviEpisodes, suivreEpisodes, cloreSuivi } from '../src/logique/contact.js';
import { poserMorsure, leverEpingle } from '../src/logique/intention.js';

const W = 60, H = 20;
const voisines = (monde, i) => { const r = []; for (let d = 0; d < 8; d++) r.push(i + monde.voisin[d]); return r; };
/** Les deux corps se touchent-ils (une cellule de 1 a une voisine de 2) ? */
function touche(monde, org) {
  for (let a = 0; a < org.n; a++) for (const j of voisines(monde, org.liste[a])) if (monde.proprio[j] === 2) return true;
  return false;
}
/** Les cumuls du contact de l'organisme, nutriment 0 : brûlé, reçu, cédé, laissé au sol. */
const cx = org => org.etatJ2.contact;
/** Somme des lignes du bilan d'un organisme (nutriment 0), écart du transport et échanges du contact compris. */
function lignes(org) {
  const cu = org.etat.cumul, c = cx(org);
  return cu.extrait[0] - cu.entretien[0] - cu.pompe[0] - cu.pertes[0] - cu.faim[0] - cu.perissable[0] - cu.tropPlein[0] - cu.gaspille[0]
    - cu.detritus[0] - cu.depense[0] + org.etat.bilan.ecart[0] + c.recu[0] - c.cede[0];
}
/** L'écart à la symétrie miroir x ↔ 59 − x (organismes 1 ↔ 2) : propriétaire, m, φ, réserves, chantiers, D, champ 21. */
function asymetrie(monde) {
  let pire = 0;
  const L = monde.L, D = monde.D;
  // arête k (0 E, 1 S, 2 SE, 3 SO) de (x, y) ↔ arête de l'image : E de (58 − x, y), S de (59 − x, y), SO et SE de (59 − x, y)
  const image = (x, y, k) => k === 0 ? 4 * (y * L + 58 - x) : k === 1 ? 4 * (y * L + 59 - x) + 1 : 4 * (y * L + 59 - x) + (k === 2 ? 3 : 2);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * L + x, j = y * L + 59 - x, p = monde.proprio[i], q = monde.proprio[j];
    if ((p === 0 ? 0 : 3 - p) !== q) return Infinity;
    if (monde.contactN[i] !== monde.contactN[j]) return Infinity;
    const ecart = (a, b) => Math.abs(a - b) / (1 + Math.abs(a));
    pire = Math.max(pire, ecart(monde.m[i], monde.m[j]), ecart(monde.phi[0][i], monde.phi[0][j]), ecart(monde.provision[0][i], monde.provision[0][j]),
      ecart(monde.chantier[0][i], monde.chantier[0][j]), ecart(monde.reserve[0][i], monde.reserve[0][j]));
    if (p !== 0) for (let k = 0; k < 4; k++) if (x < 59 || k === 1) {
      const e = image(x, y, k); if (e >= 0 && e < D.length) pire = Math.max(pire, ecart(D[4 * i + k], D[e]));
    }
  }
  return pire;
}

test('J2-01 : les constantes du contact sont celles du cahier (γ, γM, φM, r0, kC)', () => {
  assert.deepEqual({ ...CONTACT }, { gamma: 0.25, gammaM: 2, phiM: 0.3, r0: 1, kC: 0.1 });
});

/**
 * Un état miroir (x ↔ 33 − x) à deux organismes, acte I, sur 34 × 15 : l'organisme 1 à l'ouest (x 9..16), le 2 son image
 * (cellules créées dans l'ordre miroir) ; leurs fronts se touchent entre x = 16 et x = 17 sur y de 5 à 9 seulement (les
 * cellules de front des lignes 3, 4, 10 et 11 manquent), cœurs en (11, 7) et (22, 7). Livre posé sur les cellules du front
 * (F de 1,5 à 1,9 S/s), biomasse du front 0,2 (tenue 0,1 à s = 0) ; (16, 6) et (17, 6) maigres (0,09) : elles meurent au pas.
 */
function miroirContact() {
  const monde = creerMonde({ largeur: 34, hauteur: 15, graine: 4 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const L = monde.L, a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  // (une souche étrangère sans règle propre, comme l'option miroir de la scène : depuis la fusion du lot R, un organisme
  // non joueur naît de la souche 1, et deux organismes de même souche ne se touchent pas ; second passage du lot 0a)
  b.etatJ2.souche = 3;
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 16; x++) {
    if (x === 16 && (y < 5 || y > 9)) continue;
    const v = 1 + 0.05 * x + 0.03 * y;
    for (const [org, xx] of [[a, x], [b, 33 - x]]) {
      const i = y * L + xx; naitre(monde, org, i, x === 16 ? (y === 6 ? 0.09 : 0.2) : v);
      monde.phi[0][i] = 0.6 + 0.02 * x; monde.provision[0][i] = 0.3 * v;
      if (x === 16) org.livre[i] = 1 + 0.1 * y;
    }
  }
  placerCoeur(monde, a, 7 * L + 11); placerCoeur(monde, b, 7 * L + 22);
  return { monde, orgs: [a, b] };
}
/** L'écart à la symétrie x ↔ 33 − x (34 × 15) : propriétaire, m, φ, réserves, sol, champ 21. */
function asymetrie34(monde) {
  let pire = 0;
  const L = monde.L, ecart = (u, v) => Math.abs(u - v) / (1 + Math.abs(u));
  for (let y = 0; y < monde.H; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x, j = y * L + 33 - x, p = monde.proprio[i], q = monde.proprio[j];
    if ((p === 0 ? 0 : 3 - p) !== q || monde.contactN[i] !== monde.contactN[j]) return Infinity;
    pire = Math.max(pire, ecart(monde.m[i], monde.m[j]), ecart(monde.phi[0][i], monde.phi[0][j]), ecart(monde.provision[0][i], monde.provision[0][j]),
      ecart(monde.reserve[0][i], monde.reserve[0][j]), ecart(monde.contactPression[i], monde.contactPression[j]));
  }
  return pire;
}

test('J2-01 a : depuis un état miroir d\'un tic ≡ 0 où les corps se touchent, un tic de contact rend un état miroir à 1e-9', () => {
  // la scène contact, option miroir : jusqu'au premier tic ≡ 0 d'après le premier contact, puis le tic de contact
  const { monde, orgs } = sceneContact({ miroir: true });
  while (!(touche(monde, orgs[0]) && monde.tic % 10 === 1)) { avancer(monde); assert.ok(monde.tic < 1200, 'les corps se touchent avant 1 200 tics'); }
  assert.ok(asymetrie(monde) <= 1e-9, `état de départ miroir (${asymetrie(monde)})`);
  const livre0 = orgs[0].livre.reduce((s, v) => s + v, 0);
  assert.ok(livre0 > 0, 'les cellules au contact ont mis de la demande au livre');
  avancer(monde);   // le tic ≡ 1 : forces, transferts, morts
  assert.ok(monde.contactN.some(v => v !== 0), 'le champ 21 marque les cellules au contact');
  assert.ok(asymetrie(monde) <= 1e-9, `état d'après miroir à 1e-9 (${asymetrie(monde)})`);
  assert.ok(orgs[0].livre.every(v => v === 0) && orgs[1].livre.every(v => v === 0), 'livre remis à zéro');
  // (dans la scène, les fronts miroir se mordent également : N_j = 0 à chaque cellule au contact, aucun transfert ; le cas
  // fabriqué ci-dessous a des transferts et des morts, et le partage des mortes entre leurs voisines)
  const s = miroirContact(), [a, b] = s.orgs;
  assert.ok(asymetrie34(s.monde) <= 1e-12, 'état fabriqué miroir');
  const mortes0 = a.etat.mortes;
  etapeContacts(s.monde);
  assert.ok(a.etatJ2.contact.cede[0] > 0 && b.etatJ2.contact.recu[0] > 0, 'le pas a transféré');
  assert.equal(a.etat.mortes - mortes0, b.etat.mortes - mortes0, 'autant de mortes de chaque côté');
  assert.ok(a.etatJ2.contact.mortes > 0, 'des cellules sont mortes au contact');
  assert.ok(asymetrie34(s.monde) <= 1e-9, `état d'après miroir à 1e-9 (${asymetrie34(s.monde)})`);
});

test('J2-01 b : matière exacte à 1e-12 à chaque tic d\'un contact, avec le brûlé, les parts en réserve et la moitié au sol ; chaque organisme rend ses lignes', () => {
  const { monde, orgs } = sceneContact({ graine: 1 });
  const M0 = matiere(monde, 0);
  const base = orgs.map(o => { matiereOrganisme(monde, o); return o.etat.bilan.matiere[0] - lignes(o); });
  let pas = 0;
  for (let t = 0; t < 1200; t++) {
    avancer(monde);
    const e = Math.abs(matiere(monde, 0) - M0) / M0;
    assert.ok(e <= 1e-12, `tic ${monde.tic} : matière ${e}`);
    orgs.forEach((o, a) => {
      matiereOrganisme(monde, o);
      const r = Math.abs(o.etat.bilan.matiere[0] - lignes(o) - base[a]) / Math.max(1, o.etat.bilan.matiere[0]);
      assert.ok(r <= 1e-12, `tic ${monde.tic}, org ${o.id} : lignes ${r}`);
    });
    // la moitié au sol égale la somme des parts reçues ; ce qui est cédé est leur somme
    const recu = cx(orgs[0]).recu[0] + cx(orgs[1]).recu[0], sol = cx(orgs[0]).sol[0] + cx(orgs[1]).sol[0];
    const cede = cx(orgs[0]).cede[0] + cx(orgs[1]).cede[0];
    assert.ok(Math.abs(recu - sol) <= 1e-12 * (1 + recu), `tic ${monde.tic} : reçu ${recu}, sol ${sol}`);
    assert.ok(Math.abs(cede - recu - sol) <= 1e-12 * (1 + cede), `tic ${monde.tic} : cédé ${cede}`);
    if (monde.tic % 10 === 2 && cede > 0) pas++;
  }
  assert.ok(pas > 10, `des pas de contact ont transféré (${pas})`);
  assert.ok(orgs.every(o => cx(o).brule[0] > 0), 'chaque attaquante a brûlé de la demande');
  assert.ok(orgs.every(o => cx(o).recu[0] > 0), 'chaque organisme a reçu une part en réserve');
  assert.ok(orgs.every(o => o.etat.cumul.entretien[0] >= cx(o).brule[0]), 'le brûlé du contact est dans l\'Entretien');
});

/** Cellules de `org` mortes au pas de contact (étape contacts), relevées par pas ; `filtre(i)` : celles qui comptent. */
function suivrePertes(monde, org, filtre = () => true) {
  const x = monde.etapes.find(s => s.nom === 'contacts'), f = x.fonction, pertes = [];
  x.fonction = m => {
    const avant = []; for (let a = 0; a < org.n; a++) if (filtre(org.liste[a])) avant.push(org.liste[a]);
    f(m);
    pertes.push({ tic: m.tic, n: avant.filter(i => m.proprio[i] !== org.id).length });
  };
  return pertes;
}

test('J2-01 c : une veine de D ≥ 0,25·Dmax sous Morsure contre un bord capillaire : le bord perd au moins 1 cellule par pouls en moyenne sur 10 pouls', () => {
  const D = 0.25 * 3600;
  // (décision 43 : la veine « imposée » est tenue à D pendant l'essai, option de scène déclarée)
  // (décision 63, montage de scène déclaré : l'attaquante, ici l'organisme 2 qui porte la veine, appelle au-delà du front,
  // dans la barre de la défenseuse, en (14, 10), pour ne jamais atteindre son Appel avant la percée ; l'essai d'avant
  // gardait l'Appel du cahier, (30, 10), atteint dès le premier contact, après quoi rien ne poussait la veine au front ;
  // nom et seuil inchangés)
  // (décision 68, montage de scène déclaré : la scène se joue dans un couloir de murs, option couloir, où la défenseuse,
  // l'organisme 1, garde un Appel renouvelé au-delà de son front, et la veine tenue suit le corps 2 jusqu'à son front,
  // option veineFront : un front sur veine, comme le critère le dit ; l'essai d'avant, sceneContact({ graine: 1, veine: D,
  // tenirVeine: true, morsure: [0, 1], attaque: 2 }), laissait la veine à x ≥ 35, à 5 cellules derrière le front, et
  // l'organisme 2 contournait le bord par le sol libre ; nom et seuil inchangés)
  const { monde, orgs } = sceneContact({ graine: 1, veine: D, tenirVeine: true, veineFront: true, morsure: [0, 1], attaque: 2, couloir: true });
  assert.equal(orgs[1].P.Dmax, 3600);
  const pertes = suivrePertes(monde, orgs[0]);
  while (!touche(monde, orgs[0])) { avancer(monde); assert.ok(monde.tic < 1200, 'contact avant 1 200 tics'); }
  const t0 = monde.tic;
  while (monde.tic < t0 + 600) avancer(monde);
  const n = pertes.filter(p => p.tic >= t0).reduce((s, p) => s + p.n, 0);
  assert.ok(n >= 10, `le bord capillaire a perdu ${n} cellules en 10 pouls`);
});

test('J2-01 d : capillaire sous Morsure contre une veine de classe tronc (100 ≤ D < 900) : le tronc ne perd aucune cellule en 20 pouls', () => {
  // (correction après la contre-épreuve du lot corps, défaut 3 : la veine imposée est tenue à D = 400 pendant l'essai,
  // option tenirVeine déclarée de la décision 43, pour rester de classe tronc les 20 pouls ; et l'essai exige au moins un
  // tic où une cellule de la veine est au contact (champ 21 non nul), sans quoi « le tronc ne perd aucune cellule » ne dit
  // rien de la tenue : l'essai d'avant, sans ces deux conditions, restait vert sous la mutation « tenue nulle », R = 0)
  // (décision 63, montage de scène déclaré : l'attaquante, l'organisme 1, appelle au-delà du front, dans la barre de la
  // défenseuse, en (45, 10), au lieu de (29, 10), atteint dès le premier contact ; nom et seuil inchangés)
  // (décision 68, montage de scène déclaré : couloir de murs, option couloir, où la défenseuse, l'organisme 2, garde un
  // Appel renouvelé au-delà de son front ; et la veine imposée est posée jusqu'à la colonne du premier contact : tenue sur
  // la ligne y = 10 du corps 2 jusqu'à son front, option veineFront ; l'essai d'avant, sceneContact({ graine: 1, veine: 400,
  // tenirVeine: true, morsure: [1, 0], attaque: 1 }), tenait la veine de x = 35 à 54, et le front s'arrêtait entre x = 31
  // et 34 sans jamais la toucher ; nom et seuil inchangés)
  const { monde, orgs } = sceneContact({ graine: 1, veine: 400, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
  // (décision 55 du cahier : J2-01 d compte les seules cellules de la veine imposée, celles de la ligne y = 10 que relient
  // les arêtes vers l'est posées à D ; décision 68 : de la colonne du premier contact, xV (le front du corps 2 sur y = 10
  // au premier contact), à x = 54 ; l'essai d'avant comptait x de 35 à 54)
  const L = monde.L; let xV = 35;
  const veine = i => ((i / L) | 0) === 10 && i % L >= xV && i % L <= 54;
  const pertes = suivrePertes(monde, orgs[1], veine);
  const cede = () => cx(orgs[1]).cede[0];
  const veineAuContact = () => { for (let x = xV; x <= 54; x++) { const i = 10 * L + x; if (monde.proprio[i] === 2 && monde.contactN[i] > 0) return true; } return false; };
  while (!touche(monde, orgs[0])) { avancer(monde); assert.ok(monde.tic < 1200, 'contact avant 1 200 tics'); }
  const t0 = monde.tic;
  xV = frontDefense(monde, 2);
  assert.ok(xV < 35, `le front du corps 2 au premier contact (x = ${xV})`);
  for (let x = xV; x < 53; x++) assert.equal(monde.D[4 * (10 * L + x)], 400, `la veine imposée est posée jusqu'à la colonne du premier contact : arête (${x}, 10)`);
  let auContact = 0;
  while (monde.tic < t0 + 1200) { avancer(monde); if (veineAuContact()) auContact++; }
  assert.ok(cx(orgs[0]).brule[0] > 0, 'le capillaire a mordu');
  assert.ok(auContact >= 1, `la veine imposée a été au contact pendant ${auContact} tics sur 1 200`);
  const n = pertes.filter(p => p.tic >= t0).reduce((s, p) => s + p.n, 0);
  assert.equal(n, 0, `le tronc a perdu ${n} cellules (cédé ${cede()})`);
  // (décision 72, défaut 21 : J2-01 d se juge à l'échelle adoptée, et la mutation R = 0 y reste non prise ; d'où ce
  // témoin, seuil neuf adopté par la décision : la même scène sans veine imposée, bord capillaire contre bord capillaire ;
  // les cellules du corps 2 sur la même ligne y = 10, de son front au premier contact à x = 54, perdent au moins une
  // cellule en 20 pouls. Sans lui, « le tronc ne perd aucune cellule » pourrait tenir parce que la morsure ne tue rien.)
  const t = sceneContact({ graine: 1, morsure: [1, 0], attaque: 1, couloir: true });
  let xT = Infinity;
  const ligneT = i => ((i / L) | 0) === 10 && i % L >= xT && i % L <= 54;
  const pertesT = suivrePertes(t.monde, t.orgs[1], ligneT);
  while (!touche(t.monde, t.orgs[0])) { avancer(t.monde); t.monde.evenements.length = 0; assert.ok(t.monde.tic < 1200, 'témoin : contact avant 1 200 tics'); }
  const t0T = t.monde.tic;
  xT = frontDefense(t.monde, 2);
  while (t.monde.tic < t0T + 1200) { avancer(t.monde); t.monde.evenements.length = 0; }
  const nT = pertesT.filter(p => p.tic > t0T).reduce((s, p) => s + p.n, 0);
  assert.ok(nT >= 1, `témoin sans veine : le bord capillaire de la défenseuse (y = 10, x de ${xT} à 54) a perdu ${nT} cellules en 20 pouls`);
});

test('J2-01 d (décision 77 a) : assertion différentielle de la tenue — la même scène rejouée avec r0 = 0 fait perdre à la veine au contact strictement plus de matière qu\'au point adopté', () => {
  // la veine imposée de J2-01 d (y = 10, du front du corps 2 au premier contact à x = 54) ; sa matière perdue en 20 pouls
  // après le premier contact : Σ m de ses cellules au premier contact, moins Σ m de celles qui sont encore au corps 2
  const perte = r0 => {
    const sauve = REGLAGE_CONTACT.r0; REGLAGE_CONTACT.r0 = r0;
    try {
      const { monde, orgs } = sceneContact({ graine: 1, veine: 400, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
      const L = monde.L;
      while (!touche(monde, orgs[0])) { avancer(monde); monde.evenements.length = 0; assert.ok(monde.tic < 1200, 'contact avant 1 200 tics'); }
      const t0 = monde.tic, xV = frontDefense(monde, 2), cellules = [];
      for (let x = xV; x <= 54; x++) { const i = 10 * L + x; if (monde.proprio[i] === 2) cellules.push(i); }
      const m0 = cellules.reduce((s, i) => s + monde.m[i], 0);
      while (monde.tic < t0 + 1200) { avancer(monde); monde.evenements.length = 0; }
      const m1 = cellules.reduce((s, i) => s + (monde.proprio[i] === 2 ? monde.m[i] : 0), 0);
      return m0 - m1;
    } finally { REGLAGE_CONTACT.r0 = sauve; }
  };
  const adopte = perte(REGLAGE_CONTACT.r0), sansTenue = perte(0);
  assert.ok(sansTenue > adopte, `r0 = 0 : ${sansTenue} perdus ; point adopté (r0 = ${REGLAGE_CONTACT.r0}) : ${adopte} perdus`);
});

/** Petit monde (acte I) à deux organismes : deux pointes, l'une de chaque, demandent la même cellule libre (10, 5). */
function disputee(c1, c2) {
  const monde = creerMonde({ largeur: 21, hauteur: 11, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const L = monde.L, a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  for (let y = 3; y <= 7; y++) for (let x = 4; x <= 9; x++) { naitre(monde, a, y * L + x, 1); naitre(monde, b, y * L + 20 - x, 1); }
  placerCoeur(monde, a, 5 * L + 5); placerCoeur(monde, b, 5 * L + 15);
  const prix = a.P.composition[0] * a.P.mNeuve;
  const pointe = (i, d, c) => { monde.front[i] = 1; monde.bdir[i] = d; monde.ne[i] = -1; monde.chantier[0][i] = c * prix; };
  pointe(5 * L + 9, 0, c1); pointe(5 * L + 11, 1, c2);
  return { monde, j: 5 * L + 10, i1: 5 * L + 9, i2: 5 * L + 11, prix };
}

test('J2-01 e : naissance disputée — la cellule va au plus grand min_k chantier/comp ; à égalité (écart ≤ 1e-12), à personne, et les deux chantiers restent', () => {
  // un écart net : l'organisme au plus grand chantier gagne
  let s = disputee(1.5, 1.5 + 1e-9); bourgeonner(s.monde);
  assert.equal(s.monde.proprio[s.j], 2, 'écart de 1e-9 : l\'organisme 2 gagne');
  s = disputee(1.5 + 1e-9, 1.5); bourgeonner(s.monde);
  assert.equal(s.monde.proprio[s.j], 1, 'écart de 1e-9 : l\'organisme 1 gagne');
  // écart sous 1e-12 (Choix contre l'ordre des sommes flottantes) : à personne ; égalité exacte : à personne
  for (const [c1, c2] of [[1.5, 1.5 + 4e-13], [1.5 + 4e-13, 1.5], [1.5, 1.5]]) {
    s = disputee(c1, c2);
    const ch1 = s.monde.chantier[0][s.i1], ch2 = s.monde.chantier[0][s.i2];
    assert.ok(ch1 !== ch2 || c1 === c2);
    bourgeonner(s.monde);
    assert.equal(s.monde.proprio[s.j], 0, `chantiers ${c1} et ${c2} : la cellule reste libre`);
    assert.equal(s.monde.chantier[0][s.i1], ch1, 'le chantier de l\'organisme 1 reste'); assert.equal(s.monde.chantier[0][s.i2], ch2, 'celui du 2 aussi');
  }
});

test('J2-01 f : « tombe dans N pouls » (champ 21) vaut ceil(paroi^e·m/(6·kC·(N − R))) à chaque pas de contact ; 255 au contact sans perte ; 0 ailleurs', () => {
  // (décision 71, essai refondu : « l'affichage suit la règle : tombe dans N pouls = ceil(paroi_j·m_j/(6·kC·(N_j − R_j))) ».
  // Ancien : sceneContact({ graine: 2 }), parois égales, attendu ceil(m/(6·CONTACT.kC·(N − R))), kC la constante du cahier.
  // Nouveau : la même scène, paroi du corps 2 à 1,5 (celle de la Chitineuse, pour que la paroi se voie), attendu
  // ceil(paroi_j^e·m_j/(6·kC·(N_j − R_j))), kC et e (REGLAGE_CONTACT.paroiPerte, 1 pour la forme de la décision 71) ceux
  // du jeu, paroi_j celle de l'organisme de j avant le pas ; et des cellules qui perdent de chaque paroi.
  // Décision 74 (f) : nom changé pour la formule de la décision 71. Ancien nom : « J2-01 f : « tombe dans N pouls »
  // (champ 21) vaut ceil(m/(6·kC·(N − R))) à chaque pas de contact ; 255 au contact sans perte ; 0 ailleurs ».)
  const { monde, orgs } = sceneContact({ graine: 2, paroi: [1, 1.5] });
  const x = monde.etapes.find(s => s.nom === 'contacts'), f = x.fonction;
  let mAvant = null, pAvant = null, pas = 0, perdants = 0, tenants = 0;
  const perdantsParoi = [0, 0, 0];
  x.fonction = m => { mAvant = m.m.slice(); pAvant = m.proprio.slice(); f(m); };
  for (let t = 0; t < 1200; t++) {
    avancer(monde);
    if (monde.tic % 10 !== 2 || mAvant === null) continue;
    let auContact = 0;
    for (let i = 0; i < monde.N; i++) {
      const p = monde.proprio[i], c = monde.contactN[i];
      const Np = monde.contactPression[i], R = monde.contactTenue[i];
      // une cellule au contact : elle a une voisine d'une autre souche (elle peut être morte au pas, gardant son N)
      const etrangere = mAvant[i] > 0 && voisines(monde, i).some(j => monde.proprio[j] !== 0 && p !== 0 && monde.proprio[j] !== p);
      if (c === 0) { assert.ok(!(etrangere && p !== 0), `tic ${monde.tic}, cellule ${i} au contact sans champ 21`); continue; }
      auContact++;
      if (Np > R) {
        const paroi = monde.organismes[pAvant[i]].etatJ2.paroi;
        const attendu = Math.min(254, Math.ceil(paroi ** REGLAGE_CONTACT.paroiPerte * mAvant[i] / (6 * REGLAGE_CONTACT.kC * (Np - R))));
        assert.equal(c, attendu, `tic ${monde.tic}, cellule ${i} : N ${Np}, R ${R}, m ${mAvant[i]}, paroi ${paroi}`); perdants++; perdantsParoi[pAvant[i]]++;
      } else { assert.equal(c, 255, `tic ${monde.tic}, cellule ${i} : au contact sans perte`); tenants++; }
    }
    if (auContact > 0) pas++;
  }
  assert.ok(pas > 10 && perdants > 0 && tenants > 0, `pas ${pas}, cellules qui perdent ${perdants}, qui tiennent ${tenants}`);
  assert.ok(perdantsParoi[1] > 0 && perdantsParoi[2] > 0, `des cellules qui perdent à chaque paroi (1 : ${perdantsParoi[1]}, 1,5 : ${perdantsParoi[2]})`);
  assert.ok(REGLAGE_CONTACT.paroiPerte >= 1, 'la paroi divise la perte en jeu (décision 71)');
  void orgs;
});

test('souche touchée : 6 pas de contact de suite posent le bit de la souche (touchees) ; contactNoue est publié une fois, au premier contact de la paire', () => {
  const { monde, orgs } = sceneContact({ graine: 1 });
  const noues = [];
  let premier = -1, touchee = -1;
  for (let t = 0; t < 1200; t++) {
    avancer(monde);
    for (const e of monde.evenements) if (e.type === 'contactNoue') noues.push(e);
    monde.evenements.length = 0;
    if (premier < 0 && monde.tic % 10 === 2 && orgs[0].pasContactSuite[1] > 0) premier = monde.tic - 1;
    if (touchee < 0 && (orgs[0].etatJ2.touchees & (1 << 2)) !== 0) touchee = monde.tic - 1;
  }
  assert.equal(noues.length, 1, 'contactNoue publié une fois');
  assert.deepEqual([noues[0].org, noues[0].autre, noues[0].tic], [1, 2, premier]);
  assert.ok(touchee >= premier + 50 && touchee <= premier + 1200, `souche touchée au tic ${touchee} (premier contact ${premier})`);
  assert.ok((orgs[1].etatJ2.touchees & (1 << 1)) !== 0, 'l\'organisme 2 a touché la souche 1');
  assert.equal(orgs[0].etatJ2.touchees & (1 << 1), 0, 'pas sa propre souche');
});

/**
 * Reprise au milieu d'un contact (contre-épreuve du lot 0a, défaut 5 ; § 8, déterminisme : tout état neuf déclaré). Scène
 * contact (graine 1, Morsure du corps 2) : la paire est nouée, puis l'instantané est pris à un tic ≡ 5 (mod 10), entre deux
 * pas de contact, livre plein ; il passe par JSON et se restaure dans une scène neuve d'une autre graine. Les deux suites
 * rendent la même empreinte à chaque tic et les mêmes événements (dont aucun contactNoue republié), sur 600 tics qui
 * comptent des pas de contact avec transfert. Preuve par mutation (rapport du lot) : les paires nouées rangées hors de
 * l'état déclaré (monde.travail) font republier contactNoue dans la suite reprise.
 */
test('contact : un instantané pris entre deux pas de contact, livre plein, se restaure à l\'identique (empreinte et événements)', () => {
  const a = sceneContact({ graine: 1, morsure: [0, 1] });
  let noue = -1;
  while (noue < 0 || a.monde.tic % 10 !== 5) {
    avancer(a.monde);
    for (const e of a.monde.evenements) if (e.type === 'contactNoue') noue = a.monde.tic;
    a.monde.evenements.length = 0;
    assert.ok(a.monde.tic < 2000, 'la paire se noue avant le tic 2000');
  }
  assert.ok(a.orgs.some(o => o.livre.some(v => v > 0)), 'le livre est plein à la prise');
  const photo = JSON.parse(JSON.stringify(instantane(a.monde)));
  const b = sceneContact({ graine: 7, morsure: [0, 1] });
  restaurer(b.monde, photo);
  assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), 'empreinte à la reprise');
  const cede0 = a.orgs[0].etatJ2.contact.cede[0];
  for (let t = 0; t < 600; t++) {
    avancer(a.monde); avancer(b.monde);
    assert.equal(JSON.stringify(b.monde.evenements), JSON.stringify(a.monde.evenements), `tic ${a.monde.tic} : événements`);
    assert.ok(!b.monde.evenements.some(e => e.type === 'contactNoue'), `tic ${a.monde.tic} : aucun contactNoue republié`);
    a.monde.evenements.length = 0; b.monde.evenements.length = 0;
    assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), `tic ${a.monde.tic} : empreinte`);
  }
  assert.ok(a.orgs[0].etatJ2.contact.cede[0] > cede0, 'des pas de contact ont transféré de la matière pendant la suite');
});

test('scène miroir : chaque paramètre de MIROIR_FIXE qui a des BORNES y est (contre-épreuve du lot 0a, défaut 8 ; tolerance, réglage du solveur, n\'en a pas)', () => {
  assert.deepEqual(Object.keys(MIROIR_FIXE).filter(nom => !BORNES[nom]), ['tolerance'], 'seule la tolérance du solveur est hors des BORNES');
  for (const [nom, v] of Object.entries(MIROIR_FIXE)) {
    const b = BORNES[nom]; if (!b) continue;
    assert.ok(v >= b.min && v <= b.max, `${nom} = ${v} dans [${b.min} ; ${b.max}]`);
  }
});

// ---------------------------------------------------------------- second passage du lot 0a (cahier du jalon 2, § 0.9)

test('scène contact (second passage, après la fusion du lot R) : l\'organisme 2 est Azur (souche 2), sans décision de rivale ; en miroir, souche 3 ; option souche2', () => {
  const s = sceneContact({ graine: 1 });
  assert.equal(s.orgs[0].etatJ2.souche, 1, 'le joueur');
  assert.equal(s.orgs[1].etatJ2.souche, 2, 'l\'organisme 2 est Azur');
  assert.ok(!s.monde.etapes.some(e => e.nom === 'rivales'), 'aucune étape de rivale : seuls les Appels du tic 0 jouent');
  assert.equal(sceneContact({ miroir: true }).orgs[1].etatJ2.souche, 3, 'en miroir, une souche sans règle propre');
  assert.equal(sceneContact({ souche2: 3 }).orgs[1].etatJ2.souche, 3, 'option souche2');
  assert.throws(() => sceneContact({ souche2: 1 }), RangeError, 'la souche du joueur n\'est pas une souche étrangère');
  // les deux corps se touchent et le contact joue (demande brûlée des deux côtés) en 1 200 tics
  for (let t = 0; t < 1200; t++) { avancer(s.monde); s.monde.evenements.length = 0; }
  assert.ok(s.orgs.every(o => cx(o).brule[0] > 0), 'chaque organisme a brûlé de la demande au contact');
  // aucune épingle de l'organisme 2 hors de celle du tic 0, en (30, 10)
  assert.ok(s.orgs[1].etat.intentions.every(e => e.x === 30 && e.y === 10), 'aucune commande d\'Azur hors de l\'Appel du tic 0');
});

test('J2-01 c, veine tenue (décision 43) : tenirVeine tient D à chaque tic sur la ligne y = 10 du corps 2 ; l\'état déclaré (monde.etat.veineTenue) passe par l\'instantané', () => {
  const D = 900, L = W;
  const tenues = m => {
    let n = 0;
    for (let x = 35; x < 54; x++) { const i = 10 * L + x; if (m.proprio[i] === 2 && m.proprio[i + 1] === 2) { assert.equal(m.D[4 * i], D, `arête (${x}, 10) au tic ${m.tic}`); n++; } }
    return n;
  };
  assert.throws(() => sceneContact({ tenirVeine: true }), RangeError, 'tenirVeine sans veine');
  const a = sceneContact({ graine: 1, veine: D, tenirVeine: true, morsure: [0, 1] });
  assert.equal(a.monde.etat.veineTenue, D, 'état déclaré');
  for (let t = 0; t < 300; t++) { avancer(a.monde); a.monde.evenements.length = 0; assert.ok(tenues(a.monde) >= 15, `veine tenue au tic ${a.monde.tic}`); }
  // sans l'option, la veine posée au tic 0 descend
  const libre = sceneContact({ graine: 1, veine: D, morsure: [0, 1] });
  assert.equal(libre.monde.etat.veineTenue, 0);
  for (let t = 0; t < 300; t++) { avancer(libre.monde); libre.monde.evenements.length = 0; }
  assert.ok(libre.monde.D[4 * (10 * L + 44)] < 0.5 * D, `sans l'option, la veine descend (${libre.monde.D[4 * (10 * L + 44)]})`);
  // reprise : un instantané passé par JSON, restauré dans une scène sans l'option, garde la veine tenue
  const photo = JSON.parse(JSON.stringify(instantane(a.monde)));
  const b = sceneContact({ graine: 5, morsure: [0, 1] });
  restaurer(b.monde, photo);
  for (let t = 0; t < 300; t++) {
    avancer(a.monde); avancer(b.monde); a.monde.evenements.length = 0; b.monde.evenements.length = 0;
    assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), `tic ${a.monde.tic} : empreinte`);
    assert.ok(tenues(b.monde) >= 15, `veine tenue après la reprise, tic ${b.monde.tic}`);
  }
});

/** Pression attendue N_j = Σ_i f_ij − F_j d'un état (F = livre/(10·dt) ; f_ij = F_i/k_i, ou F_i sans division par k). */
function pressionAttendue(monde, sansK) {
  const N = new Float64Array(monde.N), F = new Float64Array(monde.N), k = new Uint8Array(monde.N), O = monde.organismes;
  const souche = i => O[monde.proprio[i]].etatJ2.souche;
  const etrangere = (i, j) => monde.proprio[j] !== 0 && souche(j) !== souche(i);
  for (const org of O.slice(1)) for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; F[i] = org.livre[i] / (10 * monde.dt);
    for (const j of voisines(monde, i)) if (etrangere(i, j)) k[i]++;
  }
  for (let i = 0; i < monde.N; i++) if (k[i] > 0) { N[i] -= F[i]; for (const j of voisines(monde, i)) if (etrangere(i, j)) N[j] += sansK ? F[i] : F[i] / k[i]; }
  return { N, k };
}

test('décision 43, grille : REGLAGE_CONTACT.force vaut 0 (le cahier) ; 1 met au livre la demande γ·(φ_avant − φM)·dt ; 2 donne f_ij = F_i, sans division par k ; la matière reste exacte', () => {
  assert.equal(REGLAGE_CONTACT.force, 0, 'la règle du cahier en jeu');
  // (décision 71 : le point adopté joue à mordant 2 ; les variantes de la force se jugent ici à mordant 1, comme la
  // grille de la décision 43 et la pression attendue ci-dessus, F = livre/(10·dt) ; l'essai d'avant le jouait à la valeur
  // en jeu, alors 1. Assertions et seuils inchangés ; mordant rendu à la fin.)
  const mordantEnJeu = REGLAGE_CONTACT.mordant;
  REGLAGE_CONTACT.mordant = 1;
  try {
    // (2), et (0) : la pression du pas de contact sur l'état fabriqué
    for (const force of [0, 2]) {
      REGLAGE_CONTACT.force = force;
      const s = miroirContact(), { N, k } = pressionAttendue(s.monde, force === 2);
      etapeContacts(s.monde);
      let vus = 0;
      for (let i = 0; i < s.monde.N; i++) if (k[i] > 0) { vus++; assert.ok(Math.abs(s.monde.contactPression[i] - N[i]) <= 1e-12 * (1 + Math.abs(N[i])), `force ${force}, cellule ${i} : N ${s.monde.contactPression[i]} pour ${N[i]}`); }
      assert.ok(vus >= 10, `cellules au contact (${vus})`);
    }
    // (1) : un tic depuis le même état, force 0 puis 1 : la demande va au livre, le brûlé ne change pas
    REGLAGE_CONTACT.force = 0;
    const a = sceneContact({ graine: 1, morsure: [0, 1] });
    while (!(touche(a.monde, a.orgs[0]) && a.monde.tic % 10 === 3)) { avancer(a.monde); a.monde.evenements.length = 0; assert.ok(a.monde.tic < 1200); }
    const photo = instantane(a.monde), phiAvant = a.monde.phi[0].slice();
    const b = sceneContact({ graine: 1, morsure: [0, 1] }); restaurer(b.monde, photo);
    const livres = a.orgs.map(o => o.livre.slice());
    avancer(a.monde);
    REGLAGE_CONTACT.force = 1; avancer(b.monde);
    let vus = 0;
    b.orgs.forEach((o, n) => {
      assert.equal(cx(o).brule[0], cx(a.orgs[n]).brule[0], `organisme ${o.id} : le brûlé ne dépend pas de la force`);
      for (let i = 0; i < b.monde.N; i++) {
        const dl = o.livre[i] - livres[n][i]; if (!(dl > 0)) continue;
        vus++;
        const g = dl / (b.monde.dt * (phiAvant[i] - CONTACT.phiM));
        assert.ok(Math.abs(g - CONTACT.gamma) <= 1e-9 || Math.abs(g - CONTACT.gammaM) <= 1e-9, `cellule ${i} : γ ${g}`);
      }
    });
    assert.ok(vus > 0, 'des cellules ont mis de la demande au livre');
    // matière exacte sous chaque variante, 600 tics de contact
    for (const force of [1, 2, 3]) {
      REGLAGE_CONTACT.force = force;
      const { monde, orgs } = sceneContact({ graine: 2 });
      const M0 = matiere(monde, 0);
      for (let t = 0; t < 900; t++) {
        avancer(monde); monde.evenements.length = 0;
        const e = Math.abs(matiere(monde, 0) - M0) / M0;
        assert.ok(e <= 1e-12, `force ${force}, tic ${monde.tic} : matière ${e}`);
      }
      assert.ok(orgs.some(o => cx(o).cede[0] > 0), `force ${force} : de la matière cédée`);
    }
  } finally { REGLAGE_CONTACT.force = 0; REGLAGE_CONTACT.mordant = mordantEnJeu; }
});

// ---------------------------------------------------------------- J2-02 b : relevé des épisodes de Morsure (tâche 10)
// Un épisode de Morsure va de la pose de l'épingle à son retrait ; il est figé si son couloir passe plus de 10 pouls de
// suite (plus de 600 tics écoulés) sans qu'aucune cellule n'y change de propriétaire. releverEpisodes lit une suite
// d'événements du relevé (morsurePosee, morsureLevee, couloirChange, finReleve), que le suivi (creerSuiviEpisodes,
// suivreEpisodes après chaque tic, cloreSuivi) écrit hors du monde ; les autres types sont ignorés.
const posee = (tic, org, epingle, cible) => ({ tic, type: 'morsurePosee', org, epingle, cible });
const levee = (tic, org, epingle) => ({ tic, type: 'morsureLevee', org, epingle });
const change = (tic, org, cible, cellules = 1) => ({ tic, type: 'couloirChange', org, cible, cellules });
const resume = e => [e.org, e.epingle, e.cible, e.debut, e.fin, e.changements, e.calmeMax, e.fige, e.coupe];

test('J2-02 b, relevé : un couloir qui change au moins toutes les 600 tics n\'est pas figé ; 650 tics de calme le figent', () => {
  assert.equal(CALME_FIGE, 600);
  const r1 = releverEpisodes([posee(0, 1, 3, 2), change(100, 1, 2), change(650, 1, 2, 4), levee(1200, 1, 3)]);
  assert.deepEqual(r1.episodes.map(resume), [[1, 3, 2, 0, 1200, 2, 550, false, false]]);
  assert.deepEqual(r1.figes, []);
  const r2 = releverEpisodes([posee(10, 1, 1, 2), change(60, 1, 2), levee(710, 1, 1)]);
  assert.deepEqual(r2.episodes.map(resume), [[1, 1, 2, 10, 710, 1, 650, true, false]]);
  assert.equal(r2.figes.length, 1);
  assert.equal(r2.figes[0], r2.episodes[0], 'figes : les épisodes figés eux-mêmes');
});

test('J2-02 b, relevé : la borne — exactement 600 tics de calme ne figent pas, 601 figent (plus de 10 pouls)', () => {
  assert.equal(releverEpisodes([posee(0, 1, 1, 2), change(600, 1, 2), levee(1200, 1, 1)]).figes.length, 0);
  assert.equal(releverEpisodes([posee(0, 1, 1, 2), change(601, 1, 2), levee(1000, 1, 1)]).figes.length, 1);
  assert.equal(releverEpisodes([posee(0, 1, 1, 2), change(399, 1, 2), levee(1000, 1, 1)]).figes.length, 1, 'le calme final compte');
  assert.equal(releverEpisodes([posee(0, 1, 1, 2), levee(601, 1, 1)]).figes.length, 1, 'aucun changement de toute la Morsure');
});

test('J2-02 b, relevé : les changements vont au couloir de (org, cible) ; deux épingles de même cible le partagent ; les autres types sont ignorés', () => {
  const ev = [
    { tic: 0, type: 'gisementRevele', org: 1, gisement: 0 },
    change(5, 1, 2),                            // avant toute pose : ignoré
    posee(10, 1, 1, 2), posee(20, 1, 2, 2), posee(30, 2, 1, 1), posee(40, 1, 3, 3),
    change(300, 1, 2), change(310, 2, 1), { tic: 320, type: 'refus', org: 1, raison: 'aucun jeton' },
    change(700, 1, 2),
    levee(800, 1, 1), levee(800, 1, 2), levee(900, 2, 1), levee(950, 1, 3),
    change(1000, 1, 2), levee(1001, 1, 9),      // après le retrait ; une épingle inconnue : ignorés
  ];
  const r = releverEpisodes(ev);
  assert.deepEqual(r.episodes.map(resume), [
    [1, 1, 2, 10, 800, 2, 400, false, false],
    [1, 2, 2, 20, 800, 2, 400, false, false],
    [2, 1, 1, 30, 900, 1, 590, false, false],
    [1, 3, 3, 40, 950, 0, 910, true, false],
  ]);
  assert.deepEqual(r.figes.map(e => [e.org, e.epingle]), [[1, 3]]);
});

test('J2-02 b, relevé : un épisode que la partie coupe se clôt à finReleve (coupe), sinon au dernier tic lu ; une pose répétée ne rouvre rien', () => {
  const r = releverEpisodes([posee(0, 1, 1, 2), posee(50, 1, 1, 2), change(100, 1, 2), { tic: 900, type: 'finReleve' }]);
  assert.deepEqual(r.episodes.map(resume), [[1, 1, 2, 0, 900, 1, 800, true, true]]);
  const r2 = releverEpisodes([posee(0, 1, 1, 2), change(100, 1, 2), change(500, 1, 2)]);
  assert.deepEqual(r2.episodes.map(resume), [[1, 1, 2, 0, 500, 2, 400, false, true]]);
  assert.deepEqual(releverEpisodes([]), { episodes: [], figes: [] });
});

test('J2-02 b, suivi sur la scène contact : les changements de propriétaire du couloir, tic par tic, sont ceux d\'un recompte direct ; le monde n\'est pas touché', () => {
  const TICS = 1200, LEVEE = 900;
  const jouer = suivre => {
    const { monde, orgs: [a] } = sceneContact({ graine: 1, morsure: [0, 0] });
    const n = poserMorsure(monde, a, 35, 10, 2);
    assert.ok(n > 0);
    const suivi = suivre ? creerSuiviEpisodes(monde) : null;
    const attendus = [];
    let avant = monde.proprio.slice();
    for (let t = 0; t < TICS; t++) {
      if (t === LEVEE) assert.equal(leverEpingle(monde, a, n), true);
      avancer(monde);
      if (!suivre) continue;
      suivreEpisodes(suivi, monde);
      // recompte direct : cellules du couloir de 1 vers 2 dont le propriétaire a changé à ce tic, tant que l'épingle vit
      if (t < LEVEE) {
        let c = 0;
        for (let i = 0; i < monde.N; i++) if ((a.couloir[i] & 4) !== 0 && monde.proprio[i] !== avant[i]) c++;
        if (c > 0) attendus.push([t, c]);
      }
      avant = monde.proprio.slice();
    }
    if (suivre) cloreSuivi(suivi, monde);
    return { monde, suivi, attendus, n };
  };
  const { monde, suivi, attendus, n } = jouer(true);
  const ev = suivi.evenements;
  assert.ok(attendus.length >= 3, `le couloir change (${attendus.length} tics)`);
  assert.deepEqual(ev.filter(e => e.type === 'couloirChange').map(e => [e.tic, e.cellules]), attendus);
  assert.ok(ev.every(e => e.type !== 'couloirChange' || (e.org === 1 && e.cible === 2)));
  assert.deepEqual(ev.filter(e => e.type === 'morsurePosee').map(e => [e.tic, e.org, e.epingle, e.cible]), [[0, 1, n, 2]]);
  assert.deepEqual(ev.filter(e => e.type === 'morsureLevee').map(e => [e.tic, e.org, e.epingle]), [[LEVEE, 1, n]]);
  assert.deepEqual(ev.at(-1), { tic: TICS - 1, type: 'finReleve' });
  const r = releverEpisodes(ev);
  assert.equal(r.episodes.length, 1);
  const e = r.episodes[0];
  assert.deepEqual([e.org, e.epingle, e.cible, e.debut, e.fin, e.changements, e.coupe], [1, n, 2, 0, LEVEE, attendus.length, false]);
  let calme = 0, der = 0;
  for (const [t] of attendus) { calme = Math.max(calme, t - der); der = t; }
  calme = Math.max(calme, LEVEE - der);
  assert.equal(e.calmeMax, calme);
  assert.equal(e.fige, calme > 600);
  assert.equal(empreinteMonde(monde), empreinteMonde(jouer(false).monde), 'le suivi ne touche pas la partie');
});

test('J2-02 b, relevé : deux organismes qui mordent la même souche ont chacun leur couloir — le changement de l\'un ne compte pas pour l\'autre', () => {
  const r = releverEpisodes([posee(0, 1, 1, 3), posee(0, 2, 1, 3), change(300, 1, 3), change(500, 1, 3), levee(1000, 1, 1), levee(1000, 2, 1)]);
  assert.deepEqual(r.episodes.map(resume), [[1, 1, 3, 0, 1000, 2, 500, false, false], [2, 1, 3, 0, 1000, 0, 1000, true, false]]);
  assert.deepEqual(r.figes.map(e => e.org), [2]);
});

test('J2-02 b, suivi : rien n\'est écrit dans le monde — monde.travail (clés et contenu), monde.evenements, l\'instantané et l\'empreinte égaux avec et sans suivi', () => {
  const jouer = suivre => {
    const { monde, orgs: [a] } = sceneContact({ graine: 2, morsure: [0, 0] });
    poserMorsure(monde, a, 35, 10, 2);
    const suivi = suivre ? creerSuiviEpisodes(monde) : null;
    for (let t = 0; t < 400; t++) { avancer(monde); if (suivre) suivreEpisodes(suivi, monde); }
    if (suivre) { cloreSuivi(suivi, monde); assert.ok(suivi.evenements.length > 2); }
    return monde;
  };
  const avec = jouer(true), sans = jouer(false);
  assert.deepEqual(Object.keys(avec.travail).sort(), Object.keys(sans.travail).sort());
  for (const k of Object.keys(sans.travail)) {
    const x = avec.travail[k], y = sans.travail[k];
    if (ArrayBuffer.isView(x)) assert.ok(Buffer.from(x.buffer, x.byteOffset, x.byteLength).equals(Buffer.from(y.buffer, y.byteOffset, y.byteLength)), k);
    else if (typeof x !== 'object' || x === null) assert.equal(x, y, k);
  }
  assert.deepEqual(avec.evenements, sans.evenements);
  assert.deepEqual(instantane(avec), instantane(sans));
  assert.equal(empreinteMonde(avec), empreinteMonde(sans));
});

// Contre-épreuve du lot 0a (défaut 6) : la cible d'une Morsure est un numéro d'organisme (§ 3.4 : « (x, y), une cellule
// vivante de l'organisme cible » ; raison 18), et le couloir porte le bit de cet organisme. Par la commande mordre, une
// Morsure du joueur sur l'organisme 2 trace son couloir et nourrit le fait 6 de la même façon que l'organisme 2 soit de la
// souche 2 ou de la souche 3 (numéro différent de la souche).
test('J2-01 : Morsure par la commande mordre sur l\'organisme 2, de souche 2 ou 3 — couloir tracé, γM et fait 6 identiques', () => {
  const r = [];
  for (const souche2 of [2, 3]) {
    const { monde, orgs: [a, b] } = sceneContact({ graine: 1, morsure: [0, 0], souche2 });
    for (let i = 0; i < monde.N; i++) a.revele[i] = 1;
    monde.notions = Object.freeze([...monde.notions, 'morsure']);
    monde.executeurs.mordre(monde, { type: 'mordre', org: 1, cible: 2, x: 35, y: 10 });
    assert.equal(monde.evenements.filter(e => e.type === 'refus').length, 0, `souche ${souche2} : Morsure acceptée`);
    assert.equal(a.etat.intentions.at(-1).cible, 2, 'la cible est le numéro de l\'organisme');
    let tics = 0;
    for (let t = 0; t < 600; t++) { avancer(monde); if (a.couloir.some(v => ((v >> 2) & 1) === 1)) tics++; }
    assert.ok(tics > 500, `souche ${souche2} : couloir vers l'organisme 2 tracé (${tics} tics sur 600)`);
    assert.ok(a.etatJ2.evolution.morsure > 0, `souche ${souche2} : fait 6 (${a.etatJ2.evolution.morsure})`);
    // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « b.etatJ2.prise »)
    r.push([tics, a.etatJ2.evolution.morsure, b.etatJ2.prise[1]]);
  }
  assert.deepEqual(r[0], r[1], 'souche 2 et souche 3 : même partie');
});

// Décision 52 du directeur (§ 0.10) : souche 1 par défaut pour tout organisme ; une scène qui suppose une autre souche la
// pose elle-même. duelMiroir (§ 2.2) est un duel (Morsure, contact, merci, Dévorer ; victoire quand l'adversaire n'a plus
// de cellule) : ses deux organismes doivent être de souches différentes, sinon le contact ne les voit jamais (deux
// organismes de même souche ne se touchent pas). Comme la scène contact en miroir, l'organisme 2 y est de la souche 3,
// sans règle propre (la règle d'Azur, souche 2, romprait la symétrie x ↔ 119 − x).
test('duelMiroir (décision 52) : l\'organisme 2 est de la souche 3, sans règle propre ; un Appel de chacun vers le centre, ils se touchent', async () => {
  const { sceneDuelMiroir } = await import('../src/logique/scenes.js');
  const { soumettre } = await import('../src/logique/monde.js');
  const { monde, orgs: [a, b] } = sceneDuelMiroir({ graine: 1 });
  assert.equal(a.etatJ2.souche, 1, 'le joueur');
  assert.equal(b.etatJ2.souche, 3, 'l\'organisme 2 : une souche étrangère sans règle propre');
  soumettre(monde, { type: 'appeler', org: 1, x: 59, y: 59 });
  soumettre(monde, { type: 'appeler', org: 2, x: 60, y: 59 });
  let t = 0;
  for (; t < 3000 && (a.etatJ2.touchees & (1 << 3)) === 0; t++) { avancer(monde); monde.evenements.length = 0; }
  assert.ok((a.etatJ2.touchees & (1 << 3)) !== 0, `le joueur a touché la souche 3 (après ${t} tics)`);
  for (let k = 0; k < 60 && (b.etatJ2.touchees & (1 << 1)) === 0; k++) { avancer(monde); monde.evenements.length = 0; }
  assert.ok((b.etatJ2.touchees & (1 << 1)) !== 0, 'l\'organisme 2 a touché la souche 1');
});

// Décision 56 du cahier du jalon 2 (§ 0.10) : la cible d'une Morsure est un numéro d'organisme (§ 3.4) ; « qui vise cette
// souche » (§ 3.10.1) se lit « qui vise cet organisme ». L'organisme 2 est ici de la souche 3 (numéro 2 ≠ souche 3), et le
// lieu offre le seul fait 6 : le couloir porte le bit 2 (jamais le bit 3), et le S pris par la Morsure fait passer le
// compte du fait 6 de 100 − 1e-6 à 100 au moins, d'où la marque de Prédation à la première fin de pouls de la ronde 2
// (tic 1 859 ; aucune marque en ronde 1). Une lecture par la souche (bit 3 au couloir, ou compte du fait 6 lu au bit de la
// souche de la mordue) laisse le compte sous 100 ou le couloir vide : l'essai échoue.
test('décision 56 : Morsure sur l\'organisme 2 de souche 3 — couloir au bit du numéro (2, jamais 3), fait 6 obtenu par le S pris en mordant, comme pour la souche 2', () => {
  // (chaque souche est jugée pour elle-même : la souche 2 a sa règle de naissance, lot R, et les deux parties s'écartent
  // après le tic 600 ; l'essai de c1c6027 ci-dessus les compare sur 600 tics)
  for (const souche2 of [3, 2]) {
    const { monde, orgs: [a, b] } = sceneContact({ graine: 1, morsure: [0, 0], souche2 });
    assert.equal(b.id, 2); assert.equal(b.etatJ2.souche, souche2);
    for (let i = 0; i < monde.N; i++) a.revele[i] = 1;
    monde.notions = Object.freeze([...monde.notions, 'morsure']);
    monde.etatJ2.lieu.marquesOffertes = [6];
    const E = a.etatJ2.evolution;
    E.morsure = 100 - 1e-6;
    monde.executeurs.mordre(monde, { type: 'mordre', org: 1, cible: 2, x: 35, y: 10 });
    assert.equal(monde.evenements.filter(e => e.type === 'refus').length, 0, `souche ${souche2} : Morsure acceptée`);
    let traces = 0, bitSouche = 0;
    const marques = [];
    for (let t = 0; t < 1860; t++) {
      const n0 = monde.evenements.length;
      avancer(monde);
      for (let i = 0; i < monde.N; i++) {
        const v = a.couloir[i];
        if (v === 0) continue;
        assert.equal(v, 1 << 2, `souche ${souche2}, tic ${monde.tic} : couloir ${v} en ${i}, attendu le seul bit 2`);
        traces++;
      }
      if (souche2 === 3) for (let i = 0; i < monde.N; i++) if ((a.couloir[i] >> 3) & 1) bitSouche++;
      for (const e of monde.evenements.slice(n0)) if (e.type === 'marque') marques.push([e.fait, e.categorie, e.org, e.tic]);
    }
    assert.ok(traces > 0, `souche ${souche2} : couloir tracé`);
    assert.equal(bitSouche, 0, 'aucun bit de la souche 3');
    assert.ok(E.morsure >= 100, `souche ${souche2} : compte du fait 6 ${E.morsure}`);
    assert.deepEqual(marques, [[6, 1, 1, 1859]], `souche ${souche2} : fait 6 (Prédation) à la première fin de pouls de la ronde 2`);
  }
});

test('scène contact, décision 63 : l\'option attaque pose l\'Appel de l\'attaquante au-delà du front, au milieu de la barre de la défenseuse ((45, 10) pour l\'organisme 1, (14, 10) pour le 2) ; l\'autre garde l\'Appel du cahier ; l\'épingle n\'est pas atteinte avant la percée', () => {
  assert.deepEqual((Scenes.CIBLES_ATTAQUE ?? []).map(c => c && [...c]), [null, [45, 10], [14, 10]], 'les cibles de la décision 63, images l\'une de l\'autre par x ↔ 59 − x');
  const epingles = s => s.orgs.map(o => o.etat.intentions.map(e => [e.x, e.y]));
  // sans l'option : les Appels du cahier, (29, 10) et (30, 10)
  let s = sceneContact({ graine: 1 }); avancer(s.monde);
  assert.deepEqual(epingles(s), [[[29, 10]], [[30, 10]]], 'sans attaque, les Appels du cahier');
  s = sceneContact({ graine: 1, attaque: 1 }); avancer(s.monde);
  assert.deepEqual(epingles(s), [[[45, 10]], [[30, 10]]], 'attaque 1');
  s = sceneContact({ graine: 1, attaque: 2 }); avancer(s.monde);
  assert.deepEqual(epingles(s), [[[29, 10]], [[14, 10]]], 'attaque 2');
  for (const v of [0, 3, '1', true]) assert.throws(() => sceneContact({ attaque: v }), RangeError, `attaque ${v}`);
  assert.throws(() => sceneContact({ miroir: true, attaque: 1 }), RangeError, 'miroir et attaque ne vont pas ensemble');
  // aucun état neuf : l'option ne change que la commande du tic 0 (l'épingle est déjà déclarée) ; les clés de monde.etat
  // sont celles de la scène sans l'option
  assert.deepEqual(Object.keys(sceneContact({ attaque: 1 }).monde.etat).sort(), Object.keys(sceneContact({}).monde.etat).sort());
  // J2-02 a, graine 1 (Morsure du corps 1, b = 0,15) : l'épingle de l'organisme 1 n'est pas atteinte avant la percée
  // (x0 : le plus petit x du corps 2 au premier contact ; percée : une cellule du corps 1 en x ≥ x0 + 5)
  s = sceneContact({ graine: 1, morsure: [1, 0], attaque: 1 });
  const [a, b] = s.orgs, L = s.monde.L;
  let t0 = -1, x0 = 0, tp = -1, atteinte = -1;
  while (s.monde.tic < 1200 && tp < 0) {
    avancer(s.monde);
    for (const e of s.monde.evenements) if (e.type === 'intentionAtteinte' && e.org === 1 && atteinte < 0) atteinte = s.monde.tic;
    s.monde.evenements.length = 0;
    if (t0 < 0 && touche(s.monde, a)) { t0 = s.monde.tic; x0 = Math.min(...Array.from(b.liste.subarray(0, b.n), i => i % L)); }
    if (t0 >= 0 && Array.from(a.liste.subarray(0, a.n), i => i % L).some(x => x >= x0 + 5)) tp = s.monde.tic;
  }
  assert.ok(t0 >= 0, 'les corps se touchent');
  assert.ok(atteinte < 0 || (tp >= 0 && atteinte >= tp), `l'Appel de l'attaquante n'est pas atteint avant la percée (atteint au tic ${atteinte}, percée au tic ${tp})`);
});

// Décision 68 du cahier du jalon 2 (§ 0.12) : les scènes de J2-01 c, J2-01 d et J2-02 a se jouent dans un couloir de murs
// qui borne les lignes de la barre (option couloir de sceneContact : murs aux lignes y ≤ 7 et y ≥ 13, montage déclaré,
// sans état neuf) ; l'attaquante garde son Appel au-delà du front (option attaque, décision 63) et la défenseuse
// (l'organisme 3 − attaque) tient le sien sur la ligne de sa barre, renouvelé s'il est atteint : à la fin de chaque tic,
// elle a un Appel, posé sur la cellule de la ligne y = 10 juste au-delà de son front (**Choix** de lecture, au directeur).
/** Le front de la défenseuse sur la ligne y = 10, vers l'attaquante : son plus petit x (organisme 2) ou son plus grand (1). */
function frontDefense(monde, def) {
  const L = monde.L; let f = def === 2 ? Infinity : -Infinity;
  for (let x = 1; x < L - 1; x++) if (monde.proprio[10 * L + x] === def) f = def === 2 ? Math.min(f, x) : Math.max(f, x);
  return f;
}
test('scène contact, décision 68 (a) : l\'option couloir mure les lignes y ≤ 7 et y ≥ 13 ; aucune cellule n\'en sort ; la défenseuse (3 − attaque) a un Appel à la fin de chaque tic, renouvelé au-delà de son front sur y = 10 quand il est atteint ; refus ; aucun état neuf ; reprise à l\'identique', () => {
  assert.equal(typeof Scenes.MURS_COULOIR, 'object', 'scenes.js exporte MURS_COULOIR');
  assert.deepEqual([...Scenes.MURS_COULOIR], [7, 13], 'les murs du couloir : y ≤ 7 et y ≥ 13');
  for (const o of [{ couloir: true }, { couloir: true, miroir: true }, { couloir: 1, attaque: 1 }, { couloir: 'oui', attaque: 2 }])
    assert.throws(() => sceneContact(o), RangeError, `refus : ${JSON.stringify(o)}`);
  const L = W, sans = sceneContact({ graine: 1, attaque: 1 }).monde;
  for (const attaque of [1, 2]) {
    const def = 3 - attaque, { monde, orgs } = sceneContact({ graine: 1, morsure: attaque === 1 ? [1, 0] : [0, 1], attaque, couloir: true });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * L + x;
      assert.equal(monde.mur[i], y <= 7 || y >= 13 ? 1 : sans.mur[i], `attaque ${attaque} : mur en (${x}, ${y})`);
    }
    assert.deepEqual(Object.keys(monde.etat).sort(), Object.keys(sans.etat).sort(), 'aucun état neuf');
    let renouvelles = 0, atteintes = 0, atteintesAtt = 0, x0 = null, percee = false;
    for (let t = 0; t < 1200; t++) {
      const avant = orgs[def - 1].etat.intentions.map(e => e.n).join();
      avancer(monde);
      for (const e of monde.evenements) { if (e.type === 'intentionAtteinte' && e.org === def) atteintes++; if (e.type === 'intentionAtteinte' && e.org === attaque) atteintesAtt++; }
      monde.evenements.length = 0;
      for (const o of orgs) for (let a = 0; a < o.n; a++) { const y = (o.liste[a] / L) | 0; assert.ok(y >= 8 && y <= 12, `tic ${monde.tic} : cellule de ${o.id} hors du couloir`); }
      const E = orgs[def - 1].etat.intentions;
      if (orgs[def - 1].n === 0) break;
      assert.equal(E.length, 1, `attaque ${attaque}, tic ${monde.tic} : la défenseuse a un Appel`);
      if (E.map(e => e.n).join() !== avant && monde.tic > 1) {
        renouvelles++;
        const f = frontDefense(monde, def);
        assert.deepEqual([E[0].x, E[0].y], [def === 2 ? f - 1 : f + 1, 10], `attaque ${attaque}, tic ${monde.tic} : l'Appel renouvelé est juste au-delà du front`);
      }
      // l'attaquante garde son Appel du tic 0, au-delà du front, jusqu'à la percée
      // (décision 71, essai refondu : au point adopté, la morsure perce la barre et l'attaquante finit par atteindre sa
      // cible, (14, 10) pour l'organisme 2, au tic 1 160 de la graine 1. Ancien : l'Appel est gardé aux 1 200 tics. Nouveau :
      // il est gardé à chaque tic avant la percée, ce que la décision 63 demande (« jamais atteinte avant la percée ») ;
      // percée comme au relevé de J2-02 a : x0, le bord de la défenseuse au premier contact, et une cellule de
      // l'attaquante à 5 colonnes au-delà ; après elle, l'Appel n'est perdu que par son atteinte. Nom inchangé.)
      const att = orgs[attaque - 1], dfs = orgs[def - 1];
      if (x0 === null && touche(monde, orgs[0])) { x0 = def === 2 ? Infinity : -Infinity; for (let a = 0; a < dfs.n; a++) { const x = dfs.liste[a] % L; x0 = def === 2 ? Math.min(x0, x) : Math.max(x0, x); } }
      if (x0 !== null && !percee) for (let a = 0; a < att.n; a++) { const x = att.liste[a] % L; if (def === 2 ? x >= x0 + 5 : x <= x0 - 5) percee = true; }
      if (!percee) assert.deepEqual(att.etat.intentions.map(e => [e.x, e.y]), [[...Scenes.CIBLES_ATTAQUE[attaque]]], `attaque ${attaque}, tic ${monde.tic} : l'Appel de l'attaquante`);
      else if (att.etat.intentions.length > 0) assert.deepEqual(att.etat.intentions.map(e => [e.x, e.y]), [[...Scenes.CIBLES_ATTAQUE[attaque]]], `attaque ${attaque}, tic ${monde.tic} : après la percée, l'Appel de l'attaquante ou rien`);
      else assert.ok(atteintesAtt >= 1, `attaque ${attaque}, tic ${monde.tic} : l'Appel de l'attaquante n'est perdu que par son atteinte`);
    }
    assert.ok(atteintes >= 1 && renouvelles >= 1, `attaque ${attaque} : Appels de la défenseuse atteints ${atteintes}, renouvelés ${renouvelles}`);
  }
  // reprise : un instantané passé par JSON, restauré dans la même scène (même option), rejoue la partie à l'identique
  const a = sceneContact({ graine: 1, morsure: [1, 0], attaque: 1, couloir: true });
  for (let t = 0; t < 400; t++) { avancer(a.monde); a.monde.evenements.length = 0; }
  const photo = JSON.parse(JSON.stringify(instantane(a.monde)));
  const b = sceneContact({ graine: 5, morsure: [1, 0], attaque: 1, couloir: true });
  restaurer(b.monde, photo);
  for (let t = 0; t < 400; t++) {
    avancer(a.monde); avancer(b.monde); a.monde.evenements.length = 0; b.monde.evenements.length = 0;
    assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), `tic ${a.monde.tic} : empreinte`);
  }
});

test('scène contact, décision 68 (b) : l\'option veineFront tient la veine imposée sur la ligne y = 10 du corps 2, du front de ce corps à x = 53 ; refus sans tenirVeine', () => {
  assert.throws(() => sceneContact({ veine: 400, veineFront: true }), RangeError, 'veineFront sans tenirVeine');
  assert.throws(() => sceneContact({ veine: 400, tenirVeine: true, veineFront: 1 }), RangeError, 'veineFront hors booléen');
  const D = 400, L = W, { monde } = sceneContact({ graine: 1, veine: D, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
  assert.deepEqual(Object.keys(monde.etat).sort(), Object.keys(sceneContact({ graine: 1, attaque: 1 }).monde.etat).sort(), 'aucun état neuf');
  let auFront = 0;
  for (let t = 0; t < 600; t++) {
    avancer(monde); monde.evenements.length = 0;
    // la suite des cellules du corps 2 sur y = 10, de x = 53 vers l'ouest sans trou : chacune de ses arêtes vers l'est tient D
    let x = 53; while (x > 1 && monde.proprio[10 * L + x - 1] === 2) x--;
    for (let u = x; u < 53; u++) assert.equal(monde.D[4 * (10 * L + u)], D, `tic ${monde.tic} : arête (${u}, 10)`);
    if (x < 35) auFront++;
  }
  assert.ok(auFront > 0, `la veine tenue passe à l'ouest de x = 35 (${auFront} tics)`);
  // reprise (défaut 22 de la contre-épreuve du lot corps) : un instantané passé par JSON, restauré dans une scène veineFront
  // d'une autre graine et d'un autre calibre, rejoue la partie à l'identique ; la veine tenue est celle de l'instantané
  // (monde.etat.veineTenue), non celle de la scène où il est restauré
  const a = sceneContact({ graine: 1, veine: D, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
  for (let t = 0; t < 300; t++) { avancer(a.monde); a.monde.evenements.length = 0; }
  const photo = JSON.parse(JSON.stringify(instantane(a.monde)));
  const b = sceneContact({ graine: 5, veine: 250, tenirVeine: true, veineFront: true, morsure: [1, 0], attaque: 1, couloir: true });
  restaurer(b.monde, photo);
  assert.equal(b.monde.etat.veineTenue, D, 'la veine tenue de l\'instantané');
  let tenues = 0;
  for (let t = 0; t < 300; t++) {
    avancer(a.monde); avancer(b.monde); a.monde.evenements.length = 0; b.monde.evenements.length = 0;
    assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), `reprise, tic ${a.monde.tic} : empreinte`);
    let x = 53; while (x > 1 && b.monde.proprio[10 * L + x - 1] === 2) x--;
    for (let u = x; u < 53; u++) { assert.equal(b.monde.D[4 * (10 * L + u)], D, `reprise, tic ${b.monde.tic} : arête (${u}, 10)`); tenues++; }
  }
  assert.ok(tenues > 0, `reprise : ${tenues} arêtes tenues relevées`);
});

test('décision 68 (c), grille : REGLAGE_CONTACT.mordant vaut 2 (le point adopté, décision 71 ; 1 au cahier) ; à mordant 2 la force F_i double (N_j suit, f_ij = 2·F_i/k_i) ; la matière reste exacte', () => {
  // (décision 71, essai refondu : le point adopté est écrit dans REGLAGE_CONTACT, mordant 2 compris. Ancien : « mordant
  // vaut 1 (le cahier) », puis remis à 1 en fin d'essai. Nouveau : mordant vaut celui du point adopté (2), et l'essai rend
  // à la fin la valeur en jeu ; la force qui double à mordant 2 et la matière exacte sont inchangées.
  // Décision 74 (f) : nom changé pour la valeur en jeu. Ancien nom : « décision 68 (c), grille : REGLAGE_CONTACT.mordant
  // vaut 1 (le cahier) ; à mordant 2 la force F_i double (N_j suit, f_ij = 2·F_i/k_i) ; la matière reste exacte ».)
  assert.equal(REGLAGE_CONTACT.mordant, 2, 'le point adopté par la décision 71 en jeu');
  const garde = REGLAGE_CONTACT.mordant;
  try {
    REGLAGE_CONTACT.mordant = 1;
    const s1 = miroirContact(), r1 = pressionAttendue(s1.monde, false);
    etapeContacts(s1.monde);
    for (let i = 0; i < s1.monde.N; i++) if (r1.k[i] > 0) assert.ok(Math.abs(s1.monde.contactPression[i] - r1.N[i]) <= 1e-12 * (1 + Math.abs(r1.N[i])), `mordant 1, cellule ${i}`);
    REGLAGE_CONTACT.mordant = 2;
    const s = miroirContact(), { N, k } = pressionAttendue(s.monde, false);
    etapeContacts(s.monde);
    let vus = 0;
    for (let i = 0; i < s.monde.N; i++) if (k[i] > 0) { vus++; assert.ok(Math.abs(s.monde.contactPression[i] - 2 * N[i]) <= 1e-12 * (1 + Math.abs(N[i])), `cellule ${i} : N ${s.monde.contactPression[i]} pour ${2 * N[i]}`); }
    assert.ok(vus >= 10, `cellules au contact (${vus})`);
    const { monde, orgs } = sceneContact({ graine: 2 });
    const M0 = matiere(monde, 0);
    for (let t = 0; t < 900; t++) {
      avancer(monde); monde.evenements.length = 0;
      const e = Math.abs(matiere(monde, 0) - M0) / M0;
      assert.ok(e <= 1e-12, `mordant 2, tic ${monde.tic} : matière ${e}`);
    }
    assert.ok(orgs.some(o => cx(o).cede[0] > 0), 'de la matière cédée');
  } finally { REGLAGE_CONTACT.mordant = garde; }
});

// Décision 66 du cahier du jalon 2 (§ 0.11) : J2-43 b se juge « dans une partie où le monde vit pendant toute la fenêtre
// (duelMiroir allongé ou nourri si son monde meurt) ». Sans commande, les deux corps de duelMiroir meurent de faim entre
// les tics 5 000 et 7 500 (graine 1 : 5 et 7 cellules au tic 5 000, 0 et 2 au tic 6 000). L'option nourri de la scène
// (montage déclaré, comme l'option attaque de la scène contact ; aucun état neuf) pose 10 fois la quantité du cahier sous
// chaque goutte (230 S par cellule au lieu de 23, soit 2 990 S par gisement au lieu de 299) ; le reste de la scène est
// celui du cahier, et la symétrie x ↔ 119 − x tient.
test('duelMiroir, décision 66 : l\'option nourri pose 230 S par cellule sous chaque goutte (10 fois le cahier), le reste inchangé, symétrique, sans état neuf ; creerPartie la passe', async () => {
  const { sceneDuelMiroir } = await import('../src/logique/scenes.js');
  const { creerPartie, mondeDe } = await import('../src/jeu/partie.js');
  const base = sceneDuelMiroir({ graine: 1 }).monde, n = sceneDuelMiroir({ graine: 1, nourri: true }).monde, L = n.L;
  const fiches = m => m.etat.gisements.map(f => f && [f.numero, f.x, f.y, f.rayon, f.initial, f.reste, f.richesse]);
  const fb = fiches(base), fn = fiches(n);
  assert.equal(fn.length, fb.length, 'mêmes gisements');
  for (let g = 0; g < fb.length; g++) {
    if (fb[g] === null) { assert.equal(fn[g], null); continue; }
    const sousGoutte = (fb[g][1] === 28 || fb[g][1] === 91) && fb[g][2] === 60;
    const attendu = sousGoutte ? [...fb[g].slice(0, 4), fb[g][4] * 10, fb[g][5] * 10, fb[g][6]] : fb[g];
    assert.deepEqual(fn[g], attendu, `gisement ${g}${sousGoutte ? ' (sous une goutte : 10 fois)' : ''}`);
    if (sousGoutte) assert.equal(fn[g][4], 2990, 'gisement sous une goutte : 2 990 S');
  }
  for (let i = 0; i < n.N; i++) {
    const g = n.gisement[i], f = g > 0 ? n.etat.gisements[g] : null, sousGoutte = f !== null && (f.x === 28 || f.x === 91) && f.y === 60;
    assert.equal(n.reserve[0][i], sousGoutte ? 230 : base.reserve[0][i], `réserve de la cellule ${i}`);
    assert.equal(n.reserve[0][i], n.reserve[0][((i / L) | 0) * L + (L - 1 - i % L)], `symétrie x ↔ 119 − x, cellule ${i}`);
  }
  for (const o of [1, 2]) assert.deepEqual(Array.from(n.organismes[o].liste.subarray(0, n.organismes[o].n)), Array.from(base.organismes[o].liste.subarray(0, base.organismes[o].n)), `corps ${o}`);
  assert.deepEqual(Object.keys(n.etat).sort(), Object.keys(base.etat).sort(), 'aucun état neuf');
  assert.deepEqual(Object.keys(n.etatJ2).sort(), Object.keys(base.etatJ2).sort(), 'aucun état neuf (J2)');
  for (const v of [1, 'oui', null]) assert.throws(() => sceneDuelMiroir({ nourri: v }), RangeError, `nourri ${v}`);
  // par creerPartie ({ scene: 'duelMiroir', nourri: true }) : le même monde que la scène
  const P = creerPartie({ scene: 'duelMiroir', nourri: true }, { graine: 1 }), m = mondeDe(P);
  assert.deepEqual(fiches(m), fn, 'creerPartie : les gisements de la scène nourrie');
  assert.deepEqual(fiches(mondeDe(creerPartie({ scene: 'duelMiroir' }, { graine: 1 }))), fb, 'creerPartie sans l\'option : la scène du cahier');
});

// ---------------------------------------------------------------- décisions 71 et 72 (§ 0.13 du cahier du jalon 2)
// Décision 71 : la perte du contact se divise par la paroi, Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j), la tenue
// R_j restant r0·m_j·paroi_j·(0,5 + s_j) ; si aucun point de la grille ne tient le rapport 1,5 de J2-02 a, la perte se
// divise par paroi². L'exposant est REGLAGE_CONTACT.paroiPerte (0 : la forme d'avant, gardée pour rejouer les grilles
// d55 et d68 ; 1 : la décision 71 ; 2 : son repli paroi²) ; en jeu, 1 ou 2.
test('décision 71 : la perte se divise par la paroi (exposant REGLAGE_CONTACT.paroiPerte, 1 ou 2 en jeu) : Δm_j = min(m_j ; kC·max(0 ; N_j − R_j)/paroi_j^e), la tenue restant r0·m_j·paroi_j·(0,5 + s_j) ; les morts suivent ; la matière reste exacte', () => {
  assert.ok(REGLAGE_CONTACT.paroiPerte === 1 || REGLAGE_CONTACT.paroiPerte === 2, `la forme de la décision 71 en jeu (paroiPerte ${REGLAGE_CONTACT.paroiPerte})`);
  const garde = { ...REGLAGE_CONTACT };
  try {
    // (constantes fixées pour que la perte reste sous m : le cas fabriqué éprouve la forme, non l'échelle adoptée)
    Object.assign(REGLAGE_CONTACT, { r0: 1, kC: 0.1, force: 0, mordant: 1 });
    for (const e of [0, 1, 2]) {
      REGLAGE_CONTACT.paroiPerte = e;
      // l'état fabriqué miroir ; l'organisme 2 ne mord pas (livre nul) et porte la paroi de la Chitineuse
      const s = miroirContact(), [a, b] = s.orgs, monde = s.monde;
      b.etatJ2.paroi = 1.5; b.livre.fill(0);
      // (la pression de l'organisme 1 ramenée au cinquième, pour que des cellules mordues survivent au pas)
      for (let i = 0; i < a.livre.length; i++) a.livre[i] *= 0.2;
      const mAvant = monde.m.slice(), pAvant = monde.proprio.slice(), mMort = b.P.mMort, M0 = matiere(monde, 0);
      etapeContacts(monde);
      assert.ok(Math.abs(matiere(monde, 0) - M0) <= 1e-12 * M0, `e = ${e} : matière exacte`);
      let survivantes = 0, mortes = 0;
      for (let j = 0; j < monde.N; j++) {
        if (pAvant[j] !== b.id) continue;
        const Np = monde.contactPression[j], R = monde.contactTenue[j];
        if (!(Np > R)) continue;
        // la tenue : r0·m·paroi·(0,5 + s), moitié en diastole ; s ∈ [0 ; 1]
        const q = R / (mAvant[j] * 1.5);
        assert.ok(q >= 0.25 - 1e-12 && q <= 1.5 + 1e-12, `e = ${e}, cellule ${j} : tenue ${R} pour m ${mAvant[j]} et paroi 1,5`);
        const dm = Math.min(mAvant[j], 0.1 * (Np - R) / 1.5 ** e);
        if (mAvant[j] - dm <= mMort) { mortes++; assert.notEqual(monde.proprio[j], b.id, `e = ${e}, cellule ${j} : morte`); continue; }
        survivantes++;
        assert.equal(monde.proprio[j], b.id, `e = ${e}, cellule ${j} : vivante`);
        assert.ok(Math.abs(monde.m[j] - (mAvant[j] - dm)) <= 1e-12, `e = ${e}, cellule ${j} : m ${monde.m[j]} pour ${mAvant[j] - dm}`);
      }
      assert.ok(survivantes >= 3, `e = ${e} : cellules mordues qui survivent (${survivantes}, mortes ${mortes})`);
      assert.ok(b.etatJ2.contact.cede[0] > 0 && a.etatJ2.contact.recu[0] > 0, `e = ${e} : le pas a transféré`);
    }
  } finally { Object.assign(REGLAGE_CONTACT, garde); }
});

// Décision 71 : « l'affichage suit la règle : « tombe dans N pouls » = ceil(paroi_j·m_j/(6·kC·(N_j − R_j))) ; J2-01 f est
// refondé sur cette formule ». Voir l'essai J2-01 f refondu, plus haut ; celui-ci garde la formule sous chaque exposant.
test('décision 71 : « tombe dans N pouls » (champ 21) vaut ceil(paroi_j^e·m_j/(6·kC·(N_j − R_j))) sous chaque exposant e de la paroi', () => {
  const garde = { ...REGLAGE_CONTACT };
  try {
    Object.assign(REGLAGE_CONTACT, { r0: 1, kC: 0.1, force: 0, mordant: 1 });
    for (const e of [0, 1, 2]) {
      REGLAGE_CONTACT.paroiPerte = e;
      const s = miroirContact(), [a, b] = s.orgs, monde = s.monde;
      b.etatJ2.paroi = 1.5; b.livre.fill(0);
      // (la pression de l'organisme 1 ramenée au cinquième, pour que des cellules mordues survivent au pas)
      for (let i = 0; i < a.livre.length; i++) a.livre[i] *= 0.2;
      const mAvant = monde.m.slice(), pAvant = monde.proprio.slice();
      etapeContacts(monde);
      let vus = 0;
      for (let j = 0; j < monde.N; j++) {
        if (pAvant[j] !== b.id) continue;
        const Np = monde.contactPression[j], R = monde.contactTenue[j];
        if (!(Np > R)) continue;
        vus++;
        assert.equal(monde.contactN[j], Math.min(254, Math.ceil(1.5 ** e * mAvant[j] / (6 * 0.1 * (Np - R)))), `e = ${e}, cellule ${j}`);
      }
      assert.ok(vus >= 3, `e = ${e} : cellules qui perdent (${vus})`);
    }
  } finally { Object.assign(REGLAGE_CONTACT, garde); }
});

// Défaut 23 de la contre-épreuve du lot corps (décision 72) : la veine tenue jusqu'au front (option veineFront) s'arrête au
// front : aucune arête dont une cellule n'est pas au corps 2 ne reçoit le calibre tenu, à aucun tic (la mutation N6,
// « l'arête écrite avant le test d'arrêt », fait déborder la veine d'une arête au-delà du front).
test('décision 72, défaut 23 : la veine tenue (veineFront) s\'arrête au front — aucune arête hors du corps 2 ne reçoit le calibre, à aucun tic', () => {
  const D = 400, L = W;
  for (const [graine, attaque, morsure] of [[1, 1, [1, 0]], [2, 1, [1, 0]], [1, 2, [0, 1]]]) {
    const { monde } = sceneContact({ graine, veine: D, tenirVeine: true, veineFront: true, morsure, attaque, couloir: true });
    let tenues = 0, horsCorps = 0;
    for (let t = 0; t < 1500; t++) {
      avancer(monde); monde.evenements.length = 0;
      for (let y = 8; y <= 12; y++) for (let x = 0; x < L - 1; x++) {
        const i = y * L + x;
        for (let k = 0; k < 4; k++) {
          if (monde.D[4 * i + k] !== D) continue;
          const j = i + (k === 0 ? 1 : k === 1 ? L : k === 2 ? L + 1 : L - 1);
          assert.ok(monde.proprio[i] === 2 && monde.proprio[j] === 2, `graine ${graine}, attaque ${attaque}, tic ${monde.tic} : l'arête ${k} de (${x}, ${y}) tient ${D} hors du corps 2 (${monde.proprio[i]}, ${monde.proprio[j]})`);
          tenues++;
        }
        if (monde.proprio[10 * L + x] !== 2 && monde.proprio[10 * L + x + 1] === 2) horsCorps++;
      }
    }
    assert.ok(tenues > 0 && horsCorps > 0, `graine ${graine} : ${tenues} arêtes tenues relevées, ${horsCorps} fronts vus`);
  }
});

// Décision 71 : aucun point des deux grilles (paroi, puis paroi²) ne tient le rapport 1,5 de J2-02 a ; le meilleur point
// est adopté quand même : la forme divisée par paroi², au point (r0 0,1, kC 0,667, mordant 2), celui du point 24 de la
// décision 68 (docs/v2/j2/grille-d71.jsonl, rapport du lot 0a). CONTACT garde les constantes du cahier.
test('décision 71 : le point adopté est en jeu — REGLAGE_CONTACT = { r0 0,1, kC 0,667, force 0, mordant 2, paroiPerte 2 } ; CONTACT garde les constantes du cahier', () => {
  assert.deepEqual({ ...REGLAGE_CONTACT }, { r0: 0.1, kC: 0.667, force: 0, mordant: 2, paroiPerte: 2 });
  assert.deepEqual({ ...CONTACT }, { gamma: 0.25, gammaM: 2, phiM: 0.3, r0: 1, kC: 0.1 });
});
