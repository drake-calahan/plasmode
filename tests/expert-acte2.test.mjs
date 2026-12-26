// Lot A1 du J3 (cahier du J3, § 7.1, rang 7 bis ; partie 4 § 2.6 ; preuves du lot, J3-111) : les candidats de l'expert
// `deplacerCoeur`, `retenue` et `regler {garde}`, et l'essai qui pose au moins un deplacerCoeur sur 5 graines.
//   (1) deplacerCoeur : le cœur de départ, sans déplacement en cours, vers la cellule de son corps de plus petit L (sous
//       sortie) et vers celle la plus proche du barycentre de l'absorption ; indice : la cellule ; V = 1 000 × ΔA − 2 S
//       par pas fait sur l'horizon (au plus 6 par pouls, au plus ⌊trésor/2⌋), ΔA = av(L prévu) − av(L du cœur) ;
//   (2) aucun candidat deplacerCoeur ni retenue quand la notion est fermée, ni à l'acte I ;
//   (3) retenue : chaque autre cran d'une colonie révélée ; indice 3 × numéro + cran ; ΔA sous stock (stock et colonie
//       prévus à H pouls par prevoirColonie) ; option retenueImposee (J3-07) : le retour au cran imposé, forcé ;
//   (4) regler {garde} : les trois crans à l'acte II ; option gardeImposee (J3-17) : le retour au cran imposé, forcé ;
//   (5) l'essai : sur 5 graines, l'expert pose au moins un deplacerCoeur et le cœur fait au moins un pas commandé.
// Scène : Le dédale n'est pas chargeable (ses données viennent du lot L2) ; la scène de l'objectif sortie la plus proche
// que L1 fournit (tests/aides/couloir-sortie.mjs, d'après couloirSortie de tests/objectifs-acte2.test.mjs) : écart
// déclaré au rapport (docs/v2/j3/lot-a1.md). La Retenue : la scène de la colonie de tests/objectifs-acte2.test.mjs.
// Mutations qui doivent faire échouer l'essai : le candidat deplacerCoeur ôté ; le prix des pas ignoré ; les pas non
// bornés par le trésor ; la cible de plus petit L prise au plus grand ; le gain de la Retenue compté au cran tenu ;
// gardeImposee non forcée ; retenueImposee qui garde les autres crans.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { naitre } from '../src/logique/corps.js';
import { candidatsExpert, evaluerExpert, deciderExpert } from '../src/jeu/automates/expert.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { prevoirColonie, SUIVI_LARGEUR, SU_DEMANDE_DER } from '../src/logique/retenue.js';
import { jouerPartieActe2, lieuChargeable, lireLieuActe2, RefusArene } from '../tools/arene-acte2.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const proche = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

// le couloir de la sortie chargé, le corps étiré dans le couloir jusqu'à x = 80 (état fabriqué), trésor S donné
function couloir({ tresor = 120, notions } = {}) {
  const monde = chargerLieu(lieuCouloir(notions ? { notions } : {}), { graine: 1 }), org = monde.organismes[1], L = monde.L;
  for (let x = 53; x <= 80; x++) { const i = 52 * L + x; if (monde.proprio[i] === 0) naitre(monde, org, i, 1); }
  const H = org.etat.coeurs[0];
  H.tresor[0] = tresor; org.etat.baryPoids = 0;
  return { monde, org, H, L };
}
const de = (liste, code) => liste.filter(c => c.code === code);

