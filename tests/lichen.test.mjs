// J3-21 Le Lichen : lumière, ni Morsure ni Dévorer, garde du gué (cahier du J3, partie 2 § 2.3 et § 4 ; lot R3).
// Mesure : sur la scène neuve sceneLichen({ graine, lumiere, gue }) (src/logique/scenes.js). Six points au cahier :
//   1. sur une plaque de lumière 1, une cellule de m = 1 gagne 0,0015 S par tic dans sa réserve, à 1e-12 ; une cellule
//      de m = 0,4 ne gagne rien ;
//   2. le sucre fait est compté dans apporte[0] au même tic, et la matière reste exacte ;
//   3. sur 100 décisions où une Morsure aurait U > 0 avec les poids d'Azur, aucun candidat Morsure du Lichen n'existe ;
//   4. face à un cœur à merci, le Lichen annonce Épargner, quels que soient g_V et g_R ;
//   5. avec un gué posé et hors Pacte, le Lichen fait exactement une coupe étrangère par pouls sur l'arête prévue au
//      § 2.3, pendant 10 pouls ; sous Pacte, aucune (graines 1 à 10) ;
//   6. sans jeton libre, il ne coupe pas, et rien n'est publié.
// Et la décision 102 (f) : le pouls du Lichen, 120 tics, posé par marquerRivale (essai d'abord).
//
// Lectures du lot R3 (Choix portés au directeur, lot-r3.md) :
// - « la réserve » d'une cellule : sa provision (provision[0], le S de réserve ; § 17 du modèle, « dehors → réserve,
//   apporté ») ; le point 1 lit le sucre d'un appel de sucreDeLumiere (l'étape 3 l'appelle une fois par tic : point 2) ;
// - « 100 décisions où une Morsure aurait U > 0 avec les poids d'Azur » : aux tics de décision (≡ 2 mod 10) de la scène
//   avec la seule notion morsure et un grief de 400 S (etatJ2.prise), les candidats du Lichen calculés sous la souche 2
//   (Azur : mêmes cellules, poids d'Azur) comptent au moins une Morsure de U > 0 ; sous la souche 4, aucun candidat
//   Morsure ; jusqu'à 100 telles décisions ;
// - « l'arête prévue au § 2.3 », refondue au lot R34b par la décision 104 (a) : l'arête du joueur (ses deux cellules à
//   lui et vues du Lichen) de plus fort D (D > 0) qui traverse le gué (ses deux cellules dans le carré de demi-côté 4
//   autour du point gue, Choix du lot R34b), départagée par l'indice de l'arête, recalculée ici sans le code du Lichen,
//   juste avant l'étape des rivales du tic de la décision ; une coupe si son D ≥ 0,25·Dmax, l'entaille de cette arête
//   sinon ; le segment la traverse en son milieu, perpendiculaire, sur 3 cellules. (Forme d'avant, lot R3 : « l'arête de
//   D ≥ 0,5·Dmax la plus proche du gué en distance chanfrein (la plus petite des deux cellules) », recalculée avant le
//   tic, le gué en (40, 24), hors du corps du joueur, et l'action « entaille ou coupe », l'entaille sur la cellule de
//   l'arête.)
// - la scène du point 5 tient une veine épaisse (option veine de sceneLichen, montage déclaré comme la veine tenue de
//   sceneContact) ; la seule notion coupe y est ouverte, pour que le Lichen garde ses jetons (sans Appel, il vit de sa
//   lumière) ;
// - « sous Pacte » : etatJ2.pacte.fin du Lichen au-delà de la fenêtre (contrat de la partie 2 § 5.2 ; le Pacte est du
//   lot R7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sceneLichen } from '../src/logique/scenes.js';
import { avancer, matiere, soumettre } from '../src/logique/monde.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { IMMOBILISE } from '../src/logique/intention.js';
import { marquerRivale } from '../src/logique/rivales/carmin.js';
import { SOUCHE_LICHEN, estLichen, sucreDeLumiere, areteDuSegment, DEMI_COUPE_GUE, reserveDuGue } from '../src/logique/rivales/lichen.js';
import { LIBRE } from '../src/logique/intention.js';
import { candidatsRivale, listeCandidats, deciderRivale, sortDuCoeur, PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { GENRES_INTENTION as G, ACTES_SORT, disposition, tailleTrame, IA_LIGNES, IA_LARGEUR, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, IA_T_EFFET } from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const sortie = () => new Int32Array(8);
const lireJSON = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));

// les tics où le cœur 0 de `org` bat (son rang avance), sur `tics` tics (forme de tests/carmin.test.mjs)
function battements(monde, org, tics) {
  const H = org.etat.coeurs[0], vus = [];
  let rang = H.rang;
  for (let t = 0; t < tics; t++) {
    const tic = monde.tic;
    avancer(monde);
    if (H.rang !== rang) { vus.push(tic); rang = H.rang; }
  }
  return vus;
}

// un lieu de l'acte II fabriqué sur la maille d'Éveil, un Lichen (souche 4) à l'est, une plaque de lumière et un gué
// (forme de tests/carmin.test.mjs, lieuAvecCarmin)
function lieuAvecLichen() {
  const d = sansS1(lireJSON('eveil'));  // (S1 : un lieu de l'acte II fabriqué, sans les données S1 d'Éveil)
  d.nom = 'essaiLichen'; d.rang = 4; d.acte = 2; d.nutriments = 2; d.refLieu = 300; d.succession = false;
  d.gisements.push({ numero: 5, x: 30, y: 52, rayon: 2, richesse10: 15, odorat: 6, colonie: { capacite: 120, taux1000: 150 } });
  d.gisements.push({ numero: 6, x: 86, y: 52, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 });
  d.notions = ['appel', 'cran', 'poussee', 'coupe', 'traiter', 'curiosite', 'retenue'];
  d.aides = ['rendre', 'garde', 'exprimer'];
  d.lentilles = ['flux', 'solidite', 'besoins'];
  d.rivales = [{ souche: 4, numero: 2, depart: { x: 86, y: 52 }, goutte: 40, gisementSous: 6, jetons: 3, humeur: 0, genome: 'sauvage', retenue: 1,
    notions: ['appel', 'cran', 'poussee', 'coupe', 'rendre', 'traiter', 'retenue'] }];
  d.lumiere = [{ x0: 70, y0: 40, x1: 100, y1: 64, valeur10: 10 }, { x0: 70, y0: 40, x1: 79, y1: 49, valeur10: 4 }];
  d.gue = { x: 60, y: 52 };
  d.fin = 7210;
  d.objectif = { type: 'stock', k: 1, quantite: 100, colonies: 60, a: 7200 };
  d.objectifVariante = { type: 'stock', k: 1, quantite: 90, colonies: 60, a: 5400 };
  d.observateur = { type: 'laborantin', plafond: 3, seuilNiveau: 6, lampe: { fu10: 40, duree: 720, octants: 2, absorption10: 0 }, sel: { rayon: 12, duree: 1800 }, antibiotique: { rayon: 20, duree: 1800, perte10: 30 } };
  d.vigilanceDepart = 0;
  d.ambitions = [1, 3, 4, 5, 6, 7];
  d.marquesOffertes = [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 17, 18, 21]; d.pioche = true;
  return d;
}

