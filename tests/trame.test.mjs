// PLASMODE v2 — l'écriture de la trame (cahier du jalon 1, § 3.5, § 3.6 et § 7.5, tâche 3) : taille, aller-retour
// écriture → lecteur de B0 champ par champ contre le monde, numéros des gisements du lieu, événements codés et reportés,
// structures visibles et tronçons épais, Lobe gras de la trame (lobeDe, B0) contre lobeGras sur le monde.
// Les valeurs attendues sont recalculées ici depuis le monde, sans passer par trame.js.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import { creerEcrivain, ecrireTrame, validerEvenements, evenementsEnAttente } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { lobeDe, LOBE_MAX } from '../src/interface/vue-ecran.js';
import {
  tailleTrame, EVENEMENTS, COMMANDES, RAISONS, GENRES, TYPES_STRUCTURE, CLASSES_STRUCTURE, CAUSES_PERTE, CAUSES_DEPLACEMENT,
  DEBORDEMENTS, OBJECTIFS, cleSelection, coderStructure, coderEtat, coderTenu, VIDE, disposition,
} from '../src/logique/trame-format.js';
import { lobeGras, plafondCoeur } from '../src/logique/coeur.js';
import { tache } from '../src/logique/sol.js';
import { TYPES } from '../src/logique/structures/types.js';
import { NF, P_TYPE, P_NUM, P_CONFIRME, P_LATENT, P_ETEINTE, P_CLASSE, P_DEB, P_N, P_MANQUES, P_A, E_NPISTES } from '../src/logique/structures/etat.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const f32 = v => Math.fround(v);

// Une partie d'Éveil, graine 1, avec deux Appels (F1 au tic 0, une étendue au tic 200).
function partieEveil() {
  const monde = chargerLieu(eveil(), { graine: 1 });
  return {
    monde,
    tic(t) {
      if (t === 0) soumettre(monde, { type: 'appeler', org: 1, x: 68, y: 52, typeAppel: 'gisement' });
      if (t === 200) soumettre(monde, { type: 'appeler', org: 1, x: 40, y: 60, typeAppel: 'etendue' });
      if (t === 300) soumettre(monde, { type: 'appeler', org: 1, x: 3, y: 3, typeAppel: 'etendue' });   // un mur : refus « invalide »
      avancer(monde);
    },
  };
}

// L'événement e du monde, codé selon le § 3.6 (null s'il n'est pas du joueur) : [type, a1, a2, a3].
function coder(e, L) {
  if (e.org !== undefined && e.org !== 0 && e.org !== 1) return null;
  const T = EVENEMENTS[e.type];
  assert.ok(T, `événement sans code : ${e.type}`);
  switch (e.type) {
    case 'gisementRevele': return [T, e.gisement - 1, e.org, 0];
    case 'gisementAtteint': return [T, e.numero - 1, e.org, 0];
    case 'gisementEpuise': return [T, e.numero - 1, 0, 0];
    case 'intentionAtteinte': return [T, e.epingle, e.org, e.y * L + e.x];
    case 'coupe': return [T, e.org, e.cellules, (e.partiel ? 1 : 0) + (e.attaquant > 1 ? 2 * e.attaquant : 0)];   // (215 d, T2b-9) et la rivale qui a coupé ; forme d'avant : le bit de la coupe partielle seul
    case 'delie': return [T, e.org, e.corps, e.cellules];
    case 'coeurAffame': return [T, e.coeur, e.cible, e.org];
    case 'coeurDeplace': return [T, e.coeur, e.vers, CAUSES_DEPLACEMENT[e.cause]];
    case 'coeurRepu': return [T, e.coeur, e.k, e.org];
    case 'coeurProvisoire': return [T, e.coeur, e.cellule, e.org];
    case 'coeurFondu': return [T, e.coeur, e.recoit, e.org];
    case 'coeurPerdu': return [T, e.coeur, e.cellule, e.org];
    case 'organismeMort': return [T, e.org, 0, 0];
    case 'refus': return [T, Object.hasOwn(COMMANDES, e.commande ?? '') ? COMMANDES[e.commande] : COMMANDES.autre, e.code, e.epingle | 0];
    case 'structure': {
      const t = e.structure === null ? 0 : TYPES_STRUCTURE[e.structure], c = e.structure === null ? 0 : CLASSES_STRUCTURE[t].indexOf(e.classe);
      return [T, GENRES[e.genre], e.numero | 0, e.structure === null ? 0 : coderStructure(t, c)];
    }
    case 'debordement': return [T, DEBORDEMENTS[e.debordement], e.org, 0];
    case 'objectifAtteint': return [T, OBJECTIFS[e.objectif], e.progres, 0];
    case 'floconTenu': return [T, e.gisement - 1, 0, 0];
    case 'premierTronc': return [T, e.identite, e.puce, 0];
    case 'lieuGagne': return [T, 0, 0, 0];
    case 'lieuPerdu': return [T, CAUSES_PERTE[e.cause], 0, 0];
    default: assert.fail(`événement inconnu : ${e.type}`);
  }
}

