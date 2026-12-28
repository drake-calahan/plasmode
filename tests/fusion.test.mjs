// J3-30 Fusionner : conditions et effets (cahier du J3, partie 2 § 3.6 ; lot R8). Cinq points au cahier, seuil 5 sur 5,
// une graine, sur une scène fabriquée où le joueur touche le Lichen :
//   1. chaque condition manquante seule fait refuser « fusion impossible » (5 cas), et une seconde fusion dans l'acte
//      « fusion déjà faite » ;
//   2. `contactAmi` avance sur un pouls sans Morsure avec ≥ 3 cellules de contact, et retombe à 0 sur un pouls avec une
//      Morsure, de l'un ou de l'autre ;
//   3. après la fusion : ses cellules au joueur, son trésor ajouté, son cœur relais (moins de 4 cœurs) ou tissu (4 cœurs),
//      son allèle de greffe offert sans prix, la rivale à n = 0 ;
//   4. matière exacte, ligne Échanges de somme nulle ;
//   5. aucune fusion acceptée moins de 300 tics après une Morsure entre les deux (cas fabriqué à 299 et à 300 tics).
// Et la trame du lot (partie 2 § 5.4 à § 5.6) : événement fusion (47) au champ 17, raisons 26 « fusion impossible » et 27
// « fusion déjà faite », champ 23 bit 4 (fusionnée), champ 39 colonne 15 (contactAmi) ; le rejeu de J3-42 (4) par la vraie
// Fusion (décision 97 h : la greffe offerte s'exprime au prix 0 ; exclue, elle est refusée et publiée, et reste acquise
// avec son bit gratuit).
// Montage : tests/aides/troc.mjs (sceneLichen, lumière 0, la rivale est l'organisme 2, 49 cellules en disque autour de
// (51, 15), au contact de la barre du joueur par la seule paire (46, 15) – (47, 15)), avec la notion fusionner (une aide
// du lieu, comptée parmi les notions du monde) ; deux cellules du joueur naissent en (47, 14) et (47, 16) : trois cellules
// du joueur touchent alors la rivale ((46, 15), (47, 14), (47, 16)). Les commandes passent par l'exécuteur `traiter`
// (commandes.js), hors du tic.
// Lectures du lot R8 (Choix portés au directeur, docs/v2/j3/lot-r8.md) :
// - « toucher » : une cellule du joueur dont une des 4 voisines est une cellule de la rivale ;
// - « une Morsure entre eux dans le pouls » : une épingle de Morsure de l'un sur l'autre posée dans le pouls (son tic,
//   etatJ2.derniereMorsure de la rivale, dans le pouls) ou tenue à la fin du pouls ;
// - condition 3 au tic de la commande : contactAmi ≥ 5, aucune Morsure entre eux depuis moins de 300 tics et aucune
//   épingle de Morsure tenue entre eux (le garde de 300 tics fait tenir le point 5 sur un contactAmi fabriqué : un
//   compteur seul ne s'y lit pas, une Morsure le remet à 0 et cinq pouls pleins font au moins 301 tics) ;
// - « biomasse vivante » : Σ m des cellules vivantes ;
// - glyphes : glyphesCommuns(joueur, rivale) ≥ glyphesFusion du jeu du génome du joueur (3, l'Anastomose 2) ;
// - l'ordre des refus : notion fermée, organisme inconnu ou mort, invalide (pas le joueur), fusion déjà faite, cible
//   invalide (pas une rivale vivante), pas de contact (aucune cellule du joueur ne touche la rivale au tic de la commande),
//   fusion impossible ;
// - le cœur de la rivale devient un cœur du joueur (provisoire 0 : il ne fond pas dans le cœur de départ du même corps),
//   à sa cellule, son trésor à 0 ; tout le trésor de la rivale passe au cœur du joueur le plus proche de la cellule de
//   contact (celui du Troc), au-delà du plafond s'il le faut (décision 17) ; les cellules reçues sont révélées au joueur ;
// - l'événement fusion { org: 1, rivale, cellules, tresor } (tresor : la liste par nutriment) se range au champ 17 en
//   a1 = la rivale, a2 = les cellules, a3 = round(S) + 65 536·round(P) du trésor passé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere, empreinteMonde, retirer, soumettre } from '../src/logique/monde.js';
import { naitre, nouveauCoeur } from '../src/logique/corps.js';
import { leverEpingle, TYPE_MORSURE } from '../src/logique/intention.js';
import { plafondCoeur } from '../src/logique/coeur.js';
import { ecrireRelations } from '../src/logique/troc.js';
import { conditionsFusion, avancerContactAmi } from '../src/logique/fusion.js';
import { DONNEES_RIVALES } from '../src/logique/rivales/donnees.js';
import { L_PAROI, L_RYTHME, L_METABOLISME, L_REPRODUCTION } from '../src/logique/evolution/genome.js';
import { estAcquis } from '../src/logique/evolution/acquis.js';
import { RAISONS } from '../src/logique/commandes.js';
import * as F from '../src/logique/trame-format.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sceneTroc, poserTresor, executer, refusDe, NOTIONS_TROC } from './aides/troc.mjs';