test('J3-21 (pouls, décision 102 f) : marquerRivale(org, 4) pose le pouls de 120 tics et le réfractaire 60 ; le cœur du Lichen bat tous les 120 tics', () => {
  assert.equal(SOUCHE_LICHEN, 4);
  assert.equal(DONNEES_RIVALES.lichen.periode, 120);
  const { monde, joueur, lichen } = sceneLichen({ graine: 1 });
  assert.ok(estLichen(lichen), 'sceneLichen : l\'organisme 2 est le Lichen');
  assert.equal(estLichen(joueur), false);
  assert.equal(lichen.P.periodePouls, 120); assert.equal(lichen.P.refractaire, 60);
  const Hj = joueur.etat.coeurs[0], rj0 = Hj.rang;
  const vus = battements(monde, lichen, 600);
  assert.deepEqual(vus, [0, 120, 240, 360, 480], 'battements du Lichen aux tics 0, 120, …, 480');
  assert.equal(Hj.rang - rj0, 10, 'témoin : le joueur bat 10 fois en 600 tics (60 tics)');
  // la rivale de la souche 4 d'un lieu est le Lichen, et bat aussi à 120 tics
  const m = chargerLieu(lieuAvecLichen(), { graine: 1 }), c = m.organismes[2];
  assert.ok(estLichen(c), 'la rivale de la souche 4 d\'un lieu est le Lichen');
  assert.equal(c.P.periodePouls, 120); assert.equal(c.P.refractaire, 60);
  const vc = battements(m, c, 600);
  assert.equal(vc.length, 5, `lieu : ${vc.length} battements en 600 tics`);
  for (let a = 1; a < vc.length; a++) assert.equal(vc[a] - vc[a - 1], 120, `lieu : écart ${a}`);
  // une autre souche marquée garde son pouls (témoin : Azur, 60 tics)
  const t = sceneLichen({ graine: 1 }).joueur;
  marquerRivale(t, 2);
  assert.equal(t.P.periodePouls, 60); assert.equal(t.P.refractaire, 30);
});

test('J3-21 (lieu) : chargerLieu pose la lumière (lum = valeur10/10, zones dans l\'ordre) et le gué ; une lumière hors de [0 ; 1] est refusée au chargement', () => {
  const m = chargerLieu(lieuAvecLichen(), { graine: 1 }), L = m.L, lum = m.lumiere;
  assert.ok(lum instanceof Float32Array && lum.length === m.N, 'le champ lumiere : Float32 × N');
  assert.equal(lum[52 * L + 86], 1, 'dans la plaque : 1');
  assert.equal(lum[45 * L + 75], 0.4000000059604645, 'la seconde zone remplace la première : 0,4 (Float32)');
  assert.equal(lum[52 * L + 30], 0, 'hors des zones : 0 (défaut)');
  assert.deepEqual(m.etatJ2.lieu.gue, { x: 60, y: 52 });
  const d = lieuAvecLichen(); d.lumiere[0].valeur10 = 12;
  assert.throws(() => chargerLieu(d, { graine: 1 }), /lumière : valeur10 12/);
  // un lieu sans lumière ni gué : lumière nulle partout, aucun gué
  const e = chargerLieu(lireJSON('eveil'), { graine: 1 });
  assert.equal(e.lumiere.some(v => v !== 0), false);
  assert.equal(e.etatJ2.lieu.gue, undefined);
});

test('J3-21 (1) : sur une plaque de lumière 1, une cellule du Lichen de m = 1 gagne 0,0015 S par tic dans sa réserve (1e-12) ; de m = 0,4, rien', () => {
  for (const [lum, attendu] of [[1, 0.0015], [0.5, 0.00075]]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1, lumiere: lum });
    const a = lichen.liste[0], b = lichen.liste[1], j = joueur.liste[0], P = monde.provision[0];
    monde.m[a] = 1; monde.m[b] = 0.4;
    const pa = P[a], pb = P[b], pj = P[j], phi = monde.phi[0][a];
    sucreDeLumiere(monde);
    assert.ok(Math.abs(P[a] - pa - attendu) <= 1e-12, `lum ${lum}, m = 1 : ${P[a] - pa} (attendu ${attendu})`);
    assert.equal(P[b], pb, `lum ${lum}, m = 0,4 : rien`);
    assert.equal(P[j], pj, 'une cellule du joueur : rien');
    assert.equal(monde.phi[0][a], phi, 'le sucre n\'entre pas dans le stock mobile');
  }
  // sans lumière, rien
  const { monde, lichen } = sceneLichen({ graine: 1, lumiere: 0 });
  const a = lichen.liste[0], pa = monde.provision[0][a]; monde.m[a] = 1;
  sucreDeLumiere(monde);
  assert.equal(monde.provision[0][a], pa);
});

test('J3-21 (2) : le sucre est compté dans apporte[0] au même tic, et la matière reste exacte (300 tics)', () => {
  const jouer = lum => {
    const { monde, lichen } = sceneLichen({ graine: 1, lumiere: lum });
    const depart = matiere(monde, 0);
    let pire = 0, ecartApport = 0, sucreTotal = 0;
    for (let t = 0; t < 300; t++) {
      // le sucre attendu de ce tic : rien ne change m avant l'étape 3 (ordre du tic, § 3.3)
      let sucre = 0; const m = monde.m, L = monde.lumiere;
      for (let a = 0; a < lichen.n; a++) { const i = lichen.liste[a]; if (m[i] >= 0.5) sucre += 0.0015 * m[i] * L[i]; }
      const a0 = monde.apporte[0];
      avancer(monde);
      ecartApport = Math.max(ecartApport, Math.abs(monde.apporte[0] - a0 - sucre));
      sucreTotal += sucre;
      pire = Math.max(pire, Math.abs(matiere(monde, 0) - depart) / depart);
    }
    return { pire, ecartApport, sucreTotal, apporte: monde.apporte[0] };
  };
  const r = jouer(1);
  assert.ok(r.sucreTotal > 1, `du sucre est fait : ${r.sucreTotal} S`);
  assert.ok(r.ecartApport <= 1e-12, `apporte[0] du tic − sucre du tic : ${r.ecartApport}`);
  assert.ok(r.pire <= 1e-12, `écart relatif de matière : ${r.pire}`);
  // témoin : sans lumière, rien n'est apporté dans cette scène
  const t = jouer(0);
  assert.equal(t.apporte, 0); assert.ok(t.pire <= 1e-12);
});

