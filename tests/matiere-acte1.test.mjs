// J2-13, matière exacte de l'acte I (cahier du jalon 2, § 3.10.11 ; § 7.2, tâche 8 du lot 0a). Sur les scènes d'essai des
// transferts neufs de l'acte I (contact, coupe étrangère, Poussée, Rendre, Dévorer, expression, et le scalpel fabriqué),
// à CHAQUE tic :
// - l'invariant par nutriment : sol + Σ mt + stocks + réserves + chantiers + trésors (poussee.reste compris) + brûlé +
//   sorti − apporté = constante, à 1e-12 en relatif ;
// - le bilan de chaque organisme : sa matière moins celle de son départ égale la somme de ses quatre termes (Revenu,
//   Entretien, Pertes, Échanges), recalculés depuis ses cumuls, à 1e-12 (chaque transfert a sa ligne : un transfert sans
//   ligne fait apparaître un écart) ; chaque ligne L0 à L7 égale son recalcul ; à chaque fin de pouls, surplus affiché =
//   somme des termes affichés, compteur arrondi entre −2 et +2 S, et les Échanges du pouls = la variation des transferts
//   du contact (reçu − cédé + moitié au sol − dépense) ;
// - la correction par corps : une coupe au tic t ≢ 9 (mod 10), à l'étape 2, ou un prélèvement du scalpel, et le transport
//   du même tic (du tic suivant pour le scalpel) ne déplace aucune matière d'une part à l'autre : chacune ne change que
//   par ses propres flux, à 1e-12.
// Les mutations essayées (une ligne de transfert faussée fait échouer ces essais) sont au rapport du lot
// (docs/v2/j2/lot-0a.md, section de la tâche 8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import * as CORPS from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { transporter } from '../src/logique/transport.js';
import { sceneContact } from '../src/logique/scenes.js';
import { LIBRE } from '../src/logique/intention.js';
import { pousser } from '../src/logique/poussee.js';
import { mondeDessin, veine, grain, coeur, passer, poserArete, parType } from './aides-structures.mjs';

const { creerCorps, naitre } = CORPS;
const TOL = 1e-12;
const exec = (monde, c) => monde.executeurs[c.type](monde, c);
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);

// ---------------------------------------------------------------- le recalcul

/** La matière de `org` pour le nutriment k, recomptée depuis l'état : stock mobile, réserves, chantiers, tissu, trésors. */
function matiereDe(monde, org, k) {
  const P = org.P, liste = org.liste;
  let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a], mi = monde.m[i];
    s += (P.capacite[k] * mi + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i] + P.composition[k] * mi;
  }
  for (const H of org.etat.coeurs) s += H.tresor[k];
  if (k === 0) for (const p of monde.etatJ2.poussees) if (p.org === org.id) s += p.reste;
  return s;
}

/** Les lignes L0 à L7 et les quatre termes de `org`, recalculés depuis ses cumuls (cahier du jalon 1, § 5.1 ; § 3.10.1). */
function termes(org, k) {
  const cu = org.etat.cumul, cx = org.etatJ2.contact;
  const l0 = cu.extraitGisement[k], l1 = cu.extrait[k] - l0, l2 = cu.entretien[k], l3 = cu.pompe[k], l4 = cu.pertes[k];
  const l5 = cu.faim[k] + cu.perissable[k], l6 = cu.tropPlein[k] + cu.gaspille[k], l7 = cu.detritus[k] + cx.sol[k];
  const tR = l0 + l1, tE = 0 - (l2 + l3), tP = 0 - (l4 + l5 + l6 + l7), tX = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k];
  const echelle = Math.abs(l0) + Math.abs(l1) + l2 + l3 + l4 + l5 + l6 + l7 + cx.recu[k] + cx.cede[k] + cu.depense[k] + cx.sol[k];
  return { lignes: [l0, l1, l2, l3, l4, l5, l6, l7], tR, tE, tP, tX, somme: tR + tE + tP + tX, echelle };
}

/**
 * Le suivi d'une scène : `verifier(quoi)` après chaque tic. Rend aussi le pire écart relevé de chaque sorte.
 * `orgs` : les organismes suivis (par défaut, tous).
 */