const NOTIONS_R8 = Object.freeze([...NOTIONS_TROC, 'fusionner']);
const SYMBIOSE = 3;   // la greffe du Lichen (souche 4 ; evolution/greffes.js)
const LIEN = Object.freeze([[47, 14], [47, 16]]);
const fusion = (cible = 2) => ({ type: 'traiter', org: 1, cible, acte: 'fusionner' });

/** La scène (voir l'en-tête) : sceneTroc avec la notion fusionner, et les deux cellules du lien nées au joueur. */
function scene(o = {}) {
  const s = sceneTroc({ notions: NOTIONS_R8, ...o }), { monde, joueur } = s, L = monde.L;
  for (const [x, y] of LIEN) assert.ok(naitre(monde, joueur, y * L + x, 0.6), `(${x}, ${y}) naît au joueur`);
  return s;
}
/** Toutes les conditions réunies : Humeur +5, contactAmi 5 (fabriqué) ; glyphes égaux (génomes sauvages), biomasse du
 * joueur au-dessus, aucune Morsure, aucune fusion faite. */
function pret(s) { s.lichen.humeur[0] = 5; s.lichen.etatJ2.contactAmi = DONNEES_RIVALES.fusion.contactAmi; return s; }

// les cellules du joueur qui touchent la rivale r (4 voisines), comptées ici à part du code
function contacts(monde, r = 2) {
  const L = monde.L, j = monde.organismes[1], p = monde.proprio;
  let n = 0;
  for (let a = 0; a < j.n; a++) { const i = j.liste[a]; if (p[i - 1] === r || p[i + 1] === r || p[i - L] === r || p[i + L] === r) n++; }
  return n;
}
// la matière de l'organisme o, nutriment k, écrite ici à part de bilan.js (tissu, écart, stock mobile, réserve, chantier,
// trésors, reste d'une Poussée de o)
function matiereDe(monde, o, k) {
  const org = monde.organismes[o], P = org.P;
  let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    s += P.composition[k] * monde.m[i] + monde.mtEcart[k][i] + (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i]
      + monde.provision[k][i] + monde.chantier[k][i];
  }
  for (const H of org.etat.coeurs) s += H.tresor[k];
  if (k === 0) for (const p of monde.etatJ2.poussees) if (p.org === o) s += p.reste;
  return s;
}
// mord la cellule (x, y) de `cible` par `org`, la cellule révélée au mordeur ; rend le numéro de l'épingle
function mordre(monde, org, cible, x, y) {
  const o = monde.organismes[org], i = y * monde.L + x;
  assert.equal(monde.proprio[i], cible);
  o.revele[i] = 1;
  const evs = executer(monde, { type: 'mordre', org, cible, x, y });
  assert.equal(refusDe(evs), null, `la Morsure de ${org} sur ${cible} n'est pas refusée`);
  const e = o.etat.intentions.at(-1);
  assert.equal(e.type, TYPE_MORSURE);
  return e.n;
}