test('J3-21 (3) : sur 100 décisions où une Morsure aurait U > 0 avec les poids d\'Azur, aucun candidat Morsure du Lichen', () => {
  const { monde, lichen } = sceneLichen({ graine: 1, notions: ['morsure'] });
  lichen.etatJ2.prise[1] = 400;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « lichen.etatJ2.prise = 400 »)
  let decisions = 0, morsuresLichen = 0, telegraphes = 0;
  for (let t = 0; t < 20000 && decisions < 100; t++) {
    if (monde.tic % 10 === PHASE_RIVALES) {
      lichen.etatJ2.souche = 2;
      let n = candidatsRivale(monde, lichen.id), L = listeCandidats(monde), azur = 0;
      for (let a = 0; a < n; a++) if (L[a].genre === G.morsure && L[a].U > 0) azur++;
      lichen.etatJ2.souche = SOUCHE_LICHEN;
      if (azur > 0) {
        decisions++;
        n = candidatsRivale(monde, lichen.id); L = listeCandidats(monde);
        for (let a = 0; a < n; a++) if (L[a].genre === G.morsure) morsuresLichen++;
      }
    }
    monde.evenements.length = 0;
    avancer(monde);
    for (const e of monde.evenements) if (e.type === 'telegraphe' && e.org === lichen.id && e.genre === G.morsure) telegraphes++;
  }
  assert.equal(decisions, 100, `décisions où une Morsure d'Azur aurait U > 0 : ${decisions}`);
  assert.equal(morsuresLichen, 0, `candidats Morsure du Lichen : ${morsuresLichen}`);
  assert.equal(telegraphes, 0, 'le Lichen ne télégraphie aucune Morsure');
});

test('J3-21 (4) : face à un cœur à merci, le Lichen annonce Épargner, quels que soient g_V et g_R', () => {
  let devoreCarmin = 0, cas = 0;
  for (const tresor of [0, 50, 5000]) for (const prise of [0, 100, 10000]) for (const H of [-5, 0]) for (const souche of [SOUCHE_LICHEN, 3]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1 });
    lichen.etatJ2.souche = souche;
    joueur.etat.coeurs[0].tresor[0] = tresor; lichen.etatJ2.prise[1] = prise; lichen.humeur[0] = H;   // (décision 101 e, lot R5 : prise par paire, indice = l'organisme qui a pris ; forme d'avant : « lichen.etatJ2.prise = prise »)
    const m = monde.etatJ2.mercis[0];
    m.org = joueur.id; m.coeur = 0; m.attaquant = lichen.id; m.fin = 300;
    monde.tic = 4;
    const g = new Float64Array(3), sort = sortDuCoeur(monde, lichen.id, joueur.id, g);
    const s = sortie();
    monde.evenements.length = 0;
    assert.equal(deciderRivale(monde, lichen.id, s), G.sort, `trésor ${tresor}, prise ${prise}, H ${H}, souche ${souche} : un sort`);
    const annonce = monde.evenements.find(e => e.type === 'sortAnnonce' && e.org === lichen.id);
    assert.ok(annonce, 'sortAnnonce publié');
    if (souche === SOUCHE_LICHEN) {
      cas++;
      assert.equal(sort, 'epargner', `Lichen, trésor ${tresor}, prise ${prise}, H ${H}`);
      assert.equal(annonce.acte, 'epargner'); assert.equal(s[7], ACTES_SORT.epargner, 'sortie : acte (genre, x, y, cible, tEffet, x1, y1, acte)');
      const l = lichen.etatJ2.telegraphes.find(x => x.genre === G.sort);
      assert.equal(l.acte, ACTES_SORT.epargner);
    } else if (annonce.acte === 'devorer') devoreCarmin++;
  }
  assert.equal(cas, 18);
  assert.ok(devoreCarmin >= 1, `témoin : aux mêmes g_V et g_R, Carmin dévore ${devoreCarmin} fois`);
});

// (Choix du lot R3, porté au directeur : « épargne toujours » ; l'acte Épargner fermé par le lieu, le Lichen n'a aucun
// sort, et Dévorer ne le remplace pas, quand il remplace Épargner pour toute autre rivale, décision 61)
test('J3-21 (4, lieu sans Épargner) : le Lichen ne dévore jamais ; Épargner fermé, il n\'annonce aucun sort (témoin : Carmin dévore)', () => {
  for (const souche of [SOUCHE_LICHEN, 3]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1 });
    lichen.etatJ2.souche = souche;
    monde.etatJ2.lieu.actes = ['devorer'];
    const m = monde.etatJ2.mercis[0];
    m.org = joueur.id; m.coeur = 0; m.attaquant = lichen.id; m.fin = 300;
    monde.tic = 4; monde.evenements.length = 0;
    deciderRivale(monde, lichen.id, sortie());
    const annonce = monde.evenements.find(e => e.type === 'sortAnnonce' && e.org === lichen.id);
    if (souche === SOUCHE_LICHEN) {
      assert.equal(annonce, undefined, 'Lichen : aucun sort annoncé');
      assert.equal(lichen.etatJ2.telegraphes.some(x => x.genre === G.sort), false);
    } else assert.equal(annonce?.acte, 'devorer', 'témoin : Carmin, Épargner fermé, dévore');
  }
});

// l'arête prévue au § 2.3 et à la décision 104 (a), recalculée sans le code du Lichen (voir l'en-tête) ; null sans arête.
// (Forme d'avant, lot R3 : D ≥ 0,5·Dmax, la plus petite distance chanfrein au gué, sans zone.)
function areteAttendue(monde, lichen, gue) {
  const J = monde.organismes[1], { L, N, D, proprio, voisin } = monde, rev = lichen.revele;
  const dans = c => Math.abs(c % L - gue.x) <= 4 && Math.abs(Math.floor(c / L) - gue.y) <= 4;
  let best = null;
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== 1 || rev[i] !== 1 || !dans(i)) continue;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], e = 4 * i + k;
      if (proprio[j] !== 1 || rev[j] !== 1 || !dans(j) || !(D[e] > 0)) continue;
      if (best === null || D[e] > best.D || (D[e] === best.D && e < best.e)) best = { D: D[e], e, i, j };
    }
  }
  if (best === null) return null;
  const xi = best.i % L, yi = Math.floor(best.i / L), xj = best.j % L, yj = Math.floor(best.j / L);
  // (coupe : D ≥ 0,25·Dmax ; une arête déjà entaillée est coupée à l'échéance, coupe.js, couperDuGue)
  return { e: best.e, i: best.i, j: best.j, D: best.D, coupe: best.D >= 0.25 * J.P.Dmax || monde.entaillee[best.e] === 1, mx: (xi + xj) / 2, my: (yi + yj) / 2, dx: xj - xi, dy: yj - yi };
}

// relève, juste avant l'étape des rivales de chaque tic, ce que rend `f(monde)` ; rend la Map tic → valeur
function avantRivales(monde, f) {
  const e = monde.etapes.find(x => x.nom === 'rivales'), g = e.fonction, vus = new Map();
  e.fonction = m => { vus.set(m.tic, f(m)); g(m); };
  return vus;
}