test('A1 (1) : deplacerCoeur — le cœur de départ vers la cellule de son corps de plus petit L (sous sortie) et vers celle la plus proche du barycentre ; V = 1 000 × ΔA − 2 S par pas fait sur l\'horizon', () => {
  const { monde, org, H, L } = couloir();
  assert.equal(H.cellule, 52 * L + 52);
  assert.equal(monde.etat.lieu.etatObjectif.l0, 21, 'L0 : de (52, 52) au premier pas dehors, (73, 52)');
  // sans barycentre : une cible, (73, 52), la première cellule du corps hors du disque (L = 0), la plus petite en indice
  let c = de(candidatsExpert(monde, 1), COMMANDES.deplacerCoeur);
  assert.deepEqual(c.map(k => [k.cible, k.commande]), [[52 * L + 73, { type: 'deplacerCoeur', org: 1, coeur: 0, x: 73, y: 52 }]]);
  // trésor 120 : les 21 pas tiennent dans l'horizon (60) et le trésor (60) : la sortie, ΔA = 1, prix 42
  let v = de(evaluerExpert(monde, 1), COMMANDES.deplacerCoeur)[0];
  assert.ok(proche(v.dA, 1), `ΔA ${v.dA}`); assert.equal(v.prix, 42); assert.ok(proche(v.V, 1000 - 42), `V ${v.V}`);
  assert.deepEqual(deciderExpert(monde, 1), { type: 'deplacerCoeur', org: 1, coeur: 0, x: 73, y: 52 }, 'l\'expert la choisit');
  // le novice (H = 1) : 6 pas, L prévu 15
  v = de(evaluerExpert(monde, 1, { horizon: 1 }), COMMANDES.deplacerCoeur)[0];
  assert.ok(proche(v.dA, 6 / 21), `ΔA ${v.dA}`); assert.equal(v.prix, 12);
  // trésor 11 : 5 pas (⌊11/2⌋), L prévu 16 ; trésor 1 : aucun pas, ni gain ni prix
  H.tresor[0] = 11; v = de(evaluerExpert(monde, 1), COMMANDES.deplacerCoeur)[0];
  assert.ok(proche(v.dA, 5 / 21), `ΔA ${v.dA}`); assert.equal(v.prix, 10); assert.ok(proche(v.V, 1000 * 5 / 21 - 10));
  H.tresor[0] = 1; v = de(evaluerExpert(monde, 1), COMMANDES.deplacerCoeur)[0];
  assert.equal(v.dA, 0); assert.equal(v.prix, 0); assert.equal(v.V, 0);
  // le barycentre de l'absorption en (60, 52) : une seconde cible, rangée par indice ; L prévu 13 (8 pas)
  H.tresor[0] = 120; org.etat.baryPoids = 2; org.etat.baryX = 2 * 60.2; org.etat.baryY = 2 * 52;
  c = de(evaluerExpert(monde, 1), COMMANDES.deplacerCoeur);
  assert.deepEqual(c.map(k => [k.commande.x, k.commande.y]), [[60, 52], [73, 52]]);
  assert.ok(proche(c[0].dA, 8 / 21), `ΔA ${c[0].dA}`); assert.equal(c[0].prix, 16);
  // un déplacement en cours : aucun candidat
  H.deplacement.actif = 1; H.deplacement.x = 73; H.deplacement.y = 52;
  assert.equal(de(candidatsExpert(monde, 1), COMMANDES.deplacerCoeur).length, 0);
});

test('A1 (2) : aucun candidat deplacerCoeur ni retenue quand la notion est fermée, ni à l\'acte I (Le détour)', () => {
  const { monde } = couloir({ notions: ['appel', 'cran', 'poussee', 'coupe'] });
  assert.equal(de(candidatsExpert(monde, 1), COMMANDES.deplacerCoeur).length, 0);
  const m1 = chargerLieu(lireJSON('detour'), { graine: 1 }), l = candidatsExpert(m1, 1);
  assert.equal(de(l, COMMANDES.deplacerCoeur).length + de(l, COMMANDES.retenue).length, 0);
});

// la maille d'Éveil à l'acte II, une colonie de P (gisement 5 du lieu, monde 6) en (30, 52), K 120, r 0,15 (la scène de
// tests/objectifs-acte2.test.mjs) ; l'objectif donné
function colonie(objectif, notions = ['appel', 'cran', 'poussee', 'coupe', 'retenue', 'garde']) {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiObjectif'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false; d.fin = 9010;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.notions = notions; d.observateur = null; d.objectif = objectif;
  const monde = chargerLieu(d, { graine: 1 });
  return { monde, org: monde.organismes[1] };
}
const STOCK = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };

test('A1 (3) : retenue — chaque autre cran d\'une colonie révélée (indice 3 × numéro + cran) ; ΔA sous stock, du stock et de la colonie prévus à H pouls ; retenueImposee ramène au cran imposé, forcé', () => {
  const { monde, org } = colonie(STOCK);
  assert.equal(org.retenue[5], 2, 'Piller au départ');
  assert.equal(de(candidatsExpert(monde, 1), COMMANDES.retenue).length, 0, 'colonie non révélée');
  monde.etat.gisementsReveles[6] |= 1;
  assert.deepEqual(de(candidatsExpert(monde, 1), COMMANDES.retenue).map(c => [c.cible, c.commande]),
    [[15, { type: 'retenue', org: 1, gisement: 5, cran: 0 }], [16, { type: 'retenue', org: 1, gisement: 5, cran: 1 }]]);
  // demande de 10 P par pouls, le stock déjà au-delà de la quantité : Piller mène la colonie sous 60 en 10 pouls,
  // Cueillir la garde au-dessus ; ΔA(Cueillir) = 0,5 × (min(1 ; N₀/60) − min(1 ; N₂/60)) > 0
  org.retenueSuivi[5 * SUIVI_LARGEUR + SU_DEMANDE_DER] = 10;
  org.etat.coeurs[0].tresor[1] = 500;
  const N = k => prevoirColonie(monde, org, 5, k, 10).N;
  assert.ok(N(2) < 60 && N(0) > 60, `N prévus : ${N(0)}, ${N(2)}`);
  let v = de(evaluerExpert(monde, 1), COMMANDES.retenue);
  assert.ok(proche(v[0].dA, 0.5 * (Math.min(1, N(0) / 60) - Math.min(1, N(2) / 60))), `ΔA ${v[0].dA}`);
  assert.ok(v[0].dA > 0 && proche(v[0].V, 1000 * v[0].dA));
  assert.ok(proche(v[1].dA, 0.5 * (Math.min(1, N(1) / 60) - Math.min(1, N(2) / 60))));
  // demande de 3 P par pouls, stock vide : chaque cran tient la colonie au-dessus de 60 ; Cueillir prend 1 P de moins par
  // pouls : ΔA = 0,5 × 10 × (2 − 3)/100 = −0,05 ; Récolter (4) prend autant que Piller : 0
  org.retenueSuivi[5 * SUIVI_LARGEUR + SU_DEMANDE_DER] = 3; org.etat.coeurs[0].tresor[1] = 0;
  v = de(evaluerExpert(monde, 1), COMMANDES.retenue);
  assert.ok(proche(v[0].dA, -0.05, 1e-9), `ΔA ${v[0].dA}`); assert.ok(proche(v[1].dA, 0, 1e-9), `ΔA ${v[1].dA}`);
  // retenueImposee : seulement le retour au cran imposé, forcé (V = +∞), et la décision le joue
  const imp = de(evaluerExpert(monde, 1, { retenueImposee: 0 }), COMMANDES.retenue);
  assert.deepEqual(imp.map(c => [c.commande.cran, c.V]), [[0, Infinity]]);
  assert.deepEqual(deciderExpert(monde, 1, { retenueImposee: 0 }), { type: 'retenue', org: 1, gisement: 5, cran: 0 });
  org.retenue[5] = 0;
  assert.equal(de(candidatsExpert(monde, 1, { retenueImposee: 0 }), COMMANDES.retenue).length, 0, 'déjà au cran imposé');
  assert.throws(() => candidatsExpert(monde, 1, { retenueImposee: 3 }), RangeError);
});

// Contre-épreuve du lot A1 (docs/v2/j3/contre-a1.md, m1) : estimerActeII valorise la Retenue sous `stock` et sous `sain`
// (Choix A1-4), mais l'essai A1 (3) ne jouait que `stock` ; la mutation C8 (le type `sain` ôté de la condition du gain de
// la Retenue) survivait. Sous `sain`, f(S) = min(1 ; (tic + 60·H)/a)·min(1 ; S/quantite), le stock S prévu à H pouls
// recevant H × parPouls du cran ; ΔA = f(cran neuf) − f(cran tenu). Mutation qui doit faire échouer l'essai : C8.
const SAIN = { type: 'sain', iota1000: 500, k: 1, quantite: 100, a: 7200 };