test('J3-30 (1) : chaque condition manquante seule fait refuser « fusion impossible » (26), état inchangé ; le témoin passe ; une seconde fusion dans l\'acte, « fusion déjà faite » (27)', () => {
  assert.equal(RAISONS['fusion impossible'], 26); assert.equal(RAISONS['fusion déjà faite'], 27);
  const cas = prep => {
    const s = pret(scene()); prep(s);
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, fusion()));
    if (r !== null) assert.equal(empreinteMonde(s.monde), avant, 'refus : état inchangé');
    return r;
  };
  const sortie = new Uint8Array(5);
  // le témoin : toutes les conditions réunies (conditionsFusion les écrit une à une dans `sortie`)
  const t = pret(scene());
  assert.equal(contacts(t.monde), 3, 'trois cellules du joueur touchent la rivale');
  assert.equal(conditionsFusion(t.monde, 2, sortie), true);
  assert.deepEqual([...sortie], [1, 1, 1, 1, 1]);
  assert.equal(cas(() => {}), null, 'témoin : la fusion passe');
  // les cinq cas, chacun seul : Humeur +4 ; 2 glyphes communs (Paroi et Rythme changés) ; contactAmi 4 ; une Morsure à
  // 299 tics ; biomasse du joueur sous celle de la rivale (Σ m ; ses cellules restent plus nombreuses)
  const manques = [
    ['Humeur +4', s => { s.lichen.humeur[0] = 4; }, 0],
    ['2 glyphes communs', s => { s.joueur.genome[L_PAROI] = 1; s.joueur.genome[L_RYTHME] = 1; }, 1],
    ['contactAmi 4', s => { s.lichen.etatJ2.contactAmi = 4; }, 2],
    ['Morsure à 299 tics', s => { s.monde.tic = 600; leverEpingle(s.monde, s.joueur, mordre(s.monde, 1, 2, 47, 15)); s.monde.tic = 899; s.lichen.humeur[0] = 5; }, 2],
    ['biomasse inférieure', s => { for (let a = 0; a < s.joueur.n; a++) s.monde.m[s.joueur.liste[a]] = 0.05; assert.ok(s.joueur.n > s.lichen.n); }, 3],
  ];
  for (const [nom, prep, c] of manques) {
    const s = pret(scene()); prep(s);
    assert.equal(conditionsFusion(s.monde, 2, sortie), false, nom);
    const attendu = [1, 1, 1, 1, 1]; attendu[c] = 0;
    assert.deepEqual([...sortie], attendu, `${nom} : la seule condition ${c + 1} manque`);
    const r = cas(prep);
    assert.ok(r !== null, `${nom} : refusé`); assert.equal(r.raison, 'fusion impossible', nom); assert.equal(r.code, 26);
  }
  // l'Anastomose (glyphesFusion 2) : 2 glyphes communs suffisent ; un autre allèle de Reproduction, non
  const anas = s => { s.joueur.genome[L_PAROI] = 1; s.joueur.genome[L_REPRODUCTION] = 1; };
  assert.equal(cas(anas), null, 'Anastomose, 2 glyphes communs (Rythme, Métabolisme) : la fusion passe');
  assert.equal(cas(s => { s.joueur.genome[L_PAROI] = 1; s.joueur.genome[L_REPRODUCTION] = 2; }).raison, 'fusion impossible', 'sans l\'Anastomose, 2 glyphes ne suffisent pas');
  // une seconde fusion dans l'acte : la vraie, puis une seconde commande
  const s = pret(scene());
  assert.equal(refusDe(executer(s.monde, fusion())), null);
  assert.equal(s.monde.etatJ2.fusionFaite, 1, 'la fusion de l\'acte est faite');
  const r2 = refusDe(executer(s.monde, fusion()));
  assert.ok(r2 !== null); assert.equal(r2.raison, 'fusion déjà faite'); assert.equal(r2.code, 27);
  // fabriquée : une fusion déjà faite dans l'acte, la rivale là, toutes les conditions réunies
  const f = cas(x => { x.monde.etatJ2.fusionFaite = 1; });
  assert.ok(f !== null); assert.equal(f.raison, 'fusion déjà faite'); assert.equal(f.code, 27);
  assert.equal(conditionsFusion(pret(scene()).monde, 2, sortie), true);
  const g = pret(scene()); g.monde.etatJ2.fusionFaite = 1;
  assert.equal(conditionsFusion(g.monde, 2, sortie), false); assert.deepEqual([...sortie], [1, 1, 1, 1, 0], 'condition 5 : aucune fusion faite dans l\'acte');
});

test('J3-30 (1) suite : l\'ordre des refus — notion fermée, invalide (pas le joueur), fusion déjà faite, cible invalide, pas de contact, fusion impossible ; à l\'acte I, l\'acte n\'existe pas (« invalide »)', () => {
  const cas = (prep, c = fusion(), o = {}) => {
    const s = pret(scene(o)); prep(s);
    const avant = empreinteMonde(s.monde), r = refusDe(executer(s.monde, c));
    assert.ok(r !== null, 'refusé');
    assert.equal(empreinteMonde(s.monde), avant, 'refus : état inchangé');
    return r.raison;
  };
  const sansContact = s => { const L = s.monde.L; for (const i of [15 * L + 46, 14 * L + 47, 16 * L + 47]) retirer(s.monde, i); assert.equal(contacts(s.monde), 0); };
  const deja = s => { s.monde.etatJ2.fusionFaite = 1; };
  const humeur = s => { s.lichen.humeur[0] = 0; };
  assert.equal(cas(() => {}, fusion(), { notions: NOTIONS_TROC }), 'notion fermée');
  assert.equal(cas(deja, { ...fusion(), org: 2 }), 'invalide', 'un geste du joueur');
  assert.equal(cas(deja, fusion(1)), 'fusion déjà faite');
  assert.equal(cas(() => {}, fusion(1)), 'cible invalide');
  assert.equal(cas(() => {}, fusion(7)), 'cible invalide');
  assert.equal(cas(s => { sansContact(s); humeur(s); }), 'pas de contact');
  assert.equal(cas(humeur), 'fusion impossible');
  // à l'acte I, l'acte fusionner suit le chemin du J2 (comme troc, tribut et pacte)
  const s = pret(scene()); s.monde.etat.acte = 1;
  const r = refusDe(executer(s.monde, fusion()));
  assert.ok(r !== null); assert.equal(r.code, 5);
});