// Compare la vue `v` (lue d'une trame écrite après le tic monde.tic − 1) au monde, champ par champ.
function comparer(v, monde) {
  const org = monde.organismes[1], { L: W, H, N } = monde, tic = monde.tic - 1, L = monde.etat.lieu, G = monde.etat.gisements;
  assert.equal(v.tic, tic); assert.equal(v.pouls, Math.floor(tic / 60)); assert.equal(v.W, W); assert.equal(v.H, H);
  let vivantes = 0; for (let o = 1; o < monde.organismes.length; o++) vivantes += monde.organismes[o].n;
  assert.equal(v.vivantes, vivantes);
  for (let i = 0; i < N; i++) {
    const a = monde.proprio[i] === 1;
    const att = a ? [monde.m[i], monde.sat[i], Math.max(0, 1 - (tic - monde.ne[i]) / 12), monde.provision[0][i]] : [0, 0, 0, 0];
    for (let c = 0; c < 4; c++) assert.equal(v.cellules[4 * i + c], f32(att[c]), `cellule ${i}, colonne ${c}`);
    assert.equal(v.proprio[i], monde.mur[i] ? 255 : monde.proprio[i], `propriétaire ${i}`);
    for (let k = 0; k < 4; k++) {
      const x = i % W + [1, 0, 1, -1][k], y = ((i / W) | 0) + [0, 1, 1, 1][k], j = y * W + x, e = 4 * i + k;
      const arete = a && x >= 0 && x < W && y < H && monde.proprio[j] === 1;
      assert.equal(v.veines[8 * i + k], arete ? f32(monde.D[e]) : 0, `D ${i} ${k}`);
      assert.equal(v.veines[8 * i + 4 + k], arete ? f32(monde.Qm[0][e]) : 0, `Qm ${i} ${k}`);
    }
    assert.equal(v.revele[i], org.revele[i]);
    assert.equal(v.resteSol[i], org.revele[i] ? f32(monde.reserve[0][i]) : 0);
    assert.equal(v.phi[i], a ? f32(monde.phi[0][i]) : 0);
  }
  // gisements révélés et taches
  const reveles = [], taches = [];
  for (let g = 1; g < G.length; g++) ((monde.etat.gisementsReveles[g] & 1) !== 0 ? reveles : taches).push(g);
  for (let r = 0; r < 32; r++) {
    const g = reveles[r];
    if (g === undefined) { assert.equal(v.gisements[7 * r], VIDE); continue; }
    const f = G[g], att = [g - 1, f.x, f.y, f.reste, f.initial, L.gisements.debit[g], coderTenu(L.gisements.tenu[g], f.rayon)];
    for (let c = 0; c < 7; c++) assert.equal(v.gisements[7 * r + c], f32(att[c]), `gisement ${g}, colonne ${c}`);
  }
  for (let r = 0; r < 32; r++) {
    const g = taches[r];
    if (g === undefined) { assert.equal(v.taches[5 * r], VIDE); continue; }
    const t = tache(monde, g);
    assert.deepEqual(Array.from(v.taches.subarray(5 * r, 5 * r + 5)), [g - 1, t.cx, t.cy, t.rayon, t.classe]);
  }
  // épingles et jetons
  const E = org.etat;
  for (let r = 0; r < 6; r++) {
    const p = E.intentions[r];
    if (p === undefined) assert.equal(v.epingles[5 * r], VIDE);
    else assert.deepEqual(Array.from(v.epingles.subarray(5 * r, 5 * r + 5)), [p.n, p.x, p.y, p.type, p.t0]);
  }
  assert.equal(v.jetons[0], E.jetons.filter(j => j.etat === 0).length);
  for (let j = 0; j < 6; j++) {
    const J = E.jetons[j], att = J === undefined ? [-1, -1, -1, 0] : [J.etat === 3 ? J.fin : -1, J.x, J.y, J.type];
    assert.deepEqual(Array.from(v.jetons.subarray(1 + 4 * j, 5 + 4 * j)), att, `jeton ${j}`);
  }
  // cœurs
  for (let h = 0; h < 4; h++) {
    const C = E.coeurs[h], ligne = Array.from(v.coeurs.subarray(12 * h, 12 * h + 12));
    if (C === undefined) { assert.equal(ligne[0], VIDE); continue; }
    let repu = 0; for (let k = 0; k < monde.K; k++) repu |= (C.repu[k] ? 1 : 0) << k;
    repu |= C.provisoire === 1 ? 8 : 0;
    const t = k => (k < monde.K ? C.tresor[k] : 0), p = k => (k < monde.K ? plafondCoeur(monde, org, k, h) : 0);
    const att = [C.cellule % W, (C.cellule / W) | 0, t(0), t(1), t(2), p(0), p(1), p(2), repu, C.faim, C.cible < 0 ? -1 : C.cible % W, C.cible < 0 ? -1 : (C.cible / W) | 0];
    assert.deepEqual(ligne, att.map(f32), `cœur ${h}`);
  }
  // bilan, lignes, délié, objectif
  const B = E.bilan;
  for (let k = 0; k < 3; k++) {
    const att = k < monde.K ? [B.termes[4 * k], B.termes[4 * k + 1], B.termes[4 * k + 2], B.termes[4 * k + 3], B.surplus[k], B.arrondi[k], B.ecart[k]] : [0, 0, 0, 0, 0, 0, 0];
    assert.deepEqual(Array.from(v.bilan.subarray(7 * k, 7 * k + 7)), att.map(f32), `bilan ${k}`);
    for (let l = 0; l < 8; l++) assert.equal(v.lignes[8 * k + l], k < monde.K ? f32(B.lignes[8 * k + l]) : 0);
  }
  const tailles = new Map();
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (monde.tDelie[i] >= 0) tailles.set(monde.corps[i], (tailles.get(monde.corps[i]) ?? 0) + 1); }
  assert.equal(v.delieN, [...tailles.values()].filter(n => n >= 3).length);
  assert.equal(v.delieX, f32(B.delie[0]));
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.deepEqual(Array.from(v.objectif), [OBJECTIFS[L.objectif.type], L.etatObjectif.progres, L.objectif.n, L.fin]); »
  assert.deepEqual(Array.from(v.objectif), [OBJECTIFS[L.objectif.type], L.etatObjectif.progres, L.objectif.n, L.fin, -1, -1], 'Éveil (flocons) : ni gisement visé ni prélèvements');
  // structures visibles (ordre de la Sélection), rangs par cellule, tronçons
  const Pi = org.structPistes, S = org.structEtat, Ce = org.structCellules, vis = [];
  for (let k = 0; k < S[E_NPISTES]; k++) {
    const b = k * NF;
    if (Pi[b + P_CONFIRME] === 0 || Pi[b + P_LATENT] !== 0 || Pi[b + P_ETEINTE] !== 0) continue;
    vis.push({ b, t: Pi[b + P_TYPE], num: Pi[b + P_NUM], cle: cleSelection(Pi[b + P_TYPE], Pi[b + P_NUM]) });
  }
  vis.sort((p, q) => p.cle - q.cle);
  const rang = new Uint8Array(N);
  for (let r = Math.min(vis.length, 64) - 1; r >= 0; r--) { const { b } = vis[r]; for (let a = 0; a < Pi[b + P_N]; a++) rang[Ce[Pi[b + P_DEB] + a]] = r + 1; }
  // refondu au lot S1-1a (sprint S1) : sous les données de S1, la partie d'Éveil de cet essai a dès le tic 541 un Pont dont la
  // puce tombe sur le Tronc ; sa cellule porte alors le rang du Pont (décision 91 a du J2, structures/selection.js : « la puce
  // de chaque structure porte son rang au champ 4, même couverte par une structure d'avant »), règle que le modèle de l'essai
  // n'avait pas, la partie d'avant S1 n'ayant aucune puce couverte à ces tics. Forme d'avant : le rang de la première
  // structure qui couvre la cellule, seul.
  for (let r = Math.min(vis.length, 64) - 1; r >= 0; r--) {
    const { b } = vis[r], deb = Pi[b + P_DEB], n = Pi[b + P_N];
    let sx = 0, sy = 0, puce = -1, bd = Infinity;
    for (let a = 0; a < n; a++) { sx += Ce[deb + a] % W; sy += (Ce[deb + a] / W) | 0; }
    for (let a = 0; a < n; a++) { const i = Ce[deb + a], d = (n * (i % W) - sx) ** 2 + (n * ((i / W) | 0) - sy) ** 2; if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; } }
    if (puce >= 0) rang[puce] = r + 1;
  }
  assert.deepEqual(Array.from(v.structure), Array.from(rang), 'rangs des structures par cellule');
  for (let r = 0; r < 64; r++) {
    const s = vis[r];
    if (s === undefined) { assert.equal(v.structures[5 * r], VIDE); continue; }
    const { b, t } = s, deb = Pi[b + P_DEB], n = Pi[b + P_N];
    let sx = 0, sy = 0; for (let a = 0; a < n; a++) { sx += Ce[deb + a] % W; sy += (Ce[deb + a] / W) | 0; }
    let puce = -1, bd = Infinity;
    for (let a = 0; a < n; a++) { const i = Ce[deb + a], ex = n * (i % W) - sx, ey = n * ((i / W) | 0) - sy, d = ex * ex + ey * ey; if (d < bd || (d === bd && i < puce)) { bd = d; puce = i; } }
    const rl = TYPES[t].attributs.indexOf('longueur'), longueur = rl >= 0 ? Pi[b + P_A + rl] : n;
    assert.deepEqual(Array.from(v.structures.subarray(5 * r, 5 * r + 5)),
      [s.num, coderStructure(t, Pi[b + P_CLASSE]), puce % W, (puce / W) | 0, coderEtat(Pi[b + P_MANQUES] > 0, Math.round(longueur))], `structure ${r}`);
  }
  const Tr = org.troncons;
  for (let r = 0; r < 256; r++) {
    if (r >= Tr[0]) { assert.equal(v.troncons[6 * r], VIDE); continue; }
    for (let c = 0; c < 6; c++) assert.equal(v.troncons[6 * r + c], f32(Tr[1 + 6 * r + c]), `tronçon ${r}, colonne ${c}`);
  }
  return vis.length;
}

