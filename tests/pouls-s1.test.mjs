// Sprint S1, lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.16 et § 2.17 ; décision 151) : les champs 48 et 49 de la trame.
// Champ 48, « Échéances » (Int32, 8 lignes de 6 : genre, tDebut, tEffet, x, y, etat) : au lot S1-1c le genre 4 seul, la faim
// de chaque cœur du joueur, son compte k sur 3 et le tic de sa marche ; les autres genres viennent en T2. Champ 49, « Budget
// du pouls » (Float32 × 8), écrit en fin de pouls (tic ≡ 59 mod 60) : revenu, entretien et surplus de S (ceux du bilan), P
// stocké (la grandeur que lit l'objectif de Carmin), P pourri au dernier pouls, P en Citerne, pouls depuis lesquels le
// trésor S est plein (≥ 90 % du plafond), réservé. Aucune règle : l'empreinte ne change pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, prendreTrame, rendreTrame, mondeDe, instantanePartie, restaurerPartie } from '../src/jeu/partie.js';
import { empreinteMonde } from '../src/logique/monde.js';
import { stockCompte, evaluerActeII } from '../src/logique/lieux/objectifs-acte2.js';
import { porteeSeule } from '../src/logique/pointes.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { lireLieu } from './aides/s1.mjs';

const lecteur = creerLecteur(), VIDE48 = [0, 0, 0, 0, 0, 0];
/** Les champs 48 et 49 de la trame du dernier tic, copiés ; null sans trame. */
function champs(P) {
  const t = prendreTrame(P); if (t === null) return null;
  const v = lecteur.lire(t.buffer), r = { tic: v.tic, echeances: Array.from(v.echeances), budget: Array.from(v.budget) };
  rendreTrame(P, t.buffer); return r;
}
const lignes = c => Array.from({ length: 8 }, (_, r) => c.echeances.slice(6 * r, 6 * r + 6));

test('§ 3.1 : les champs 48 et 49 suivent le champ 50 ; leurs colonnes nommées ; fabrique puis lecteur, chaque valeur relue', () => {
  for (const [W, H] of [[2, 2], [104, 104], [120, 90]]) {
    const d = F.disposition(W, H), N = W * H, [e, b] = d.champs.slice(48);
    assert.deepEqual([e.numero, e.nom, e.titre, e.decalage, e.longueur], [48, 'echeances', 'Échéances', 78 * N + 17856, 192]);
    assert.deepEqual(e.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['echeances', 'Int32', 8, 6]]);
    assert.deepEqual([b.numero, b.nom, b.titre, b.decalage, b.longueur], [49, 'budget', 'Budget du pouls', 78 * N + 18048, 32]);
    assert.deepEqual(b.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), [['budget', 'Float32', 1, 8]]);
  }
  assert.deepEqual([F.EC_GENRE, F.EC_DEBUT, F.EC_EFFET, F.EC_X, F.EC_Y, F.EC_ETAT, F.EC_LARGEUR, F.EC_LIGNES], [0, 1, 2, 3, 4, 5, 6, 8]);
  assert.deepEqual([F.BP_REVENU, F.BP_ENTRETIEN, F.BP_SURPLUS, F.BP_STOCK_P, F.BP_POURRI_P, F.BP_CITERNE_P, F.BP_PLEIN, F.BP_SEUL, F.BP_LARGEUR], [0, 1, 2, 3, 4, 5, 6, 7, 8]);   // (154 c ; la colonne 7 était réservée, sans nom)
  // les genres du § 2.11, tous numérotés ; seul 4 est écrit au lot S1-1c
  assert.deepEqual(F.GENRES_ECHEANCE, { objectif: 1, ronde: 2, raid: 3, faim: 4, usure: 5, scelle: 6, verrou: 7, cran: 8, fin: 9, eclosion: 10 });
  assert.equal(F.disposition(2, 2).codes.genresEcheance, F.GENRES_ECHEANCE);
  const echeances = Array.from({ length: 8 }, (_, r) => Array.from({ length: 6 }, (_, c) => 100 * r + c)), budget = [1.5, -2, 3, 4.25, 5, 6, 7, 0];
  const v = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5, s1: { echeances, budget } }));
  assert.ok(v.echeances instanceof Int32Array && v.budget instanceof Float32Array);
  assert.deepEqual(Array.from(v.echeances), echeances.flat()); assert.deepEqual(Array.from(v.budget), budget);
  const vide = creerLecteur().lire(fabriquerTrame({ W: 10, H: 6, tic: 5 }));
  assert.ok(vide.echeances.every(x => x === 0) && vide.budget.every(x => x === 0), 'sans description : 0 partout');
});