test('J3-30 (2) : contactAmi avance à la fin d\'un pouls sans Morsure avec ≥ 3 cellules de contact, retombe à 0 sur un pouls avec une Morsure de l\'un ou de l\'autre, ou avec moins de 3 cellules', () => {
  const s = scene(), { monde, joueur, lichen } = s, L = monde.L;
  assert.equal(lichen.etatJ2.contactAmi, 0, 'au chargement : 0');
  let p = 0;
  // la fin du pouls p (tic 60·p + 59) ; les gestes du pouls sont faits avant, à un tic du pouls
  const finPouls = (geste = () => {}) => { monde.tic = 60 * p + 10; geste(); monde.tic = 60 * p + 59; avancerContactAmi(monde); p++; return lichen.etatJ2.contactAmi; };
  assert.equal(contacts(monde), 3);
  assert.deepEqual([finPouls(), finPouls(), finPouls()], [1, 2, 3], 'trois pouls sans Morsure, trois cellules : 1, 2, 3');
  // une Morsure du joueur dans le pouls, levée avant sa fin : 0 ; le pouls suivant reprend à 1
  assert.equal(finPouls(() => leverEpingle(monde, joueur, mordre(monde, 1, 2, 47, 15))), 0, 'Morsure du joueur : 0');
  assert.equal(finPouls(), 1);
  // une Morsure de la rivale sur le joueur : 0
  assert.equal(finPouls(() => leverEpingle(monde, lichen, mordre(monde, 2, 1, 46, 15))), 0, 'Morsure de la rivale : 0');
  assert.deepEqual([finPouls(), finPouls()], [1, 2]);
  // une épingle de Morsure posée à un pouls et tenue au suivant : 0 aux deux
  const n = finPouls(() => mordre(monde, 1, 2, 47, 15)) === 0 ? joueur.etat.intentions.at(-1).n : -1;
  assert.ok(n >= 0, 'pouls de la Morsure : 0');
  assert.equal(finPouls(), 0, 'Morsure tenue à la fin du pouls suivant : 0');
  leverEpingle(monde, joueur, n);
  assert.equal(finPouls(), 1, 'levée : le compte reprend');
  // deux cellules de contact seulement : 0, sans Morsure
  retirer(monde, 16 * L + 47); assert.equal(contacts(monde), 2);
  assert.equal(finPouls(), 0, 'deux cellules : 0');
  assert.ok(naitre(monde, joueur, 16 * L + 47, 0.6)); assert.equal(contacts(monde), 3);
  assert.deepEqual([finPouls(), finPouls(), finPouls(), finPouls(), finPouls()], [1, 2, 3, 4, 5], 'cinq pouls : 5, le seuil de la fusion');
  assert.equal(DONNEES_RIVALES.fusion.contactAmi, 5); assert.equal(DONNEES_RIVALES.fusion.cellules, 3);
});

test('J3-30 (2) suite : la règle du tic avance contactAmi à l\'étape de fin de pouls seulement (tic ≡ 59), pas aux autres tics', () => {
  const s = scene(), { monde, lichen } = s;
  // un tic ordinaire : rien
  lichen.etatJ2.contactAmi = 2;
  avancer(monde);
  assert.equal(lichen.etatJ2.contactAmi, 2, 'tic 0 : inchangé');
  // le tic de fin de pouls (posé à 59) : le compte suit les cellules de contact de l'état d'après le tic
  monde.tic = 59;
  avancer(monde);
  const c = contacts(monde);
  assert.ok(c >= 3, `${c} cellules de contact après le tic 59`);
  assert.equal(lichen.etatJ2.contactAmi, 3, 'tic 59 : 2 + 1');
  avancer(monde);
  assert.equal(lichen.etatJ2.contactAmi, 3, 'tic 60 : inchangé');
});