// Refondu au J2 (cahier du jalon 2, § 3.5) : au J1, 59·N + 9 788 octets, 647 932 à Éveil.
// Refondu au J3 (correction de C2, J3-19 : champs 36 à 38 de l'acte II, cellulesP 12·N, tissus N, retenue 768 octets) ;
// forme d'avant : tailleTrame = 695 220 à Éveil, un tampon de 695 219 octets refusé, trois de 695 220 acceptés. Le titre
// garde sa forme ; la part du J2 (63·N + 13 812, 695 220) est encore vérifiée : c'est le décalage du champ 36.
test('trame : 63·N + 13 812 octets (695 220 à Éveil ; J1 : 59·N + 9 788, 647 932) ; un tampon trop court est refusé', () => {
  const monde = chargerLieu(eveil(), { graine: 1 });
  const N = monde.L * monde.H;
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(disposition(monde.L, monde.H).champs[35].decalage, 63 * N + 13812); »
  assert.equal(disposition(monde.L, monde.H).champs[35].decalage, 63 * N + 13820);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(disposition(monde.L, monde.H).champs[35].decalage, 695220); »
  assert.equal(disposition(monde.L, monde.H).champs[35].decalage, 695228);
  // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * N + 14580 » et « 836596 »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « 76 * N + 14964 » et « 836980 »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « 78 * N + 17412 » et « 861060 »
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 17424); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 17432); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 17448); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 17856); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 18080); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 78 * N + 18104); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 79 * N + 18248); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * N + 18700 »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 79 * N + 18700); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(tailleTrame(monde.L, monde.H), 80 * N + 20328);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861072); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861080); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861096); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861504); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861728); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 861752); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 872712); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 873164); »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(tailleTrame(monde.L, monde.H), 873164); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.equal(tailleTrame(monde.L, monde.H), 885608);
  // refondu à la tâche I1b du J3 (décision 82 d, essais de taille refondus une fois, reste de 1e66926) ; forme d'avant : « new ArrayBuffer(836595) » refusé, trois « new ArrayBuffer(836596) » acceptés
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « new ArrayBuffer(836979) » refusé, trois « new ArrayBuffer(836980) » acceptés
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « new ArrayBuffer(861059) » refusé, trois « new ArrayBuffer(861060) » acceptés
  // refondu au lot U1a du J3 (U1-3, décision 125 b : la trame fait 78·N + 17 432 octets) ; forme d'avant : « new ArrayBuffer(861071) » refusé (un octet de moins), la taille d'avant refusée à son tour
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(861079)]), RangeError); »
  assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(861095)]), RangeError);
  assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(861072)]), RangeError);
  assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(861060)]), RangeError);
  assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(836980)]), RangeError);
  assert.throws(() => creerEcrivain(monde, [new ArrayBuffer(695220)]), RangeError);
  assert.throws(() => creerEcrivain(monde, []), RangeError);
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861072), new ArrayBuffer(861072), new ArrayBuffer(861072)])); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861080), new ArrayBuffer(861080), new ArrayBuffer(861080)])); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861096), new ArrayBuffer(861096), new ArrayBuffer(861096)])); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861504), new ArrayBuffer(861504), new ArrayBuffer(861504)])); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861728), new ArrayBuffer(861728), new ArrayBuffer(861728)])); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(861752), new ArrayBuffer(861752), new ArrayBuffer(861752)])); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(872712), new ArrayBuffer(872712), new ArrayBuffer(872712)])); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « creerEcrivain(monde, [new ArrayBuffer(873164), new ArrayBuffer(873164), new ArrayBuffer(873164)]) »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(873164), new ArrayBuffer(873164), new ArrayBuffer(873164)])); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 328 octets
  assert.doesNotThrow(() => creerEcrivain(monde, [new ArrayBuffer(885608), new ArrayBuffer(885608), new ArrayBuffer(885608)]));
});