function suivi(monde, orgs = monde.organismes.slice(1)) {
  const K = monde.K, M0 = [], pire = { monde: 0, bilan: 0, lignes: 0, arrondi: 0, echanges: 0 }, tX0 = new Map();
  for (let k = 0; k < K; k++) M0.push(matiere(monde, k));
  const finsDePouls = { n: 0 };
  // (entreTics : vérifié entre deux tics, juste après un acte appliqué hors de avancer ; les lignes écrites par l'étape des
  // bilans ne sont pas encore à jour, seules la matière et l'identité du bilan se vérifient)
  function verifier(quoi, entreTics = false) {
    for (let k = 0; k < K; k++) {
      const e = Math.abs(matiere(monde, k) - M0[k]) / Math.max(1, Math.abs(M0[k]));
      pire.monde = Math.max(pire.monde, e);
      assert.ok(e <= TOL, `${quoi}, tic ${monde.tic}, nutriment ${k} : matière du monde, écart relatif ${e}`);
    }
    const fin = !entreTics && monde.tic > 0 && (monde.tic - 1) % 60 === 59;   // le tic qui vient de jouer était une fin de pouls
    if (fin) finsDePouls.n++;
    for (const org of orgs) {
      const B = org.etat.bilan;
      if (B.depart < 0) continue;   // (bilan pas encore ouvert : son premier tic)
      for (let k = 0; k < K; k++) {
        const t = termes(org, k), M = matiereDe(monde, org, k), m0 = B.matiere0[k];
        const r = Math.abs(M - m0 - t.somme) / Math.max(1, Math.abs(M), Math.abs(m0), t.echelle);
        pire.bilan = Math.max(pire.bilan, r);
        assert.ok(r <= TOL, `${quoi}, tic ${monde.tic}, org ${org.id}, nutriment ${k} : matière ${M} − départ ${m0} ≠ somme des termes ${t.somme} (écart relatif ${r})`);
        // chaque ligne L0 à L7 égale son recalcul (hors des fins de pouls, où l'expression passe après les bilans)
        if (!fin && !entreTics) for (let l = 0; l < 8; l++) {
          const v = B.cumul[k * 8 + l], w = t.lignes[l], d = Math.abs(v - w) / Math.max(1, Math.abs(w));
          pire.lignes = Math.max(pire.lignes, d);
          assert.ok(d <= TOL, `${quoi}, tic ${monde.tic}, org ${org.id}, ligne L${l} : ${v} pour ${w}`);
        }
        if (fin) {
          const c = k * 4, s = B.termes[c] + B.termes[c + 1] + B.termes[c + 2] + B.termes[c + 3];
          assert.equal(B.surplus[k], s, `${quoi}, tic ${monde.tic}, org ${org.id} : surplus affiché = somme des termes affichés`);
          pire.arrondi = Math.max(pire.arrondi, Math.abs(B.arrondi[k]));
          assert.ok(B.arrondi[k] >= -2 && B.arrondi[k] <= 2, `${quoi}, tic ${monde.tic}, org ${org.id} : arrondi ${B.arrondi[k]}`);
          // les Échanges du pouls : la variation des transferts du contact (signés) et de la dépense
          const cle = org.id * 8 + k, avant = tX0.has(cle) ? tX0.get(cle) : 0, d = Math.abs(B.echanges[k] - (t.tX - avant)) / Math.max(1, Math.abs(t.tX));
          pire.echanges = Math.max(pire.echanges, d);
          assert.ok(d <= TOL, `${quoi}, tic ${monde.tic}, org ${org.id} : Échanges du pouls ${B.echanges[k]} pour ${t.tX - avant}`);
          tX0.set(cle, t.tX);
        }
      }
    }
  }
  return { verifier, pire, finsDePouls };
}

function jouer(monde, n, s, quoi, apres = () => {}) {
  for (let t = 0; t < n; t++) { avancer(monde); s.verifier(quoi); apres(t); }
}

// ---------------------------------------------------------------- les scènes