test('J3-30 (3) : après la fusion — ses cellules au joueur (matière des cellules inchangée), son trésor ajouté au-delà du plafond, son cœur un cœur du joueur (moins de 4 cœurs), sa greffe offerte sans prix, la rivale à n = 0 sans organismeMort ; fusion publié', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s, K = monde.K;
  const pJ = [plafondCoeur(monde, joueur, 0, 0), plafondCoeur(monde, joueur, 1, 0)];
  poserTresor(joueur, 0, [pJ[0] - 5, pJ[1] - 5]); poserTresor(lichen, 0, [30, 25]);
  const cellules = Array.from(lichen.liste.subarray(0, lichen.n)), coeurR = lichen.etat.coeurs[0].cellule, nJ = joueur.n;
  const champs = ['m', 'vol', 'tissu'], parK = ['phi', 'provision', 'chantier', 'mtEcart'];
  const avant = cellules.map(i => [...champs.map(c => monde[c][i]), ...parK.flatMap(c => Array.from({ length: K }, (_, k) => monde[c][k][i]))]);
  assert.equal(joueur.etat.coeurs.length, 1);
  const evs = executer(monde, fusion());
  assert.equal(refusDe(evs), null, 'la fusion passe');
  // les cellules
  assert.equal(lichen.n, 0, 'la rivale à n = 0');
  assert.equal(joueur.n, nJ + cellules.length, 'ses cellules au joueur');
  for (let a = 0; a < cellules.length; a++) {
    const i = cellules[a];
    assert.equal(monde.proprio[i], 1, `cellule ${i} au joueur`);
    assert.equal(joueur.revele[i], 1, `cellule ${i} révélée au joueur`);
    const apres = [...champs.map(c => monde[c][i]), ...parK.flatMap(c => Array.from({ length: K }, (_, k) => monde[c][k][i]))];
    if (i !== coeurR) assert.deepEqual(apres, avant[a], `cellule ${i} : rien ne change de sa matière`);
  }
  // le trésor, entier, au cœur du joueur (au-delà de son plafond)
  assert.deepEqual(joueur.etat.coeurs[0].tresor.slice(0, 2), [pJ[0] - 5 + 30, pJ[1] - 5 + 25], 'trésor ajouté, au-delà du plafond');
  // le cœur : un cœur du joueur, sur sa cellule (le joueur avait 1 cœur)
  assert.equal(joueur.etat.coeurs.length, 2, 'un cœur de plus');
  const H = joueur.etat.coeurs[1];
  assert.equal(H.cellule, coeurR); assert.equal(monde.tissu[coeurR], 1);
  assert.deepEqual(H.tresor.slice(0, 2), [0, 0], 'son trésor est passé');
  // la greffe du Lichen (Symbiose) offerte : acquise, bit gratuit, en attente au prix 0
  assert.ok(estAcquis(joueur, { greffe: SYMBIOSE }), 'Symbiose acquise');
  assert.equal(joueur.greffeOfferte[0] & (1 << (SYMBIOSE - 1)), 1 << (SYMBIOSE - 1), 'le bit gratuit');
  assert.deepEqual(joueur.etatJ2.expressionEnAttente, { locus: -1, allele: -1, greffe: SYMBIOSE, case: 0 });
  // l'événement, l'état
  const e = evs.filter(x => x.type === 'fusion');
  assert.equal(e.length, 1, 'fusion publié une fois');
  assert.deepEqual([e[0].org, e[0].rivale, e[0].cellules, e[0].tresor.slice(0, 2)], [1, 2, cellules.length, [30, 25]]);
  assert.equal(lichen.etatJ2.fusionnee, true); assert.equal(monde.etatJ2.fusionFaite, 1);
  // deux secondes de jeu : aucun organismeMort, le cœur reçu ne fond pas, la greffe s'exprime au prix 0 à la fin du pouls
  const n0 = monde.evenements.length;
  while (monde.tic < 60) avancer(monde);
  const ev = monde.evenements.slice(n0);
  assert.equal(ev.filter(x => x.type === 'organismeMort').length, 0, 'aucun organismeMort');
  assert.equal(ev.filter(x => x.type === 'coeurFondu').length, 0, 'le cœur reçu ne fond pas');
  assert.equal(joueur.etat.coeurs.length, 2, 'deux cœurs');
  assert.ok(joueur.etat.coeurs.every(h => monde.proprio[h.cellule] === 1), 'chacun sur une cellule du joueur');
  const x = ev.filter(v => v.type === 'expression');
  assert.equal(x.length, 1, 'la greffe offerte s\'exprime à la fin du pouls');
  assert.equal(x[0].greffe, SYMBIOSE);
  assert.ok([...joueur.greffes].includes(SYMBIOSE)); assert.equal(joueur.greffeOfferte[0] & (1 << (SYMBIOSE - 1)), 0, 'la première expression a pris la gratuité');
});

test('J3-30 (3) suite : à 4 cœurs, le cœur de la rivale devient du tissu ; J3-42 (4) par la vraie Fusion — la greffe exclue (Phototrophe) est refusée et publiée, acquise avec son bit gratuit', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s, L = monde.L;
  for (const [x, y] of [[20, 15], [30, 15], [40, 15]]) { const i = y * L + x; joueur.etat.coeurs.push(nouveauCoeur(monde.K, i, joueur.etat.coeurs[0].prochain, 0, 0)); monde.tissu[i] = 1; }
  assert.equal(joueur.etat.coeurs.length, 4);
  const coeurR = lichen.etat.coeurs[0].cellule;
  assert.equal(refusDe(executer(monde, fusion())), null);
  assert.equal(joueur.etat.coeurs.length, 4, 'toujours 4 cœurs');
  assert.equal(monde.proprio[coeurR], 1); assert.equal(monde.tissu[coeurR], 0, 'sa cellule de cœur est du tissu');
  assert.equal(lichen.n, 0);
  // Phototrophe (Métabolisme 3) exclut Symbiose ; les glyphes restent 3 sur 4 (Paroi, Rythme, Reproduction)
  const t = pret(scene()); t.joueur.genome[L_METABOLISME] = 3;
  const evs = executer(t.monde, fusion());
  const refus = evs.filter(e => e.type === 'refus');
  assert.deepEqual(refus.map(e => [e.commande, e.raison, e.code]), [['exprimer', 'greffe exclue', 29]], 'la greffe exclue est refusée, publiée');
  assert.ok(evs.some(e => e.type === 'fusion'), 'la fusion a lieu');
  assert.ok(estAcquis(t.joueur, { greffe: SYMBIOSE }), 'acquise');
  assert.equal(t.joueur.greffeOfferte[0] & (1 << (SYMBIOSE - 1)), 1 << (SYMBIOSE - 1), 'son bit gratuit');
  assert.equal(t.joueur.etatJ2.expressionEnAttente, null, 'rien n\'attend');
});