test('trame : aller-retour écriture → lecteur, champ par champ contre le monde, et tous les événements du joueur dans l\'ordre', () => {
  const p = partieEveil(), monde = p.monde, tampons = [0, 1, 2].map(() => new ArrayBuffer(tailleTrame(monde.L, monde.H)));
  const E = creerEcrivain(monde, tampons), lecteur = creerLecteur(), recus = [];
  const controles = new Set([0, 1, 9, 59, 299, 300, 719, 899, 1199]);
  let structuresVues = 0, tronconsVus = 0;
  for (let t = 0; t < 1200; t++) {
    p.tic(t);
    const rang = t % 3, n = ecrireTrame(E, rang), v = lecteur.lire(tampons[rang]);
    for (let a = 0; a < n; a++) recus.push(Array.from(v.evenements.subarray(4 * a, 4 * a + 4)));
    for (let a = n; a < 32; a++) assert.equal(v.evenements[4 * a], 0, 'ligne d\'événement vide');
    validerEvenements(E, n);
    if (controles.has(t)) { structuresVues = Math.max(structuresVues, comparer(v, monde)); tronconsVus = Math.max(tronconsVus, monde.organismes[1].troncons[0]); }
  }
  assert.equal(evenementsEnAttente(E), 0);
  const attendus = monde.evenements.map(e => coder(e, monde.L)).filter(e => e !== null);
  assert.deepEqual(recus, attendus);
  const types = new Set(attendus.map(e => e[0]));
  for (const nom of ['gisementRevele', 'gisementAtteint', 'intentionAtteinte', 'structure', 'refus', 'premierTronc', 'floconTenu'])
    assert.ok(types.has(EVENEMENTS[nom]), `la partie d'essai publie ${nom}`);
  assert.ok(structuresVues > 0, 'des structures visibles ont été comparées');
  assert.ok(tronconsVus > 0, 'des tronçons épais ont été comparés');
});