// (refondu au lot R34b, décision 104 a : le gué traversé par la veine tenue, au milieu de la barre du joueur ; forme
// d'avant, lot R3 : « const GUE = { x: 40, y: 24 } », un gué hors du corps du joueur, que la règle d'avant (la veine la
// plus proche) atteignait)
const GUE = { x: 40, y: 15 }, VEINE = 0.8 * 3600, POULS = 10;
// (lot R34b, décision 104 a) une veine tenue sous 0,25·Dmax : la garde l'entaille (le point 5 se joue sur elle : la coupe
// d'une veine tenue au-dessus sépare l'aval de la barre, qui meurt, et le joueur ne tient plus le gué au troisième pouls)
const VEINE_ENTAILLE = 0.2 * 3600;
// ce qu'une coupe de rivale publie (télégraphe, refus, entaille, coupe) ; la vie du corps (gisementAtteint, delie, …)
// n'en est pas
const PUBLIES = new Set(['telegraphe', 'refus', 'entaille', 'coupe']);

// joue `POULS` pouls du Lichen (+ 60 tics pour la dernière échéance) ; rend, par pouls, les télégraphes de coupe du
// Lichen, les tics où sa coupe agit (entaille ou coupe), ses refus et les écarts à l'arête prévue
// (lot R7, décision 104 e : `pacte: 'signe'`, le Pacte signé au tic 0 par la commande traiter { acte: 'pacte' } du joueur,
// à Humeur +5, la notion pacte ouverte en plus de coupe ; `pacte: true` garde la forme d'avant, etatJ2.pacte posé à la
// main, « if (pacte) lichen.etatJ2.pacte = { fin: 1e6 }; »)
function garde(graine, { pacte = false, sansJeton = false, veine = VEINE } = {}) {
  const { monde, joueur, lichen } = sceneLichen({ graine, gue: GUE, veine, notions: pacte === 'signe' ? ['coupe', 'pacte'] : ['coupe'] });
  assert.equal(joueur.P.Dmax, 3600);
  if (pacte === 'signe') {
    lichen.humeur[0] = 5;
    const n = monde.evenements.length;
    monde.executeurs.traiter(monde, { type: 'traiter', org: 1, cible: lichen.id, acte: 'pacte' });
    assert.deepEqual(monde.evenements.slice(n).map(e => [e.type, e.fin]), [['pacte', 9000]], `graine ${graine} : le Pacte signé par Traiter`);
    assert.equal(lichen.etatJ2.pacte.fin, 9000);
  } else if (pacte) lichen.etatJ2.pacte = { fin: 1e6 };
  if (sansJeton) for (const j of lichen.etat.jetons) { j.etat = IMMOBILISE; j.fin = 1e6; }
  const per = lichen.P.periodePouls, pouls = Array.from({ length: POULS }, () => ({ telegraphes: 0, actions: new Set(), refus: 0, publie: 0, fautes: [], coupes: 0 }));
  const attendues = avantRivales(monde, m => (m.tic % per === PHASE_RIVALES ? areteAttendue(m, lichen, GUE) : undefined));
  for (let t = 0; t < POULS * per + 61; t++) {
    monde.evenements.length = 0;
    avancer(monde);
    for (const e of monde.evenements) {
      const q = Math.floor(e.tic / per), P = pouls[q];
      if ((e.org === lichen.id || e.attaquant === lichen.id) && PUBLIES.has(e.type)) if (P) P.publie++;
      if (!P) continue;
      if (e.type === 'telegraphe' && e.org === lichen.id && e.genre === G.coupeEtrangere) {
        P.telegraphes++;
        const a = attendues.get(e.tic), l = lichen.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere && x.tEffet === e.tEffet);
        if (a === null || a === undefined) { P.fautes.push(`tic ${e.tic} : une coupe sans arête prévue`); continue; }
        if (e.tic % per !== PHASE_RIVALES) P.fautes.push(`tic ${e.tic} : hors de la première décision du pouls`);
        if (e.tEffet !== e.tic + 60) P.fautes.push(`tic ${e.tic} : tEffet ${e.tEffet}`);
        const sx = l.x1 - l.x, sy = l.y1 - l.y;
        if (Math.abs((l.x + l.x1) / 2 - a.mx) > 1e-12 || Math.abs((l.y + l.y1) / 2 - a.my) > 1e-12) P.fautes.push(`tic ${e.tic} : le segment ne passe pas au milieu de l'arête ${a.e}`);
        if (Math.abs(sx * a.dx + sy * a.dy) > 1e-12) P.fautes.push(`tic ${e.tic} : segment non perpendiculaire`);
        if (Math.abs(Math.hypot(sx, sy) - 3) > 1e-12) P.fautes.push(`tic ${e.tic} : segment de ${Math.hypot(sx, sy)} cellules`);
        P.arete = a;
      }
      if ((e.type === 'entaille' || e.type === 'coupe') && e.attaquant === lichen.id) {
        P.actions.add(e.tic);
        if (e.type === 'entaille' && P.arete && e.cellule !== P.arete.i) P.fautes.push(`tic ${e.tic} : entaille de la cellule ${e.cellule}, arête prévue ${P.arete.e}`);
        // (décision 104 a, lot R34b) la coupe si D ≥ 0,25·Dmax à la décision, l'entaille sinon
        if (P.arete && (e.type === 'coupe') !== P.arete.coupe) P.fautes.push(`tic ${e.tic} : ${e.type}, D de l'arête prévue ${P.arete.D} (coupe attendue : ${P.arete.coupe})`);
        if (e.type === 'coupe') P.coupes++;
      }
      if (e.type === 'refus' && e.org === lichen.id) P.refus++;
    }
  }
  return pouls;
}

test('J3-21 (5) : gué posé, hors Pacte : exactement une coupe étrangère par pouls sur l\'arête prévue, 10 pouls ; sous Pacte, aucune (graines 1 à 10)', () => {
  let reussies = 0;
  // (refondu au lot R34b : la veine tenue sous 0,25·Dmax, VEINE_ENTAILLE ; forme d'avant : « garde(graine) », la veine à
  // 0,8·Dmax, que la règle d'avant entaillait)
  for (let graine = 1; graine <= 10; graine++) {
    const P = garde(graine, { veine: VEINE_ENTAILLE });
    const ok = P.every(p => p.telegraphes === 1 && p.actions.size === 1 && p.refus === 0 && p.fautes.length === 0);
    assert.deepEqual(P.map(p => [p.telegraphes, p.actions.size, p.refus, p.fautes.join(' ; ')]), P.map(() => [1, 1, 0, '']), `graine ${graine}, hors Pacte`);
    const S = garde(graine, { pacte: true, veine: VEINE_ENTAILLE });
    assert.deepEqual(S.map(p => [p.telegraphes, p.actions.size]), S.map(() => [0, 0]), `graine ${graine}, sous Pacte`);
    if (ok) reussies++;
  }
  assert.equal(reussies, 10);
  // témoin : sans gué, aucune coupe
  const { monde, lichen } = sceneLichen({ graine: 1, veine: VEINE, notions: ['coupe'] });
  let coupes = 0;
  for (let t = 0; t < 400; t++) { monde.evenements.length = 0; avancer(monde); for (const e of monde.evenements) if (e.type === 'telegraphe' && e.org === lichen.id) coupes++; }
  assert.equal(coupes, 0);
});