test('J3-30 (4) : matière exacte à la fusion et à chaque tic des 120 suivants, ligne Échanges de somme nulle (la matière de la rivale), arrondis des bilans comme sans fusion', () => {
  const jouer = avecFusion => {
    const s = pret(scene()), { monde, joueur, lichen } = s, K = monde.K;
    poserTresor(lichen, 0, [30, 25]);
    const m0 = Array.from({ length: K }, (_, k) => matiere(monde, k)), MR = Array.from({ length: K }, (_, k) => matiereDe(monde, 2, k));
    const MJ = Array.from({ length: K }, (_, k) => matiereDe(monde, 1, k));
    if (avecFusion) {
      assert.equal(refusDe(executer(monde, fusion())), null);
      for (let k = 0; k < K; k++) {
        assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k} exacte à la fusion`);
        assert.ok(Math.abs(matiereDe(monde, 1, k) - (MJ[k] + MR[k])) <= 1e-9 * m0[k], `le joueur porte sa matière et celle de la rivale (${k})`);
        assert.equal(matiereDe(monde, 2, k), 0);
        assert.ok(Math.abs(joueur.etatJ2.echange[k] - MR[k]) <= 1e-12 * m0[k], `Échanges du joueur : + ${MR[k]} (${k})`);
        assert.equal(joueur.etatJ2.echange[k] + lichen.etatJ2.echange[k], 0, `Échanges de ${k} : somme nulle`);
      }
    }
    while (monde.tic < 120) {
      avancer(monde);
      for (let k = 0; k < K; k++) assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `tic ${monde.tic - 1} : matière de ${k}`);
    }
    return [joueur, lichen].map(o => Array.from(o.etat.bilan.arrondi));
  };
  const a = jouer(true), b = jouer(false);
  for (let o = 0; o < 2; o++) for (let k = 0; k < 2; k++) assert.ok(Math.abs(a[o][k] - b[o][k]) < 1, `organisme ${o + 1}, k ${k} : arrondi ${a[o][k]} contre ${b[o][k]}`);
});

test('J3-30 (5) : aucune fusion acceptée moins de 300 tics après une Morsure entre les deux — refusée à 299, acceptée à 300 (contactAmi fabriqué), dans les deux sens ; une épingle tenue la refuse toujours', () => {
  const essai = (org, ecart, lever = true) => {
    const s = pret(scene()), { monde } = s;
    monde.tic = 1000;
    const [cible, x, y] = org === 1 ? [2, 47, 15] : [1, 46, 15];
    const n = mordre(monde, org, cible, x, y);
    if (lever) leverEpingle(monde, monde.organismes[org], n);
    monde.tic = 1000 + ecart; pret(s);
    return refusDe(executer(monde, fusion()));
  };
  for (const org of [1, 2]) {
    const r = essai(org, 299);
    assert.ok(r !== null, `Morsure de ${org}, 299 tics : refusée`); assert.equal(r.raison, 'fusion impossible');
    assert.equal(essai(org, 300), null, `Morsure de ${org}, 300 tics : acceptée`);
    const t = essai(org, 3000, false);
    assert.ok(t !== null && t.raison === 'fusion impossible', `Morsure de ${org} tenue : refusée`);
  }
});

test('trame (lot R8) : fusion (47) au champ 17 ; raisons 26 et 27 ; champ 23 bit 4 (fusionnée) ; champ 39 colonne 15 (contactAmi)', () => {
  assert.equal(F.EVENEMENTS.fusion, 47); assert.equal(F.NOMS_EVENEMENTS[47], 'fusion');
  assert.equal(F.RAISONS.fusionImpossible, 26); assert.equal(F.RAISONS.fusionDejaFaite, 27);
  assert.equal(F.SO_FUSIONNEE, 16); assert.equal(F.RL_CONTACT_AMI, 15);
  const s = pret(scene()), { monde, lichen } = s;
  poserTresor(lichen, 0, [30.4, 25.6]);
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = creerEcrivain(monde, [tampon]), lecteur = creerLecteur();
  const lus = [];
  const tic = (avant = () => {}) => {
    avant();
    avancer(monde); ecrireTrame(E, 0);
    const v = lecteur.lire(tampon), ev = v.evenements;
    let r = 0;
    for (; r < ev.length / 4 && ev[4 * r] !== 0; r++) if (ev[4 * r] === 47) lus.push(Array.from(ev.subarray(4 * r, 4 * r + 4)));
    validerEvenements(E, r);
    return v;
  };
  const etat = v => v.souches[F.SO_LARGEUR * 1 + F.SO_ETAT];
  const rel = new Int32Array(F.RL_LARGEUR * F.RL_LIGNES); ecrireRelations(monde, rel);
  assert.equal(rel[F.RL_CONTACT_AMI], 5, 'champ 39, colonne 15 : contactAmi');
  lichen.etatJ2.contactAmi = 3; ecrireRelations(monde, rel);
  assert.equal(rel[F.RL_CONTACT_AMI], 3);
  assert.deepEqual(Array.from(rel.subarray(F.RL_RESERVE, F.RL_RESERVE + 3)), [0, 0, 0], 'colonnes 12 à 14 (raid, lot R9) : 0');
  let v = tic();
  assert.equal(etat(v) & F.SO_FUSIONNEE, 0, 'champ 23 : pas fusionnée');
  assert.equal(v.relations[F.RL_CONTACT_AMI], 3, 'champ 39 lu : 3');
  const n = lichen.n;
  v = tic(() => { pret(s); soumettre(monde, fusion()); });
  assert.equal(lichen.n, 0, 'la fusion a eu lieu');
  assert.equal(etat(v) & F.SO_FUSIONNEE, F.SO_FUSIONNEE, 'champ 23 : bit 4');
  assert.equal(etat(v) & F.SO_VIVANT, 0, 'champ 23 : plus vivante');
  assert.deepEqual(lus, [[47, 2, n, 30 + 65536 * 26]], 'a1 la rivale, a2 les cellules, a3 = round(S) + 65 536·round(P)');
});

// Essai après le code (lot R8, lot-r8.md § 5.1) : la mutation F15 (« les cellules reçues ne sont pas révélées au joueur »)
// survivait, toutes les cellules du Lichen étant déjà révélées au joueur sur cette scène. Ici, celles qui ne touchent pas
// le joueur lui sont cachées avant la fusion.
test('J3-30 (3) suite : les cellules reçues, même cachées avant la fusion, sont révélées au joueur', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s, L = monde.L, p = monde.proprio;
  const cellules = Array.from(lichen.liste.subarray(0, lichen.n));
  const loin = cellules.filter(i => p[i - 1] !== 1 && p[i + 1] !== 1 && p[i - L] !== 1 && p[i + L] !== 1);
  assert.ok(loin.length > 0 && loin.length < cellules.length, 'des cellules de la rivale loin du joueur');
  for (const i of loin) joueur.revele[i] = 0;
  assert.equal(refusDe(executer(monde, fusion())), null, 'la fusion passe, ses cellules de contact restent révélées');
  assert.equal(lichen.n, 0);
  for (const i of cellules) assert.equal(joueur.revele[i], 1, `cellule ${i} révélée au joueur`);
});

// Lot R9b (décision 135 f) : les quatre trous d'essai de contre-r8.md, chacun vu échouer sous la mutation qu'il nomme
// (mutations de la contre-épreuve, contre-r8.md § 3, refaites dans tools/sondes/mutations-r9b.mjs).
// m1 (E1, `pos` des cellules reçues non tenu) : après la fusion, pos[liste[a]] = a pour tout le joueur ; puis une cellule
// reçue retirée, la liste et pos restent d'accord.
test('J3-30 (3), m1 de contre-r8.md : après la fusion, pos[liste[a]] = a pour tout le joueur, et encore après le retrait d\'une cellule reçue', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s;
  const recues = Array.from(lichen.liste.subarray(0, lichen.n)), coeurR = lichen.etat.coeurs[0].cellule;
  assert.equal(refusDe(executer(monde, fusion())), null);
  const tenu = q => { for (let a = 0; a < joueur.n; a++) assert.equal(monde.pos[joueur.liste[a]], a, `${q} : pos de la cellule ${joueur.liste[a]} (rang ${a})`); };
  tenu('après la fusion');
  const i = recues.find(c => c !== coeurR), n = joueur.n;
  retirer(monde, i);
  assert.equal(joueur.n, n - 1); assert.equal(monde.proprio[i], 0); assert.equal(monde.pos[i], -1);
  tenu('après le retrait');
  assert.ok(!Array.from(joueur.liste.subarray(0, joueur.n)).includes(i), 'la cellule retirée hors de la liste');
});

// m4 (E2, la liste des cœurs de la rivale gardée) : la rivale fusionnée n'a plus de cœur.
test('J3-30 (3), m4 de contre-r8.md : la rivale fusionnée n\'a plus de cœur (etat.coeurs vide)', () => {
  const s = pret(scene()), { monde, lichen } = s;
  assert.ok(lichen.etat.coeurs.length >= 1);
  assert.equal(refusDe(executer(monde, fusion())), null);
  assert.equal(lichen.etat.coeurs.length, 0, 'lichen.etat.coeurs.length');
});

// m2 (E4, le reste d'une Poussée de la rivale non versé au joueur) : une Poussée de la rivale en cours au tic de la
// fusion (fabriquée : 40 S ôtés de son cœur, sur la première ligne libre, comme poussee.js la remplit) ; son reste va au
// cœur du joueur, la ligne est remise à vide, et J3-30 (4) tient (matière exacte, Échanges de somme nulle).
test('J3-30 (4), m2 de contre-r8.md : une Poussée de la rivale en cours à la fusion — son reste au cœur du joueur, la ligne remise à vide, matière exacte 120 tics', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s, K = monde.K;
  poserTresor(lichen, 0, [70, 25]);
  const PZ = monde.etatJ2.poussees, p = PZ.find(x => x.org === 0 || x.fin <= monde.tic);
  assert.ok(p !== undefined, 'une ligne libre');
  lichen.etat.coeurs[0].tresor[0] -= 40;
  p.org = lichen.id; p.coeur = 0; p.epingle = 0; p.reste = 40; p.fin = monde.tic + 60;
  const m0 = Array.from({ length: K }, (_, k) => matiere(monde, k)), MR = Array.from({ length: K }, (_, k) => matiereDe(monde, 2, k));
  const T0 = joueur.etat.coeurs[0].tresor[0];
  assert.equal(refusDe(executer(monde, fusion())), null);
  assert.equal(joueur.etat.coeurs[0].tresor[0], T0 + 30 + 40, 'le trésor S de la rivale et le reste de sa Poussée');
  assert.deepEqual([p.org, p.reste, p.fin], [0, 0, -1], 'la ligne de la Poussée remise à vide');
  for (let k = 0; k < K; k++) {
    assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k} exacte à la fusion`);
    assert.ok(Math.abs(joueur.etatJ2.echange[k] - MR[k]) <= 1e-12 * m0[k], `Échanges du joueur : + ${MR[k]} (${k})`);
    assert.equal(joueur.etatJ2.echange[k] + lichen.etatJ2.echange[k], 0, `Échanges de ${k} : somme nulle`);
  }
  while (monde.tic < 120) {
    avancer(monde);
    for (let k = 0; k < K; k++) assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `tic ${monde.tic - 1} : matière de ${k}`);
  }
});