test('trame : F0 porte le numéro 1 dans le monde et 0 dans la trame ; gisementRevele de F1 a a1 = 1', () => {
  const p = partieEveil(), monde = p.monde, tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H));
  const E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  assert.equal(monde.gisement[52 * monde.L + 52], 1);
  p.tic(0);
  const n = ecrireTrame(E, 0), v = lecteur.lire(tampon);
  assert.equal(v.gisements[0], 0); assert.equal(v.gisements[1], 52); assert.equal(v.gisements[2], 52);
  assert.equal(v.gisements[7], 1); assert.equal(v.gisements[8], 68);
  const evs = []; for (let a = 0; a < n; a++) evs.push(Array.from(v.evenements.subarray(4 * a, 4 * a + 4)));
  assert.ok(evs.some(e => e[0] === EVENEMENTS.gisementRevele && e[1] === 1 && e[2] === 1), JSON.stringify(evs));
});

test('trame : plus de 32 événements dans un tic partent dans les trames suivantes, dans l\'ordre ; une trame non validée les reporte', () => {
  const monde = chargerLieu(eveil(), { graine: 1 }), tampons = [0, 1].map(() => new ArrayBuffer(tailleTrame(monde.L, monde.H)));
  const E = creerEcrivain(monde, tampons), lecteur = creerLecteur();
  for (let a = 0; a < 40; a++) soumettre(monde, { type: 'inconnue' + a, org: 1 });   // 40 refus « commande inconnue » au tic 0
  avancer(monde);
  const premiere = n => Array.from(lecteur.lire(tampons[n]).evenements.subarray(0, 4 * 32));
  let n = ecrireTrame(E, 0);
  const total = evenementsEnAttente(E), t0 = premiere(0);
  assert.equal(n, 32); assert.ok(total >= 40, `${total} événements`);
  assert.equal(monde.evenements.filter(e => e.type === 'refus').length, 40);
  // trame non validée (sautée) : la suivante, au tic d'après, reprend les mêmes en tête, dans l'ordre
  avancer(monde);
  n = ecrireTrame(E, 1);
  assert.equal(n, 32);
  assert.deepEqual(premiere(1), t0);
  const v = lecteur.lire(tampons[1]);
  assert.ok([...Array(32).keys()].some(a => v.evenements[4 * a] === EVENEMENTS.refus && v.evenements[4 * a + 1] === COMMANDES.autre && v.evenements[4 * a + 2] === RAISONS.commandeInconnue));
  validerEvenements(E, n);
  const reste = evenementsEnAttente(E);
  assert.equal(reste, evenementsEnAttente(E));
  assert.ok(reste >= 8 && reste < 32, `${reste} en attente`);
  n = ecrireTrame(E, 0);
  assert.equal(n, reste);
  validerEvenements(E, n);
  assert.equal(evenementsEnAttente(E), 0);
});