test('J3-21 (6) : sans jeton libre, le Lichen ne coupe pas, et rien n\'est publié (à la décision comme à l\'échéance)', () => {
  // aucun jeton libre de tout le temps : ni télégraphe, ni refus, ni coupe, ni aucun événement du Lichen
  const P = garde(1, { sansJeton: true });
  assert.deepEqual(P.map(p => [p.telegraphes, p.actions.size, p.refus, p.publie]), P.map(() => [0, 0, 0, 0]));
  // un jeton libre à la décision, aucun à l'échéance : la coupe tombe sans rien publier
  const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions: ['coupe'] });
  for (let t = 0; t < 3; t++) avancer(monde);
  const l = lichen.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere);
  assert.ok(l, 'la coupe du gué est télégraphiée au tic 2');
  for (const j of lichen.etat.jetons) { j.etat = IMMOBILISE; j.fin = 1e6; }
  const vus = [];
  while (monde.tic <= l.tEffet + 1) { monde.evenements.length = 0; avancer(monde); for (const e of monde.evenements) if ((e.org === lichen.id || e.attaquant === lichen.id) && PUBLIES.has(e.type)) vus.push(e.type); }
  assert.deepEqual(vus, [], `publié à l'échéance : ${vus}`);
  assert.equal(lichen.etatJ2.telegraphes.some(x => x.genre === G.coupeEtrangere), false, 'la ligne est rendue');
});

// ---------------------------------------------------------------------------------------------------------------------
// Corrections après la contre-épreuve de R3 (docs/v2/j3/contre-r3.md, défauts M1, m1, m2, m3 ; mutations C2, C3, C5, C7).
// La coupe du gué est « une règle du lieu, pas une commande » (partie 2 § 2.3) : sa marque ne vient jamais de l'objet
// d'une commande, et la file des commandes ne l'atteint pas.

// joue la scène jusqu'au tic `fin` (exclu) ; rend les événements retenus par `garder`, sous la forme [tic, type, …]
function relever(monde, fin, garder) {
  const vus = [];
  while (monde.tic < fin) {
    monde.evenements.length = 0;
    avancer(monde);
    for (const e of monde.evenements) { const r = garder(e); if (r) vus.push(r); }
  }
  return vus;
}

test('J3-21 (gué, M1 de contre-r3) : une commande couper qui porte gue: true reste soumise à l\'acceptation (refus « hors territoire », le Lichen garde ses 49 cellules)', () => {
  // la reproduction de contre-r3.md § 3 (M1) : le joueur coupe le bord est du Lichen, hors de son territoire
  for (const marque of [undefined, true]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1, notions: ['coupe'] });
    assert.equal(lichen.n, 49);
    const c = { type: 'couper', org: joueur.id, x0: 54, y0: 12, x1: 54, y1: 18, cible: lichen.id };
    if (marque !== undefined) c.gue = marque;
    soumettre(monde, c);
    const vus = relever(monde, 3, e => (e.type === 'refus' && e.org === joueur.id) ? ['refus', e.raison]
      : ((e.type === 'coupe' || e.type === 'entaille') && e.attaquant === joueur.id) ? [e.type, e.cellules ?? e.cellule] : null);
    assert.deepEqual(vus, [['refus', 'hors territoire']], `gue ${marque} : ${JSON.stringify(vus)}`);
    assert.equal(lichen.n, 49, `gue ${marque} : le Lichen garde ses 49 cellules`);
  }
  // une commande soumise au nom du Lichen, gué posé, marquée gue: true, loin de son corps : refusée de même
  const { monde, joueur, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions: ['coupe'] });
  const n0 = joueur.n;
  soumettre(monde, { type: 'couper', org: lichen.id, x0: 10, y0: 12, x1: 10, y1: 18, cible: joueur.id, gue: true });
  const vus = relever(monde, 1, e => (e.type === 'refus' && e.org === lichen.id) ? ['refus', e.raison]
    : ((e.type === 'coupe' || e.type === 'entaille') && e.attaquant === lichen.id) ? [e.type, e.tic] : null);
  assert.deepEqual(vus, [['refus', 'hors territoire']], JSON.stringify(vus));
  assert.equal(joueur.n, n0, 'le joueur garde ses cellules');
});

test('J3-21 (gué, C3 de contre-r3) : la coupe du gué ne laisse aucune marque sur la commande de travail des rivales ; après elle, cette commande hors territoire est refusée', () => {
  const { monde, joueur, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions: ['coupe'] });
  const actions = relever(monde, 64, e => ((e.type === 'coupe' || e.type === 'entaille') && e.attaquant === lichen.id) ? [e.tic, e.type] : null);
  assert.ok(actions.length > 0 && actions.every(a => a[0] === 62), `la coupe du gué agit au tic 62 : ${JSON.stringify(actions)}`);
  const c = monde.travail.rivale.cCouper;
  assert.deepEqual(Object.keys(c).sort(), ['cible', 'org', 'type', 'x0', 'x1', 'y0', 'y1'], 'la commande de travail couper : les seuls champs d\'une commande couper');
  // la même commande, rejouée telle quelle par l'exécuteur des commandes, loin du corps du Lichen
  c.org = lichen.id; c.cible = joueur.id; c.x0 = 10; c.y0 = 12; c.x1 = 10; c.y1 = 18;
  const n0 = joueur.n;
  monde.evenements.length = 0;
  monde.executeurs.couper(monde, c);
  const vus = monde.evenements.filter(e => (e.type === 'refus' && e.org === lichen.id) || ((e.type === 'coupe' || e.type === 'entaille') && e.attaquant === lichen.id));
  assert.deepEqual(vus.map(e => [e.type, e.raison]), [['refus', 'hors territoire']]);
  assert.equal(joueur.n, n0);
});

// (Choix du lot R3, porté au directeur, lot-r3.md § 6 point 3 : « prend le créneau d'action du Lichen à sa première
// décision du pouls, et passe avant tout autre candidat » se lit aussi avant le sort d'un cœur à merci ; si le directeur
// tranche l'inverse, cet essai se refond en citant sa forme)
test('J3-21 (gué, m1 de contre-r3) : à la première décision du pouls, la garde du gué prend le créneau avant le sort d\'un cœur à merci ; le sort vient à la décision suivante', () => {
  const { monde, joueur, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions: ['coupe'] });
  // (décision 159 c : la merci d'une rivale tombe au premier pas sans pression ; la scène ne pose aucun contact, la merci est
  // donc retenue à la main avant chaque tic. Forme d'avant : la ligne posée une fois)
  const m = monde.etatJ2.mercis[0], vus = [];
  for (let t = 1; t <= 13; t++) {
    m.org = joueur.id; m.coeur = 0; m.attaquant = lichen.id; m.fin = 1e6;
    vus.push(...relever(monde, t, e => e.org === lichen.id && (e.type === 'telegraphe' || e.type === 'sortAnnonce') ? [e.tic, e.type, e.type === 'telegraphe' ? e.genre : e.acte] : null));
  }
  assert.deepEqual(vus, [[2, 'telegraphe', G.coupeEtrangere], [12, 'telegraphe', G.sort], [12, 'sortAnnonce', 'epargner']]);
  const l = lichen.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere);
  assert.ok(l && l.tEffet === 62, 'la coupe du gué, télégraphiée au tic 2');
});