test('A1 (3, sain) : retenue sous sain — ΔA = min(1 ; (tic + 60·H)/a)·(min(1 ; (S + H·p(neuf))/q) − min(1 ; (S + H·p(tenu))/q)), au tic 0 et au tic 6 000', () => {
  const { monde, org } = colonie(SAIN);
  monde.etat.gisementsReveles[6] |= 1;
  assert.equal(org.retenue[5], 2, 'Piller au départ');
  // demande de 3 P par pouls, stock vide : Cueillir prend 2 par pouls, Récolter et Piller 3
  org.retenueSuivi[5 * SUIVI_LARGEUR + SU_DEMANDE_DER] = 3; org.etat.coeurs[0].tresor[1] = 0;
  const H = 10, p = k => prevoirColonie(monde, org, 5, k, H).parPouls;
  assert.deepEqual([p(0), p(1), p(2)], [2, 3, 3]);
  for (const tic of [0, 6000]) {
    monde.tic = tic;
    const fac = Math.min(1, (tic + 60 * H) / SAIN.a), f = k => fac * Math.min(1, H * p(k) / SAIN.quantite);
    const v = de(evaluerExpert(monde, 1), COMMANDES.retenue);
    assert.deepEqual(v.map(c => c.commande.cran), [0, 1]);
    assert.ok(proche(v[0].dA, f(0) - f(2), 1e-9), `tic ${tic} : ΔA(Cueillir) ${v[0].dA}, attendu ${f(0) - f(2)}`);
    assert.ok(v[0].dA < 0, `tic ${tic} : Cueillir prend moins`);
    assert.ok(proche(v[1].dA, 0, 1e-9), `tic ${tic} : ΔA(Récolter) ${v[1].dA}`);
    assert.ok(proche(v[0].V, 1000 * v[0].dA, 1e-9), `tic ${tic} : V ${v[0].V}`);
  }
  // Décision 90 (g) du cahier du J3 (mineur n1 de la seconde contre-épreuve de A1, contre-a1-b.md : « stock présent ignoré
  // sous sain », 0 échec sur 7) : l'essai pose aussi un stock non vide. Le corps porte déjà du P à l'entrée (réserves et
  // stocks de ses cellules, lus ici sur le monde) ; le trésor du cœur le complète à S = 72 P. Cueillir mène le stock à
  // 72 + 10 × 2 = 92, Piller à 72 + 10 × 3 = 102, borné à la quantité (100) : ΔA(Cueillir) = fac × (0,92 − 1) = −0,08 × fac.
  // Sans le stock présent, ΔA vaudrait fac × (0,2 − 0,3) = −0,1 × fac. (Ajout seul : rien de la forme d'avant n'est ôté.)
  const Pk = org.P;
  let cellules = 0;
  for (let q = 0; q < org.n; q++) {
    const i = org.liste[q];
    cellules += monde.provision[1][i] + (Pk.capacite[1] * monde.m[i] + Pk.capaciteVeine[1] * monde.vol[i]) * monde.phi[1][i] + monde.chantier[1][i];
  }
  assert.ok(cellules > 0 && cellules < 72, `P des cellules à l'entrée : ${cellules}`);
  const S = 72;
  org.etat.coeurs[0].tresor[1] = S - cellules;
  for (const tic of [0, 6000]) {
    monde.tic = tic;
    const fac = Math.min(1, (tic + 60 * H) / SAIN.a), f = k => fac * Math.min(1, (S + H * p(k)) / SAIN.quantite);
    const v = de(evaluerExpert(monde, 1), COMMANDES.retenue);
    assert.deepEqual(v.map(c => c.commande.cran), [0, 1]);
    assert.ok(proche(f(0) - f(2), -0.08 * fac, 1e-9), 'la borne de la quantité joue sous Piller');
    assert.ok(proche(v[0].dA, f(0) - f(2), 1e-9), `stock de ${S} P, tic ${tic} : ΔA(Cueillir) ${v[0].dA}, attendu ${f(0) - f(2)}`);
    assert.ok(proche(v[1].dA, 0, 1e-9), `stock de ${S} P, tic ${tic} : ΔA(Récolter) ${v[1].dA}`);
  }
});