test('trame : aux tics ≡ 9 (mod 10), lobeDe sur la trame rend pour chaque cœur les cellules de lobeGras sur le monde', () => {
  const p = partieEveil(), monde = p.monde, tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H));
  const E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur(), sortie = new Int32Array(LOBE_MAX), brut = new Int32Array(64);
  let comparaisons = 0;
  for (let t = 0; t < 1200; t++) {
    p.tic(t);
    if (t % 10 !== 9) continue;
    validerEvenements(E, ecrireTrame(E, 0));
    const v = lecteur.lire(tampon), coeurs = monde.organismes[1].etat.coeurs, pris = new Set();
    for (let h = 0; h < coeurs.length; h++) {
      const n = lobeGras(monde, coeurs[h].cellule, brut), att = [];
      for (let a = 0; a < n; a++) if (!pris.has(brut[a])) att.push(brut[a]);
      for (let a = 0; a < n; a++) pris.add(brut[a]);
      att.sort((x, y) => x - y);
      const m = lobeDe(v, h, sortie);
      assert.deepEqual(Array.from(sortie.subarray(0, m)), att, `tic ${t}, cœur ${h}`);
      comparaisons++;
    }
  }
  assert.ok(comparaisons >= 120, `${comparaisons} comparaisons`);
});

// Décision 68 (a) du J3 : coeurSuccede (la succession d'un cœur provisoire, décision 63 e) entre dans la trame sous le code
// 59 du champ 17, a1 = le cœur (rang dans coeurs[]), a2 = la cellule ; a3 porte l'organisme, comme les autres événements
// d'un cœur (coeurProvisoire, coeurPerdu). Mutation : l'écarter de la trame (code absent d'EVENEMENTS, ou aucun cas dans
// le codage) fait échouer cet essai.
test('trame, décision 68 (a) du J3 : coeurSuccede s\'écrit au champ 17 sous le code 59 (a1 cœur, a2 cellule, a3 organisme)', async () => {
  const { publier } = await import('../src/logique/monde.js');
  const monde = chargerLieu(eveil(), { graine: 1 }), tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H));
  const E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  avancer(monde);
  publier(monde, 'coeurSuccede', { org: 1, coeur: 2, cellule: 52 * monde.L + 60 });
  const n = ecrireTrame(E, 0), v = lecteur.lire(tampon);
  const evs = []; for (let a = 0; a < n; a++) evs.push(Array.from(v.evenements.subarray(4 * a, 4 * a + 4)));
  assert.equal(EVENEMENTS.coeurSuccede, 59);
  assert.deepEqual(evs.filter(e => e[0] === 59), [[59, 2, 52 * monde.L + 60, 1]], JSON.stringify(evs));
});