test('J3-21 (gué, m2 de contre-r3) : notion coupe fermée, gué posé : ni télégraphe ni refus du Lichen sur deux pouls (témoin : notion ouverte, un télégraphe au tic 2)', () => {
  const jouer = notions => {
    const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions });
    return relever(monde, 250, e => e.org === lichen.id && ((e.type === 'telegraphe' && e.genre === G.coupeEtrangere) || e.type === 'refus') ? [e.tic, e.type, e.raison ?? e.genre] : null);
  };
  assert.deepEqual(jouer([]), [], 'notion coupe fermée');
  assert.deepEqual(jouer(['coupe']).slice(0, 1), [[2, 'telegraphe', G.coupeEtrangere]], 'témoin : notion coupe ouverte');
});

test('J3-21 (gué, m3 de contre-r3) : le télégraphe de la coupe du gué (bouts non entiers) figure au champ 24 de la trame, à la case de son bout', () => {
  const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE, notions: ['coupe'] });
  for (let t = 0; t < 3; t++) avancer(monde);
  const l = lichen.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere);
  assert.ok(l, 'la coupe du gué est télégraphiée au tic 2');
  assert.ok(!Number.isInteger(l.x) || !Number.isInteger(l.y), `un bout non entier : (${l.x}, ${l.y})`);
  const tampon = new ArrayBuffer(tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), d = disposition(monde.L, monde.H);
  ecrireTrame(E, 0);
  const ia = new Int32Array(tampon, d.parties.intentionsAutres.decalage, d.parties.intentionsAutres.nombre), lignes = [];
  for (let r = 0; r < IA_LIGNES; r++) {
    const b = r * IA_LARGEUR;
    if (ia[b + IA_ORG] === lichen.id && ia[b + IA_GENRE] === G.coupeEtrangere) lignes.push([ia[b + IA_X], ia[b + IA_Y], ia[b + IA_CIBLE], ia[b + IA_T_EFFET]]);
  }
  // (le champ est Int32 : le bout s'y écrit tronqué ; bouts positifs, donc à la case arrondie vers le bas)
  assert.deepEqual(lignes, [[Math.floor(l.x), Math.floor(l.y), 1, l.tEffet]]);
});

// ---------------------------------------------------------------------------------------------------------------------
// Lot R34b (décision 104 du cahier du J3, § 0.19) : (a) la garde du gué vise, sans seuil absolu, l'arête du joueur de plus
// fort D qui traverse le gué (Choix du lot : ses deux cellules dans le carré de demi-côté 4 autour du point gue) ; une
// coupe si D ≥ 0,25·Dmax, l'entaille de cette arête sinon ; (b) le Lichen d'un lieu à gué garde un jeton pour la garde.

// les actions du Lichen (coupe, entaille) et ses télégraphes de coupe jusqu'au tic `fin`
const actionsLichen = (monde, lichen, fin) => relever(monde, fin, e => ((e.type === 'coupe' || e.type === 'entaille') && e.attaquant === lichen.id) ? [e.tic, e.type, e.type === 'coupe' ? e.cellules : e.cellule]
  : (e.type === 'telegraphe' && e.org === lichen.id && e.genre === G.coupeEtrangere) ? [e.tic, 'telegraphe'] : null);

test('J3-21 (gué, décision 104 a : coupe ou entaille) : coupe si D ≥ 0,25·Dmax (sans l\'entaille du J2 au-delà de 0,5·Dmax) ; entaille de la seule arête visée sinon', () => {
  const L = 64, i = 15 * L + 36, e = 4 * i;   // l'arête visée : (36, 15) → (37, 15), la première de la veine dans la zone
  for (const [veine, coupe] of [[0.8 * 3600, true], [900, true], [899, false], [720, false]]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1, gue: GUE, veine, notions: ['coupe'] });
    const n0 = joueur.n;
    const vus = actionsLichen(monde, lichen, 63);
    const l = vus.filter(v => v[1] !== 'telegraphe');
    assert.deepEqual(vus[0], [2, 'telegraphe'], `veine ${veine} : la garde au tic 2`);
    if (coupe) {
      assert.equal(l.length, 1, `veine ${veine} : ${JSON.stringify(vus)}`);
      assert.equal(l[0][0], 62); assert.equal(l[0][1], 'coupe', `veine ${veine} : une coupe (${JSON.stringify(l)})`);
      assert.ok(l[0][2] > 0 && joueur.n < n0, `veine ${veine} : des cellules coupées (${l[0][2]})`);
      assert.equal(monde.entaillee[e], 0, `veine ${veine} : aucune entaille`);
    } else {
      assert.deepEqual(l, [[62, 'entaille', i]], `veine ${veine} : l'entaille de la seule arête visée (${JSON.stringify(vus)})`);
      assert.equal(monde.entaillee[e], 1);
      assert.equal(monde.D[e], veine / 2, `veine ${veine} : D/2`);
      assert.equal(joueur.n >= n0 - 2, true, 'aucune coupe');
      let autres = 0; for (let a = 0; a < monde.entaillee.length; a++) if (a !== e && monde.entaillee[a] === 1) autres++;
      assert.equal(autres, 0, 'aucune autre arête entaillée');
    }
  }
});