/**
 * Éveil graine 1 où le cœur a toujours faim (le surplus demandé est hors d'atteinte), avec ses rythmes ; `des` : le tic où sa
 * faim commence, après un Appel au loin (sans lui, le cœur est déjà au plus près de ce que le corps absorbe et ne marche pas).
 * (Décision 155 c : sous la marche de faim, que Premier contact garde ; l'Éveil livré a le cœur en place, dont l'échéance sans date
 * est à coeur-155.test.mjs. Forme d'avant : le lieu tel quel, creerPartie(lireLieu('eveil'), …).)
 */
function affame({ periodePouls = 60, pasFaim = 60, des = 0 } = {}) {
  const { coeurFixe, ...marche } = lireLieu('eveil');
  const P = creerPartie(marche, { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  org.P.faimCoeur = -100;
  if (des > 0) soumettreJoueur(P, { type: 'appeler', x: 68, y: 52 });
  for (let t = 0; t < des; t++) avancerPartie(P, 1);
  org.P.faimCoeur = 100; org.P.periodePouls = periodePouls; org.P.pasFaim = pasFaim;
  return { P, M, org };
}

test('§ 2.16, faim : k sur 3 et le tic de la marche, annoncés dès le premier pouls de faim, tombent au tic où le cœur marche ; rien sans faim (pouls de 60 et 120 tics, pas de 60 et 30)', () => {
  for (const [periodePouls, pasFaim] of [[60, 60], [60, 30], [120, 60], [120, 30]]) {
    const { P, M, org } = affame({ periodePouls, pasFaim, des: 1200 }), nom = `pouls ${periodePouls}, pas ${pasFaim}`;
    const premiere = 1200 + 3 * periodePouls - 1, annonces = [];
    let marches = 0;
    for (let t = 1200; t < 1200 + 3 * periodePouls + 200; t++) {
      const attendue = annonces.length > 0 ? annonces.at(-1) : null;
      avancerPartie(P, 1);
      for (const e of evenements(P)) if (e.type === 'coeurDeplace' && e.org === 1 && e.cause === 'faim') {
        marches++;
        assert.equal(attendue[2], e.tic, `${nom} : la trame d'avant annonce la marche de ce tic`);
        assert.equal(attendue[5], e.tic === premiere ? 2 : 3, nom);
      }
      const c = champs(P); assert.ok(c !== null && c.tic === t);
      const [l, ...reste] = lignes(c), H = org.etat.coeurs[0], k = H.faim;
      assert.ok(reste.every(r => r.every(x => x === 0)), 'une ligne par cœur affamé');
      if (k === 0) { assert.deepEqual(l, VIDE48, `${nom}, tic ${t} : sans faim, aucune échéance`); continue; }
      assert.deepEqual([l[0], l[1], l[3], l[4], l[5]], [4, 1200 + periodePouls - 1, H.cellule % M.L, Math.floor(H.cellule / M.L), Math.min(k, 3)], `${nom}, tic ${t}`);
      if (k < 3) assert.equal(l[2], premiere, `${nom}, tic ${t} : k = ${k}, la marche est datée au troisième pouls`);
      else assert.ok(l[2] > t && l[2] <= t + pasFaim && l[2] % pasFaim === pasFaim - 1, `${nom}, tic ${t} : le pas suivant`);
      annonces.push(l);
    }
    assert.ok(marches >= 2, `${nom} : ${marches} marches`);
  }
});

test('§ 2.11 et § 2.16 : deux cœurs affamés font deux lignes, triées par tEffet, puis x ; une rivale affamée n\'en a pas ; l\'échéance n\'est pas une règle (même empreinte, trame lue ou non)', () => {
  const { P, M, org } = affame(), T = affame();
  for (let t = 0; t < 130; t++) { avancerPartie(P, 1); champs(P); avancerPartie(T.P, 1); }
  assert.equal(empreinteMonde(M), empreinteMonde(T.M));
  // un second cœur, au même corps, à gauche du premier, au même compte puis en avance d'un pouls
  const H = org.etat.coeurs[0]; let c2 = -1;
  for (let a = 0; a < org.n; a++) if (org.liste[a] % M.L < H.cellule % M.L) { c2 = org.liste[a]; break; }
  assert.ok(c2 >= 0); assert.equal(H.faim, 2);
  const poser = faim => { org.etat.coeurs.length = 1; org.etat.coeurs.push({ ...structuredClone(H), cellule: c2, faim }); };
  const x = i => i % M.L;
  // (refondu, décision 157 e : une marche ne se date que si le cœur a où aller) ce que le corps absorbe, mis à son bout droit ; sans
  // cela, le premier cœur est déjà à sa cible, et sa ligne ne date rien : −1, en tête
  const E = org.etat, bout = Array.from(org.liste.slice(0, org.n)).reduce((a, b) => (x(b) > x(a) ? b : a));
  assert.ok(x(bout) > x(H.cellule));
  assert.deepEqual(lignes(champs(T.P)).slice(0, 2).map(r => [r[0], r[2], r[3], r[5]]), [[4, -1, x(H.cellule), 2], [0, 0, 0, 0]], 'à sa cible : aucune marche datée');
  E.baryX = E.baryPoids * x(bout); E.baryY = E.baryPoids * Math.floor(bout / M.L);
  poser(1); avancerPartie(P, 1);
  let l = lignes(champs(P));
  assert.deepEqual(l.slice(0, 3).map(r => [r[0], r[2], r[3], r[5]]), [[4, 179, x(H.cellule), 2], [4, 239, x(c2), 1], [0, 0, 0, 0]], 'le plus tôt d\'abord');
  poser(2); avancerPartie(P, 1); l = lignes(champs(P));
  assert.deepEqual(l.slice(0, 3).map(r => [r[0], r[2], r[3], r[5]]), [[4, 179, x(c2), 2], [4, 179, x(H.cellule), 2], [0, 0, 0, 0]], 'à égalité, le plus à gauche');
  // Premier contact : le cœur d'Azur a faim, celui du joueur non
  const Q = creerPartie(lireLieu('contact'), { graine: 1 }), O = mondeDe(Q).organismes;
  O[2].P.faimCoeur = 100; O[1].P.faimCoeur = -100;
  for (let t = 0; t < 70; t++) { avancerPartie(Q, 1); l = lignes(champs(Q)); assert.ok(l.every(r => r.every(v => v === 0))); }
  assert.ok(O[2].etat.coeurs[0].faim >= 1);
});

// Le P stocké est celui de l'objectif : evaluerActeII, au même état, dit gagné pour ce stock, et manqué pour le double
// flottant qui le suit. C'est l'essai du § 4.3 (« à chaque fin de pouls d'une partie de 7 200 tics »).
const suivant = x => x + 2 ** (Math.floor(Math.log2(x)) - 52);
function objectifDit(M, org, quantite) {
  const L = { objectif: { type: 'stock', k: 1, quantite, colonies: 0, a: 0 }, etatObjectif: { progres: 0, depuis: 0, compte: 0 } };
  return evaluerActeII(M, L, org);
}

test('§ 2.17 : à Carmin (Scripté, graine 1, 7 200 tics), à chaque fin de pouls, le P stocké du champ 49 est la grandeur que lit l\'objectif ; revenu, entretien et surplus de S sont ceux du bilan ; P pourri et P en Citerne ceux de la logique ; entre deux fins de pouls, rien ne change', () => {
  let avant = null, pourriAvant = 0, pleins = 0, pouls = 0, citernes = 0, pourris = 0;
  // (le Scripté lit les trames : l'essai lit la sienne par `envelopper`, la prendre avant lui changerait la partie)
  const vues = { envelopper: (v, t) => { suivre(v, t); return v; } };
  let P = null;
  const suivre = (v, t) => {
    if (P === null) return;
    const c = { tic: v.tic, budget: Array.from(v.budget) }, M = mondeDe(P), org = M.organismes[1]; assert.equal(c.tic, t);
    // (refondu au lot S1-1f, décision 154 c : la colonne 7 n'est plus réservée, elle porte la règle de pousse, à chaque tic ; Carmin
    // donne pousseChoisie et part au cran 1 de Curiosité : 2. Formes d'avant : « new Array(8).fill(0) » et « …, pleins, 0] »)
    if (t % 60 !== 59) { assert.deepEqual(c.budget, avant ?? [0, 0, 0, 0, 0, 0, 0, c.budget[7]], `tic ${t}`); return; }
    const S = stockCompte(M, org, 1), Ci = stockCompte(M, org, 1, true), B = org.etat.bilan, cu = org.etat.cumul.perissable[1], H = org.etat.coeurs[0];
    const pl = plafondCoeur(M, org, 0, 0);
    pleins = H !== undefined && H.tresor[0] >= 0.9 * pl ? pleins + 1 : 0;
    assert.deepEqual(c.budget, [B.termes[0], B.termes[1], B.surplus[0], S, cu - pourriAvant, Ci, pleins, 3 - porteeSeule(M, org)].map(Math.fround), `tic ${t}`);
    if (S > 0) assert.deepEqual([objectifDit(M, org, S), objectifDit(M, org, suivant(S))], [1, F.CAUSES_PERTE.stockInsuffisant], `tic ${t} : l'objectif lit ce stock, au bit près`);
    if (Ci > 0) citernes++; if (cu > pourriAvant) pourris++;
    pouls++; avant = c.budget; pourriAvant = cu;
  };
  jouerScripte('carmin', { graine: 1, duree: 7200, options: vues, suivre: p => { P = p; } });
  // (refondu, lot T3-6, décision 256 : La moisson se juge à 9:00, la partie du Scripté y finit. Forme d'avant : « pouls, 120 »)
  assert.equal(pouls, 90); assert.ok(citernes > 0 && pourris > 0, `la partie a une Citerne (${citernes} pouls) et du P qui pourrit (${pourris} pouls)`);
});

test('§ 2.17 : à l\'acte I (un seul nutriment), les colonnes de P valent 0 ; le trésor plein se compte en pouls, à partir de 90 % du plafond, et repart de 0 dessous', () => {
  const P = creerPartie(lireLieu('eveil'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], pl = plafondCoeur(M, org, 0, 0);
  assert.ok(Number.isFinite(pl) && pl > 0);
  // le trésor posé juste avant la fin du pouls (le tic 59 peut y ajouter un prélèvement : loin sous 90 %, ou au plafond)
  const suite = [[0, 0], [1, 1], [1, 2], [0.95, 3], [0.8, 0], [1, 1]];
  suite.forEach(([part, attendu], p) => {
    for (let t = 0; t < 59; t++) avancerPartie(P, 1);
    org.etat.coeurs[0].tresor[0] = part * pl; avancerPartie(P, 1);
    const c = champs(P); assert.equal(c.tic, 60 * p + 59);
    assert.equal(c.budget[6], attendu, `pouls ${p}, trésor à ${100 * part} %`);
    assert.deepEqual([c.budget[3], c.budget[4], c.budget[5], c.budget[7]], [0, 0, 0, 3]);   // (154 c : 3, l'Éveil n'a pas la Curiosité ; avant, 0)
    assert.deepEqual(c.budget.slice(0, 3), [org.etat.bilan.termes[0], org.etat.bilan.termes[1], org.etat.bilan.surplus[0]]);
  });
});

test('§ 2.17 : le budget est dans l\'état, hors de l\'empreinte — une partie restaurée au milieu d\'un pouls garde le champ 49 et finit le pouls comme l\'originale ; une sauvegarde d\'avant le champ repart sans compter le P déjà pourri', () => {
  const jouer = (P, n) => { let c = null; for (let t = 0; t < n; t++) { avancerPartie(P, 1); c = champs(P) ?? c; } return c; };
  const A = creerPartie(lireLieu('carmin'), { graine: 1 }); jouer(A, 1535);
  const org = mondeDe(A).organismes[1];
  assert.ok(org.etat.cumul.perissable[1] > 0 && org.etatJ2.budget.length === 9);
  const e0 = empreinteMonde(mondeDe(A)), s = JSON.parse(JSON.stringify(instantanePartie(A)));
  const garde = org.etatJ2.budget.slice(); org.etatJ2.budget[3] += 7; assert.equal(empreinteMonde(mondeDe(A)), e0, 'hors de l\'empreinte');
  for (let a = 0; a < 9; a++) org.etatJ2.budget[a] = garde[a];
  const B = restaurerPartie(lireLieu('carmin'), structuredClone(s));
  const cA = jouer(A, 1), cB = jouer(B, 1); assert.deepEqual(cB.budget, cA.budget); assert.ok(cA.budget[3] > 0);
  // la même sauvegarde sans la clé, comme celle d'un joueur d'avant ce lot
  const vieux = structuredClone(s); let otees = 0;
  (function oter(o) { if (o === null || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (k === 'budget' && Array.isArray(o[k]) && o[k].length === 9) { delete o[k]; otees++; } else oter(o[k]); } })(vieux);
  assert.ok(otees >= 1);
  const C = restaurerPartie(lireLieu('carmin'), vieux), cuC = mondeDe(C).organismes[1].etat.cumul.perissable, avant = cuC[1];
  const fA = jouer(A, 24), fB = jouer(B, 24), fC = jouer(C, 25);
  assert.equal(fA.tic, 1559); assert.deepEqual(fB.budget, fA.budget); assert.ok(fA.budget[4] > 0);
  assert.equal(fC.budget[4], Math.fround(cuC[1] - avant), 'le P pourri depuis la reprise seulement'); assert.ok(fC.budget[4] < fA.budget[4]);
  assert.deepEqual([...fC.budget.slice(0, 4), fC.budget[5]], [...fA.budget.slice(0, 4), fA.budget[5]]);
  assert.equal(empreinteMonde(mondeDe(B)), empreinteMonde(mondeDe(A))); assert.equal(empreinteMonde(mondeDe(C)), empreinteMonde(mondeDe(A)));
});

test('§ 2.17 : docs/v2/trame.md décrit les champs 48 et 49, chaque colonne par son nom', () => {
  const doc = readFileSync(new URL('../docs/v2/trame.md', import.meta.url), 'utf8');
  for (const mot of ['`echeances`', '`budget`', '17 856 + 78N', '18 048 + 78N', 'revenu S', 'P stocké', 'P pourri', 'P en Citerne', 'tEffet']) assert.ok(doc.includes(mot), mot);
});