/** Le joueur, un carré 5 × 5 en x 8..12, y 13..17, cœur en (10, 15), et une queue en y = 15 de x = 13 à `queue`. */
function sceneCarre({ tresor = 50, queue = 12, surcharges = {} } = {}) {
  const W = 40, H = 30, monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges });
  const ix = (x, y) => y * W + x;
  for (let y = 13; y <= 17; y++) for (let x = 8; x <= 12; x++) naitre(monde, a, ix(x, y), 1);
  for (let x = 13; x <= queue; x++) naitre(monde, a, ix(x, 15), 1);
  placerCoeur(monde, a, ix(10, 15));
  a.etat.coeurs[0].tresor[0] = tresor;
  return { monde, a, ix };
}

test('J2-13 : contact — matière à 1e-12 à chaque tic ; chaque organisme rend ses lignes ; reçu, cédé et moitié au sol dans les Échanges, signés', () => {
  const { monde, orgs } = sceneContact({ graine: 1 });
  const s = suivi(monde);
  let pas = 0;
  jouer(monde, 1200, s, 'contact', () => { if (monde.tic % 10 === 2 && orgs.some(o => o.etatJ2.contact.cede[0] > 0)) pas++; });
  assert.ok(pas > 10, `des pas de contact ont transféré (${pas})`);
  for (const o of orgs) {
    const c = o.etatJ2.contact;
    assert.ok(c.recu[0] > 0 && c.cede[0] > c.sol[0] && c.sol[0] > 0, `org ${o.id} : reçu ${c.recu[0]}, cédé ${c.cede[0]}, sol ${c.sol[0]}`);
  }
  assert.ok(s.finsDePouls.n >= 19, 'les fins de pouls ont été vérifiées');
});