test('J3-21 (gué, décision 104 a : zone, sans seuil absolu) : la garde vise l\'arête de plus fort D dans la zone du gué, même faible ; rien hors de la zone', () => {
  // sans veine tenue (D ≤ 2 au tic 2, loin de 0,5·Dmax = 1 800) : la garde agit quand même (une entaille)
  {
    const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, notions: ['coupe'] });
    const vus = actionsLichen(monde, lichen, 63);
    assert.equal(vus.length, 2, JSON.stringify(vus));
    assert.deepEqual(vus[0], [2, 'telegraphe']); assert.equal(vus[1][0], 62); assert.equal(vus[1][1], 'entaille');
  }
  // un gué hors du corps du joueur (l'ancien gué de l'essai, (40, 24) : la zone, y de 20 à 28, n'a aucune cellule du
  // joueur) : aucune garde, quand la règle d'avant (la veine la plus proche) coupait la veine tenue
  {
    const { monde, lichen } = sceneLichen({ graine: 1, gue: { x: 40, y: 24 }, veine: VEINE, notions: ['coupe'] });
    assert.deepEqual(actionsLichen(monde, lichen, 250), []);
  }
  // un gué en (43, 20) (zone x de 39 à 47, y de 16 à 24) : la veine tenue (y = 15) est hors de la zone, à une rangée ; la
  // garde vise une arête de la zone (les rangées 16 à 18 de la barre), et non la veine la plus proche ; une entaille
  {
    const { monde, lichen } = sceneLichen({ graine: 1, gue: { x: 43, y: 20 }, veine: VEINE, notions: ['coupe'] });
    const vus = actionsLichen(monde, lichen, 3);
    assert.deepEqual(vus, [[2, 'telegraphe']]);
    const t = lichen.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere);
    const mx = (t.x + t.x1) / 2, my = (t.y + t.y1) / 2;
    assert.ok(Math.abs(mx - 43) <= 4 && Math.abs(my - 20) <= 4 && my > 15, `le milieu du segment (${mx}, ${my}) est dans la zone du gué, hors de la veine`);
    const suite = actionsLichen(monde, lichen, 63);
    assert.equal(suite.length, 1, JSON.stringify(suite)); assert.equal(suite[0][1], 'entaille');
  }
});

test('J3-21 (gué, décision 104 b) : le Lichen d\'un lieu à gué garde un jeton : avec un seul jeton disponible, aucun Appel ; sans gué, ou avec deux, des Appels', () => {
  const appels = (gue, libres, enAttente = false) => {
    const { monde, lichen } = sceneLichen({ graine: 1, gue, notions: ['appel', 'coupe'] });
    const J = lichen.etat.jetons;
    for (let a = libres; a < J.length; a++) { J[a].etat = IMMOBILISE; J[a].fin = 1e6; }
    if (enAttente) { const l = lichen.etatJ2.telegraphes[0]; l.genre = G.coupeEtrangere; l.x = 36; l.y = 13.5; l.x1 = 36; l.y1 = 16.5; l.cible = 1; l.tEffet = 1e6; l.acte = 1; }
    const n = candidatsRivale(monde, lichen.id), Lc = listeCandidats(monde);
    let k = 0; for (let a = 0; a < n; a++) if (Lc[a].genre === G.appelEtendue || Lc[a].genre === G.appelGisement || Lc[a].genre === G.appelFlair) k++;
    return k;
  };
  assert.equal(appels(GUE, 1), 0, 'gué, un jeton libre : aucun Appel');
  assert.ok(appels(null, 1) > 0, 'témoin : sans gué, un jeton libre : des Appels');
  assert.ok(appels(GUE, 2) > 0, 'gué, deux jetons libres : des Appels');
  assert.equal(appels(GUE, 2, true), 0, 'gué, deux jetons libres dont un promis à une coupe télégraphiée : aucun Appel');
  assert.ok(appels(GUE, 3, true) > 0, 'gué, trois jetons libres dont un promis : des Appels');
  // en partie (notions appel et coupe, veine tenue sous 0,25·Dmax) : la garde a un jeton libre à chaque pouls, 10 pouls,
  // graines 1 à 10 (sans la réserve, le Lichen appelle de ses derniers jetons : la garde n'a un jeton libre qu'à 2 à 10
  // pouls sur 11, selon la graine, mesuré par la contre-épreuve de R34b, contre-r34b.md m3, sonde reserve.mjs de la
  // contre-épreuve, réserve forcée à 0, graines 1 à 10 : 3 7 8 6 5 10 9 7 2 9 ; décision 110 m3, lot R5. Forme d'avant :
  // « 2 à 8 pouls sur 11 seulement », un chiffre non mesuré)
  for (let g = 1; g <= 10; g++) {
    const { monde, lichen } = sceneLichen({ graine: g, gue: GUE, veine: VEINE_ENTAILLE, notions: ['appel', 'coupe'] });
    const gardes = relever(monde, 10 * 120 + 3, e => (e.type === 'telegraphe' && e.org === lichen.id && e.genre === G.coupeEtrangere && e.tic % 120 === PHASE_RIVALES) ? e.tic : null);
    assert.deepEqual(gardes, Array.from({ length: 11 }, (_, p) => 120 * p + PHASE_RIVALES), `graine ${g} : une garde à chaque pouls`);
  }
});

// Décision 110 (m1), lot R5 (contre-r34b.md, m1 et mutation M5) : areteDuSegment rend, pour le segment de coupe de chaque
// arête de la maille (milieu de l'arête, perpendiculaire, ± DEMI_COUPE_GUE, comme veineDuGue le trace), cette arête même,
// dans les 4 directions (droite, bas, et les deux diagonales), quel que soit le sens du segment.
test('J3-21 (gué, décision 110 m1) : areteDuSegment rend l\'arête de son segment dans les 4 directions, diagonales comprises', () => {
  const { monde } = sceneLichen({ graine: 1, gue: GUE, notions: ['coupe'] });
  const { L, H, voisin } = monde, parDirection = [0, 0, 0, 0];
  for (let i = 0; i < L * H; i++) {
    const xi = i % L, yi = (i - xi) / L;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], xj = xi + (k === 0 ? 1 : k === 1 ? 0 : k === 2 ? 1 : -1), yj = yi + (k === 0 ? 0 : 1);
      if (xj < 0 || xj >= L || yj >= H || j !== yj * L + xj) continue;
      const dx = xj - xi, dy = yj - yi, nn = Math.sqrt(dx * dx + dy * dy), mx = (xi + xj) / 2, my = (yi + yj) / 2;
      const nx = -dy / nn * DEMI_COUPE_GUE, ny = dx / nn * DEMI_COUPE_GUE;
      assert.equal(areteDuSegment(monde, mx - nx, my - ny, mx + nx, my + ny), 4 * i + k, `arête ${4 * i + k} (${xi}, ${yi}) → (${xj}, ${yj})`);
      assert.equal(areteDuSegment(monde, mx + nx, my + ny, mx - nx, my - ny), 4 * i + k, `arête ${4 * i + k}, segment retourné`);
      parDirection[k]++;
    }
  }
  assert.ok(parDirection.every(n => n > 1000), `les 4 directions jouées : ${parDirection}`);
  assert.deepEqual([0, 2, 4, 6].map(d => [monde.pasX[d], monde.pasY[d] / L]), [[1, 0], [0, 1], [1, 1], [-1, 1]], 'directions paires : droite, bas, deux diagonales');
});