// m3 (S2, l'écart des paramètres soustrait de mtEcart) : J3-30 (4) rejoué avec une rivale aux paramètres différents
// (composition et capacités du Lichen × 1,25, posées avant la scène relevée) : la branche mtEcart de la fusion est
// visitée, la matière reste exacte à la fusion et 120 tics.
test('J3-30 (4), m3 de contre-r8.md : rivale aux paramètres différents (composition et capacités × 1,25) — matière exacte à la fusion et 120 tics', () => {
  const s = pret(scene()), { monde, joueur, lichen } = s, K = monde.K;
  const P = lichen.P;
  for (const nom of ['composition', 'capacite', 'capaciteVeine']) for (let k = 0; k < K; k++) P[nom][k] *= 1.25;
  for (let k = 0; k < K; k++) assert.ok(['composition', 'capacite', 'capaciteVeine'].some(nom => P[nom][k] !== joueur.P[nom][k]), `paramètres différents (${k})`);
  poserTresor(lichen, 0, [30, 25]);
  const m0 = Array.from({ length: K }, (_, k) => matiere(monde, k)), MR = Array.from({ length: K }, (_, k) => matiereDe(monde, 2, k));
  const ecart0 = Array.from({ length: K }, (_, k) => monde.mtEcart[k].reduce((a, b) => a + Math.abs(b), 0));
  assert.equal(refusDe(executer(monde, fusion())), null);
  for (let k = 0; k < K; k++) {
    assert.ok(monde.mtEcart[k].reduce((a, b) => a + Math.abs(b), 0) > ecart0[k], `mtEcart de ${k} reçoit l'écart des paramètres`);
    assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `matière de ${k} exacte à la fusion (${matiere(monde, k)} contre ${m0[k]})`);
    assert.ok(Math.abs(joueur.etatJ2.echange[k] - MR[k]) <= 1e-12 * m0[k], `Échanges du joueur : + ${MR[k]} (${k})`);
  }
  while (monde.tic < 120) {
    avancer(monde);
    for (let k = 0; k < K; k++) assert.ok(Math.abs(matiere(monde, k) - m0[k]) <= 1e-12 * m0[k], `tic ${monde.tic - 1} : matière de ${k}`);
  }
});