test('J2-13 : coupe étrangère — la matière des cellules ôtées au sol, aux Pertes (L7) de la souche coupée, à 1e-12', () => {
  const W = 40, monde = creerMonde({ largeur: W, hauteur: 30, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  const ix = (x, y) => y * W + x;
  for (const [x, y] of [[5, 15], [19, 10]]) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(5, 15));
  for (let x = 15; x <= 25; x++) naitre(monde, b, ix(x, 15), 1);
  placerCoeur(monde, b, ix(25, 15));
  const s = suivi(monde);
  jouer(monde, 13, s, 'coupe étrangère, avant');
  const d0 = b.etat.cumul.detritus[0];
  exec(monde, { type: 'couper', org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  assert.deepEqual(refus(monde), []);
  assert.ok(b.etat.cumul.detritus[0] > d0, 'les cellules coupées sont aux Pertes de la souche coupée');
  s.verifier('coupe étrangère, au coup', true);
  jouer(monde, 120, s, 'coupe étrangère');
});

// (Refondu à la décision 182 (a) du J3, § 0.64 : la Poussée paie ses cellules une à une ; au raid de Carmin, le trésor passe encore au reste. Forme d'avant : la même par la commande)
test('J2-13 : Poussée — chaque cellule passe du trésor au chantier de sa voisine ; au raid, le trésor passe au reste puis au stock du cœur ; sans ligne (transfert interne), matière et bilan à 1e-12', () => {
  for (const raid of [false, true]) {
    const { monde, a } = sceneCarre({ tresor: 50 });
    exec(monde, { type: 'appeler', org: 1, x: 20, y: 15, typeAppel: 'etendue' });
    const n = a.etat.intentions[0].n;
    a.etat.jetons[1].etat = LIBRE;
    const s = suivi(monde);
    jouer(monde, 3, s, 'Poussée, avant');
    if (raid) pousser(monde, { type: 'pousser', org: 1, epingle: n }, 40); else exec(monde, { type: 'pousser', org: 1, epingle: n });
    assert.deepEqual(refus(monde), []);
    const p = monde.etatJ2.poussees.find(x => x.org === 1);
    assert.ok(p && (raid ? p.reste > 0 : p.n > 0), 'la Poussée est lancée');
    s.verifier('Poussée, lancée', true);
    jouer(monde, 40, s, 'Poussée'); assert.ok(raid || p.paye > 0, 'elle a payé'); jouer(monde, 80, s, 'Poussée');
    assert.ok(Math.abs(p.reste) <= 1e-12, 'tout est versé');
  }
});

test('J2-13 : Rendre — m ← m − dt·m/τM, 0,8 à la réserve, le reste brûlé aux Pertes ; matière et bilan à 1e-12', () => {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30);
  veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05);
  for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  const r = passer(d, 3), V = parType(r, 'declin')[0];
  assert.ok(V, 'une Veine en déclin visible');
  const monde = d.monde, s = suivi(monde);
  avancer(monde); s.verifier('Rendre, avant');
  const p0 = d.org.etat.cumul.pertes[0];
  exec(monde, { type: 'rendre', org: 1, structure: V.id ?? 'VD1' });
  assert.deepEqual(refus(monde), []);
  jouer(monde, 200, s, 'Rendre');
  assert.ok(d.org.etat.cumul.pertes[0] > p0, 'la part brûlée de Rendre est aux Pertes');
});

test('J2-13 : Dévorer — les cellules et les trésors de la souche en lysat au sol, à ses Pertes (L7) ; matière et bilan à 1e-12', () => {
  const W = 30, monde = creerMonde({ largeur: W, hauteur: 15, graine: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'azur', surcharges: { gExploratrice: 0 } });
  b.etatJ2.souche = 2;
  const ix = (x, y) => y * W + x;
  for (let y = 5; y <= 9; y++) for (let x = 3; x <= 16; x++) {
    const org = x <= 9 ? a : b, m = x <= 9 ? 1 : 3, i = ix(x, y);
    naitre(monde, org, i, m); monde.phi[0][i] = 0.5; monde.provision[0][i] = 0.2 * m;
  }
  placerCoeur(monde, a, ix(4, 7)); placerCoeur(monde, b, ix(11, 7));
  b.etat.coeurs[0].tresor[0] = 7;
  const s = suivi(monde);
  jouer(monde, 30, s, 'Dévorer, avant');
  const l = monde.etatJ2.mercis[0]; l.org = 2; l.coeur = 0; l.attaquant = 1; l.fin = monde.tic + 100; l.compte = 6;
  const d0 = b.etat.cumul.detritus[0];
  soumettre(monde, { type: 'traiter', org: 1, cible: 2, acte: 'devorer' });
  avancer(monde);
  assert.deepEqual(refus(monde), []);
  assert.equal(b.n, 0, 'la souche est dévorée');
  assert.ok(b.etat.cumul.detritus[0] > d0, 'le lysat est aux Pertes de la souche');
  s.verifier('Dévorer, au tic');
  jouer(monde, 60, s, 'Dévorer');
});

test('J2-13 : expression — le prix (40 S à l\'acte I) pris au trésor et brûlé, aux Pertes (L4) ; matière et bilan à 1e-12', () => {
  const { monde, a } = sceneCarre({ tresor: 45 });
  a.etatJ2.expressionEnAttente = { locus: 0, allele: 3 };
  const s = suivi(monde), p0 = a.etat.cumul.pertes[0];
  let vu = false;
  jouer(monde, 130, s, 'expression', () => { vu = vu || monde.evenements.some(e => e.type === 'expression'); });
  assert.ok(vu, 'l\'expression a eu lieu');
  assert.ok(a.etat.cumul.pertes[0] - p0 >= 40, 'le prix est aux Pertes');
});

test('J2-13 : scalpel fabriqué — la matière des cellules prélevées (mt, stocks, réserves, chantiers) va à sorti[k], aux Pertes du joueur ; la cellule meurt sans recyclage ni sol', () => {
  const sortirCellule = CORPS.sortirCellule;
  assert.equal(typeof sortirCellule, 'function', 'corps.js exporte sortirCellule');
  const { monde, a, ix } = sceneCarre({ queue: 20 });
  const s = suivi(monde);
  jouer(monde, 23, s, 'scalpel, avant');
  const P = a.P, zone = [ix(14, 15), ix(15, 15), ix(16, 15)];
  const contenu = zone.reduce((t, i) => t + P.composition[0] * monde.m[i] + (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i]
    + monde.provision[0][i] + monde.chantier[0][i], 0);
  const sol0 = zone.map(i => monde.reserve[0][i]), S0 = monde.etatJ2.sorti[0], p0 = a.etat.cumul.pertes[0], b0 = monde.brule[0], n0 = a.n;
  for (const i of zone) sortirCellule(monde, a, i);
  assert.equal(a.n, n0 - 3, 'les trois cellules sont mortes');
  zone.forEach((i, z) => { assert.equal(monde.proprio[i], 0); assert.equal(monde.reserve[0][i], sol0[z], 'rien au sol'); });
  assert.ok(Math.abs(monde.etatJ2.sorti[0] - S0 - contenu) <= TOL * (1 + contenu), `sorti ${monde.etatJ2.sorti[0] - S0} pour ${contenu}`);
  assert.ok(Math.abs(a.etat.cumul.pertes[0] - p0 - contenu) <= TOL * (1 + contenu), 'aux Pertes du joueur');
  assert.equal(monde.brule[0], b0, 'rien n\'est brûlé');
  s.verifier('scalpel, au prélèvement', true);
  jouer(monde, 120, s, 'scalpel');
});

// ---------------------------------------------------------------- la correction par corps

/**
 * Un joueur sans aucune perte (ni entretien, ni périssable, ni coût de la pompe) et sans sol sous lui : la matière de
 * chaque part de son corps ne change que par des transferts internes, et doit être la même avant et après le transport.
 * Les concentrations sont posées inégales (un gradient), pour que le solveur, arrêté à sa tolérance, laisse un résidu.
 */
function sceneSansPerte() {
  const r = sceneCarre({ queue: 24, tresor: 5, surcharges: { entretien: [0], entretienVeine: [0], perte: [0], coutPompe: 0 } });
  const { monde, a } = r;
  for (let q = 0; q < a.n; q++) {
    const i = a.liste[q], x = i % monde.L, y = (i / monde.L) | 0;
    monde.phi[0][i] = 0.2 + 0.05 * ((x * 7 + y * 3) % 11); monde.provision[0][i] = 0.1 + 0.02 * (x % 5); monde.m[i] = 1 + 0.1 * (y % 3);
  }
  for (let e = 0; e < monde.D.length; e++) if (monde.D[e] > 0) monde.D[e] = 2 + (e % 7);
  return r;
}

/** Les parts du corps de `org` (composantes par les pas ouverts, la règle des arêtes du transport) : liste de listes. */
function parts(monde, org) {
  const vu = new Map(), res = [];
  for (let a = 0; a < org.n; a++) {
    const i0 = org.liste[a]; if (vu.has(i0)) continue;
    const p = [i0]; vu.set(i0, res.length);
    for (let h = 0; h < p.length; h++) {
      const i = p[h];
      for (let d = 0; d < 8; d++) {
        const j = i + monde.voisin[d], ca = i + monde.pasX[d], cb = i + monde.pasY[d], pa = monde.proprio[ca], pb = monde.proprio[cb];
        const ouvert = (monde.mur[ca] | monde.mur[cb]) === 0 && (pa === 0 || pa === org.id) && (pb === 0 || pb === org.id);
        if (monde.proprio[j] === org.id && !vu.has(j) && ouvert) { vu.set(j, res.length); p.push(j); }
      }
    }
    res.push(p);
  }
  return res;
}
function matierePart(monde, org, p) {
  const P = org.P, dans = new Set(p);
  let s = 0;
  for (const i of p) s += (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i] + monde.provision[0][i] + monde.chantier[0][i] + P.composition[0] * monde.m[i];
  for (const H of org.etat.coeurs) if (dans.has(H.cellule)) s += H.tresor[0];
  return s;
}
function transportSansFuite(monde, org, quoi) {
  const P = parts(monde, org);
  assert.equal(P.length, 2, `${quoi} : le corps est en deux parts`);
  const avant = P.map(p => matierePart(monde, org, p)), b0 = monde.brule[0];
  transporter(monde);
  assert.equal(monde.brule[0], b0, `${quoi} : rien n'est brûlé`);
  P.forEach((p, a) => {
    const apres = matierePart(monde, org, p), e = Math.abs(apres - avant[a]) / Math.max(1, avant[a]);
    assert.ok(e <= TOL, `${quoi}, part ${a} (${p.length} cellules) : ${avant[a]} avant, ${apres} après le transport (écart relatif ${e})`);
  });
}

test('J2-13 : correction par corps — une coupe au tic t ≢ 9 (étape 2), puis le transport du tic : aucune matière ne passe d\'une part à l\'autre', () => {
  const { monde, a, ix } = sceneSansPerte();
  monde.tic = 13;
  assert.equal(parts(monde, a).length, 1);
  const s0 = ix(17, 15);
  exec(monde, { type: 'couper', org: 1, x0: 17, y0: 13, x1: 17, y1: 17 });
  assert.deepEqual(refus(monde), []);
  assert.equal(monde.proprio[s0], 0, 'la queue est coupée');
  transportSansFuite(monde, a, 'coupe au tic 13');
});

test('J2-13 : correction par corps — au tic qui suit un prélèvement du scalpel, le transport ne déplace aucune matière entre les deux parts', () => {
  const sortirCellule = CORPS.sortirCellule;
  assert.equal(typeof sortirCellule, 'function', 'corps.js exporte sortirCellule');
  const { monde, a, ix } = sceneSansPerte();
  monde.tic = 24;
  for (const x of [16, 17, 18]) sortirCellule(monde, a, ix(x, 15));
  monde.tic = 25;
  transportSansFuite(monde, a, 'scalpel au tic 24');
});

// Correction après la contre-épreuve du lot corps (défaut 6) : « De même au tic qui suit […] une mort par contact »
// (J2-13). Un organisme de souche 2 (Azur) borde la queue du joueur en (16..18, 14) et (16..18, 16), son livre plein sur
// ces cellules ; les trois cellules de la queue en (16..18, 15) sont maigres. Le pas de contact du tic 21 (étape 11,
// tic ≡ 1, contact.js) les tue : le corps du joueur est en deux parts ; le transport du tic 22 ne déplace aucune matière de
// l'une à l'autre.
test('J2-13 : correction par corps — au tic qui suit une mort par contact, le transport ne déplace aucune matière entre les deux parts', () => {
  const { monde, a, ix } = sceneSansPerte();
  const b = CORPS.creerCorps(monde, { nom: 'azur', surcharges: { entretien: [0], entretienVeine: [0], perte: [0], coutPompe: 0 } });
  b.etatJ2.souche = 2;
  for (const y of [14, 16]) for (const x of [16, 17, 18]) { const i = ix(x, y); CORPS.naitre(monde, b, i, 1); monde.phi[0][i] = 0.6; b.livre[i] = 3; }
  for (const x of [16, 17, 18]) monde.m[ix(x, 15)] = 0.09;
  assert.equal(parts(monde, a).length, 1, 'un seul corps avant le contact');
  monde.tic = 21;
  const pas = monde.etapes.find(e => e.nom === 'contacts');
  assert.ok(pas && pas.periode === 10 && pas.phase === 1, 'le pas de contact tombe au tic ≡ 1');
  const mortes0 = a.etatJ2.contact.mortes;
  pas.fonction(monde);
  assert.ok(a.etatJ2.contact.mortes - mortes0 >= 1, `des cellules du joueur sont mortes par contact (${a.etatJ2.contact.mortes - mortes0})`);
  assert.equal(monde.proprio[ix(17, 15)], 0, 'la queue est tranchée par le contact');
  // (l'attaquante se retire ensuite — ses cellules meurent, leur matière au sol, hors des parts du joueur — pour que le
  // transport du tic 22 n'ait aucun flux propre de contact, le puits du contact κ ; la correction seule est jugée)
  for (const y of [14, 16]) for (const x of [16, 17, 18]) if (monde.proprio[ix(x, y)] === b.id) CORPS.mourir(monde, b, ix(x, y));
  // (et le sol que le contact a laissé sous les cellules du joueur — la moitié « combat » — est ôté, comme dans la scène
  // sans perte, qui n'a pas de sol sous le joueur : sans quoi l'extraction, flux propre d'une part, la changerait)
  for (let q = 0; q < a.n; q++) monde.reserve[0][a.liste[q]] = 0;
  monde.tic = 22;
  transportSansFuite(monde, a, 'mort par contact au tic 21');
});
