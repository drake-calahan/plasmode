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
// - « l'arête prévue au § 2.3 » : l'arête du joueur (ses deux cellules à lui et vues du Lichen) de D ≥ 0,5·Dmax la plus
//   proche du gué en distance chanfrein (la plus petite des deux cellules), départagée par l'indice de l'arête,
//   recalculée ici sans le code du Lichen ; le segment la traverse en son milieu, perpendiculaire, sur 3 cellules ;
// - la scène du point 5 tient une veine épaisse (option veine de sceneLichen, montage déclaré comme la veine tenue de
//   sceneContact) : sans elle, aucune veine du joueur n'atteint 0,5·Dmax (mesure du lot, lot-r3.md) ; la seule notion
//   coupe y est ouverte, pour que le Lichen garde ses jetons (sans Appel, il vit de sa lumière) ;
// - « sous Pacte » : etatJ2.pacte.fin du Lichen au-delà de la fenêtre (contrat de la partie 2 § 5.2 ; le Pacte est du
//   lot R7).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sceneLichen } from '../src/logique/scenes.js';
import { avancer, matiere, soumettre } from '../src/logique/monde.js';
import { creerEcrivain, ecrireTrame } from '../src/logique/trame.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { chanfrein } from '../src/logique/poussee.js';
import { IMMOBILISE } from '../src/logique/intention.js';
import { marquerRivale } from '../src/logique/rivales/carmin.js';
import { SOUCHE_LICHEN, estLichen, sucreDeLumiere } from '../src/logique/rivales/lichen.js';
import { candidatsRivale, listeCandidats, deciderRivale, sortDuCoeur, PHASE_RIVALES } from '../src/logique/rivales/rivale.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { GENRES_INTENTION as G, ACTES_SORT, disposition, tailleTrame, IA_LIGNES, IA_LARGEUR, IA_ORG, IA_GENRE, IA_X, IA_Y, IA_CIBLE, IA_T_EFFET } from '../src/logique/trame-format.js';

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
  const d = lireJSON('eveil');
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
  lichen.etatJ2.prise = 400;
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
    joueur.etat.coeurs[0].tresor[0] = tresor; lichen.etatJ2.prise = prise; lichen.humeur[0] = H;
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

// l'arête prévue au § 2.3, recalculée sans le code du Lichen (voir l'en-tête) : [e, x0, y0, x1, y1] ou null
function areteAttendue(monde, lichen, gue) {
  const J = monde.organismes[1], { L, N, D, proprio, voisin } = monde, rev = lichen.revele, seuil = 0.5 * J.P.Dmax;
  let best = null;
  for (let i = 0; i < N; i++) {
    if (proprio[i] !== 1 || rev[i] !== 1) continue;
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], e = 4 * i + k;
      if (proprio[j] !== 1 || rev[j] !== 1 || !(D[e] >= seuil)) continue;
      const d = Math.min(chanfrein(i % L - gue.x, Math.floor(i / L) - gue.y), chanfrein(j % L - gue.x, Math.floor(j / L) - gue.y));
      if (best === null || d < best.d || (d === best.d && e < best.e)) best = { d, e, i, j };
    }
  }
  if (best === null) return null;
  const xi = best.i % L, yi = Math.floor(best.i / L), xj = best.j % L, yj = Math.floor(best.j / L);
  return { e: best.e, i: best.i, j: best.j, mx: (xi + xj) / 2, my: (yi + yj) / 2, dx: xj - xi, dy: yj - yi };
}

const GUE = { x: 40, y: 24 }, VEINE = 0.8 * 3600, POULS = 10;
// ce qu'une coupe de rivale publie (télégraphe, refus, entaille, coupe) ; la vie du corps (gisementAtteint, delie, …)
// n'en est pas
const PUBLIES = new Set(['telegraphe', 'refus', 'entaille', 'coupe']);

// joue `POULS` pouls du Lichen (+ 60 tics pour la dernière échéance) ; rend, par pouls, les télégraphes de coupe du
// Lichen, les tics où sa coupe agit (entaille ou coupe), ses refus et les écarts à l'arête prévue
function garde(graine, { pacte = false, sansJeton = false } = {}) {
  const { monde, joueur, lichen } = sceneLichen({ graine, gue: GUE, veine: VEINE, notions: ['coupe'] });
  assert.equal(joueur.P.Dmax, 3600);
  if (pacte) lichen.etatJ2.pacte = { fin: 1e6 };
  if (sansJeton) for (const j of lichen.etat.jetons) { j.etat = IMMOBILISE; j.fin = 1e6; }
  const per = lichen.P.periodePouls, pouls = Array.from({ length: POULS }, () => ({ telegraphes: 0, actions: new Set(), refus: 0, publie: 0, fautes: [] }));
  const attendues = new Map();
  for (let t = 0; t < POULS * per + 61; t++) {
    const tic = monde.tic, p = Math.floor(tic / per);
    if (tic % per === PHASE_RIVALES && p < POULS) attendues.set(tic, areteAttendue(monde, lichen, GUE));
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
      }
      if (e.type === 'refus' && e.org === lichen.id) P.refus++;
    }
  }
  return pouls;
}

test('J3-21 (5) : gué posé, hors Pacte : exactement une coupe étrangère par pouls sur l\'arête prévue, 10 pouls ; sous Pacte, aucune (graines 1 à 10)', () => {
  let reussies = 0;
  for (let graine = 1; graine <= 10; graine++) {
    const P = garde(graine);
    const ok = P.every(p => p.telegraphes === 1 && p.actions.size === 1 && p.refus === 0 && p.fautes.length === 0);
    assert.deepEqual(P.map(p => [p.telegraphes, p.actions.size, p.refus, p.fautes.join(' ; ')]), P.map(() => [1, 1, 0, '']), `graine ${graine}, hors Pacte`);
    const S = garde(graine, { pacte: true });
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
  const m = monde.etatJ2.mercis[0];
  m.org = joueur.id; m.coeur = 0; m.attaquant = lichen.id; m.fin = 1e6;
  const vus = relever(monde, 13, e => e.org === lichen.id && (e.type === 'telegraphe' || e.type === 'sortAnnonce') ? [e.tic, e.type, e.type === 'telegraphe' ? e.genre : e.acte] : null);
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