test('275 (g) : un Appel qui visait son cœur ne cherche plus ce cœur après la Fusion (avant : une erreur à chaque rappel du tic, la partie figée)', () => {
  for (const quatre of [false, true]) {   // (son cœur passe au joueur, ou devient du tissu à 4 cœurs)
    const s = pret(scene()), { monde, joueur, lichen } = s, L = monde.L;
    monde.etatJ2.lieu = { ...monde.etatJ2.lieu, appelDroit: 1 };   // (décision 212 a : l'ordre posé sur un cœur le suit ; aucun lieu d'aujourd'hui n'ouvre à la fois ceci et la Fusion)
    if (quatre) for (const x of [20, 30, 40]) { const i = 15 * L + x; joueur.etat.coeurs.push(nouveauCoeur(monde.K, i, joueur.etat.coeurs[0].prochain, 0, 0)); monde.tissu[i] = 1; }
    const c = lichen.etat.coeurs[0].cellule; joueur.revele[c] = 1;
    assert.equal(refusDe(executer(monde, { type: 'appeler', org: 1, x: c % L, y: (c / L) | 0 })), null);
    assert.equal(joueur.etatJ2.visees.filter(v => v.org === 2).length, 1, 'l\'Appel vise son cœur');
    assert.equal(refusDe(executer(monde, fusion())), null, 'la fusion passe');
    assert.deepEqual(joueur.etatJ2.visees.filter(v => v.org !== 0), [], 'plus aucun ordre ne vise un cœur de la rivale fusionnée');
    assert.deepEqual(joueur.etat.intentions.map(e => [e.n, e.y * L + e.x]), [[1, c]], 'l\'Appel reste où il est, ordinaire');
    const n0 = monde.evenements.length;
    while (monde.tic < 60) avancer(monde);
    assert.deepEqual(monde.evenements.slice(n0).filter(e => e.type === 'coeurHorsDeVue'), [], 'rien à dire : le joueur voit la case');
  }
});