// Décision 110 (m2), lot R5 (contre-r34b.md, m2 et mutation M4) : le seuil de la coupe du gué, 0,25·Dmax, est celui du
// joueur, pas du Lichen ; un Dmax du Lichen différent n'y change rien.
test('J3-21 (gué, décision 110 m2) : coupe ou entaille selon 0,25·Dmax du joueur, avec un Dmax du Lichen différent (100 ou 100 000)', () => {
  const L = 64, i = 15 * L + 36, e = 4 * i;
  for (const [veine, dmaxLichen, coupe] of [[900, 100000, true], [720, 100, false], [899, 1, false], [3000, 1e7, true]]) {
    const { monde, joueur, lichen } = sceneLichen({ graine: 1, gue: GUE, veine, notions: ['coupe'] });
    lichen.P.Dmax = dmaxLichen;
    assert.equal(joueur.P.Dmax, 3600);
    const l = actionsLichen(monde, lichen, 63).filter(v => v[1] !== 'telegraphe');
    assert.equal(l.length, 1, `veine ${veine}, Dmax du Lichen ${dmaxLichen} : ${JSON.stringify(l)}`);
    assert.equal(l[0][1], coupe ? 'coupe' : 'entaille', `veine ${veine}, Dmax du Lichen ${dmaxLichen} : seuil 0,25 × 3 600 du joueur = 900`);
    if (!coupe) assert.equal(monde.entaillee[e], 1);
  }
});

// Décision 104 (i), lot R5 : le bilan par organisme a une ligne « apporté » pour le sucre (etatJ2.apporte, par nutriment :
// le sucre reçu par les cellules de cet organisme, cumulé ; 0 pour tout autre organisme), et le sucre entre au Revenu du
// bilan du pouls : l'arrondi du Lichen ne le porte plus (lot-r3.md § 6, point 9 : « l'arrondi du bilan du Lichen le
// porte »).
test('J3-21 (bilan, décision 104 i) : la ligne « apporté » du Lichen égale le sucre apporté ; le sucre entre au Revenu, l\'arrondi reste sous 2', () => {
  const { monde, joueur, lichen } = sceneLichen({ graine: 1, lumiere: 1 });
  assert.deepEqual([...lichen.etatJ2.apporte], [0, 0], 'à 0 au chargement, par nutriment');
  for (let t = 0; t < 1200; t++) avancer(monde);
  assert.ok(monde.apporte[0] > 10, `du sucre : ${monde.apporte[0]} S`);
  assert.ok(Math.abs(lichen.etatJ2.apporte[0] - monde.apporte[0]) <= 1e-9, `ligne « apporté » ${lichen.etatJ2.apporte[0]} = sucre du monde ${monde.apporte[0]}`);
  assert.equal(lichen.etatJ2.apporte[1], 0);
  assert.deepEqual([...joueur.etatJ2.apporte], [0, 0], 'le joueur : rien d\'apporté');
  // le bilan du pouls du Lichen (fin de pouls au tic 1 199, période 120) : l'arrondi reste celui des quatre termes
  const B = lichen.etat.bilan;
  assert.ok(Math.abs(B.arrondi[0]) <= 2, `arrondi du Lichen en S : ${B.arrondi[0]} (sans la ligne, environ −${monde.apporte[0].toFixed(0)})`);
  assert.ok(B.termes[0] > 0, `Revenu du dernier pouls : ${B.termes[0]}`);
});

// Décision 104 (e), lot R7 : J3-21 (5) rejoué sous un Pacte signé par Traiter (la commande du joueur, et non plus
// etatJ2.pacte posé à la main) : aucune coupe du gué, ni télégraphe, ni refus, pendant 10 pouls, graines 1 à 10. Et une
// coupe du gué télégraphiée avant le Pacte, venue à échéance sous Pacte, tombe sans rien publier (Choix du lot R7).
test('J3-21 (5) sous un Pacte signé par Traiter (décision 104 e) : aucune coupe du gué, 10 pouls, graines 1 à 10 ; la coupe télégraphiée avant le Pacte tombe', () => {
  for (let graine = 1; graine <= 10; graine++) {
    const S = garde(graine, { pacte: 'signe', veine: VEINE_ENTAILLE });
    assert.deepEqual(S.map(p => [p.telegraphes, p.actions.size, p.refus, p.publie]), S.map(() => [0, 0, 0, 0]), `graine ${graine}, sous Pacte signé`);
  }
  // la garde télégraphie au tic 2 (échéance au tic 62) ; le Pacte est signé au tic 3
  const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, veine: VEINE_ENTAILLE, notions: ['coupe', 'pacte'] });
  assert.deepEqual(actionsLichen(monde, lichen, 3), [[2, 'telegraphe']]);
  lichen.humeur[0] = 5;
  monde.executeurs.traiter(monde, { type: 'traiter', org: 1, cible: lichen.id, acte: 'pacte' });
  assert.equal(lichen.etatJ2.pacte.fin, 3 + 9000);
  const suite = relever(monde, 130, e => ((e.org === lichen.id || e.attaquant === lichen.id) && PUBLIES.has(e.type)) ? [e.tic, e.type] : null);
  assert.deepEqual(suite, [], 'ni coupe, ni entaille, ni refus, ni télégraphe après le Pacte');
  // témoin : sans Pacte, l'échéance du tic 62 agit
  const t = sceneLichen({ graine: 1, gue: GUE, veine: VEINE_ENTAILLE, notions: ['coupe', 'pacte'] });
  const v = actionsLichen(t.monde, t.lichen, 63).filter(x => x[1] !== 'telegraphe');
  assert.deepEqual(v.map(x => x[0]), [62], 'témoin : la coupe du gué au tic 62');
});

// Décision 110 (m4), lot R7 : sous Pacte, la garde du gué est éteinte, donc la réserve du jeton aussi : le Lichen d'un lieu
// à gué, avec un seul jeton libre, propose des Appels (sans Pacte : aucun, décision 104 b).
test('J3-21 (gué, décision 110 m4) : sous Pacte, la réserve du jeton de la garde tombe — un seul jeton libre suffit aux Appels', () => {
  const appels = (signe, libres) => {
    const { monde, lichen } = sceneLichen({ graine: 1, gue: GUE, notions: ['appel', 'coupe', 'pacte'] });
    if (signe) {
      lichen.humeur[0] = 5;
      monde.executeurs.traiter(monde, { type: 'traiter', org: 1, cible: lichen.id, acte: 'pacte' });
      assert.equal(lichen.etatJ2.pacte.fin, 9000, 'le Pacte signé');
    }
    const J = lichen.etat.jetons;
    for (let a = libres; a < J.length; a++) { J[a].etat = IMMOBILISE; J[a].fin = 1e6; }
    const n = candidatsRivale(monde, lichen.id), Lc = listeCandidats(monde);
    let k = 0; for (let a = 0; a < n; a++) if (Lc[a].genre === G.appelEtendue || Lc[a].genre === G.appelGisement || Lc[a].genre === G.appelFlair) k++;
    return { k, reserve: reserveDuGue(monde, lichen) };
  };
  const sans = appels(false, 1), sous = appels(true, 1);
  assert.equal(sans.reserve, 1, 'hors Pacte : un jeton réservé'); assert.equal(sans.k, 0, 'hors Pacte, un jeton libre : aucun Appel');
  assert.equal(sous.reserve, 0, 'sous Pacte : aucune réserve'); assert.ok(sous.k > 0, `sous Pacte, un jeton libre : des Appels (${sous.k})`);
});