test('A1 (4) : regler {garde} — les trois crans à l\'acte II ; gardeImposee ramène au cran imposé, forcé ; le cran reste candidat', () => {
  const { monde, org } = colonie(STOCK);
  const gardes = o => candidatsExpert(monde, 1, o).filter(c => c.code === COMMANDES.regler && c.commande.parametre === 'garde').map(c => c.commande.valeur);
  const tenue = org.etat.garde;
  assert.deepEqual(gardes({}), [0.45, 0.6, 0.8].filter(v => v !== tenue));
  const imp = evaluerExpert(monde, 1, { gardeImposee: 0.6 }).filter(c => c.code === COMMANDES.regler);
  assert.deepEqual(imp.filter(c => c.commande.parametre === 'garde').map(c => [c.commande.valeur, c.V]), [[0.6, Infinity]]);
  assert.ok(imp.some(c => c.commande.parametre === 'cran'), 'le cran reste candidat');
  assert.deepEqual(deciderExpert(monde, 1, { gardeImposee: 0.6 }), { type: 'regler', org: 1, parametre: 'garde', valeur: 0.6 });
  assert.throws(() => candidatsExpert(monde, 1, { gardeImposee: 0.5 }), RangeError);
});

test('A1 (5) : l\'expert pose au moins un deplacerCoeur sur chacune des graines 1 à 5 (scène de la sortie de L1, Le dédale n\'étant pas chargeable), et le cœur fait des pas commandés', () => {
  for (let graine = 1; graine <= 5; graine++) {
    const l = jouerPartieActe2({ source: lieuCouloir(), graine, automate: 'expert', duree: 1500 });
    assert.ok((l.commandes.deplacerCoeur ?? 0) >= 1, `graine ${graine} : ${JSON.stringify(l.commandes)}`);
    assert.ok(l.pasCoeur >= 1, `graine ${graine} : ${l.pasCoeur} pas`);
  }
});

// Contre-épreuve du lot A1 (docs/v2/j3/contre-a1.md, m2) : le § 7.1 demande « un essai de l'expert à Le dédale qui pose au
// moins un deplacerCoeur sur 5 graines » ; Le dédale vient du lot L2, qui dépend de A1, et A1 (5) se joue sur la scène de
// substitution (écart E1 de lot-a1.md). Cet essai est la lettre du § 7.1, armé pour L2 : tant que
// src/logique/lieux/dedale.json manque, il vérifie que l'arène refuse le lieu en nommant L2 (comme A1 (2) pour les lieux
// non livrés) ; dès que L2 pose les données, il joue l'expert à Le dédale sur les graines 1 à 5, sur toute la durée du
// lieu, et chacune doit poser au moins un deplacerCoeur et faire faire au cœur au moins un pas commandé. Mutation qui doit
// le faire échouer, à Le dédale : le candidat deplacerCoeur ôté (X1a).
test('A1 (5, dédale) : à Le dédale (lot L2), l\'expert pose au moins un deplacerCoeur sur chacune des graines 1 à 5 ; avant L2, le lieu est refusé en nommant L2', () => {
  if (!lieuChargeable('dedale')) {
    assert.throws(() => lireLieuActe2('dedale'), e => e instanceof RefusArene && /« dedale » n'est pas encore livré.*lot L2/.test(e.message));
    return;
  }
  const source = lireLieuActe2('dedale');
  for (let graine = 1; graine <= 5; graine++) {
    const l = jouerPartieActe2({ source, graine, automate: 'expert', lieu: 'dedale' });
    assert.ok((l.commandes.deplacerCoeur ?? 0) >= 1, `Le dédale, graine ${graine} : ${JSON.stringify(l.commandes)}`);
    assert.ok(l.pasCoeur >= 1, `Le dédale, graine ${graine} : ${l.pasCoeur} pas`);
  }
});
