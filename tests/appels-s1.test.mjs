// Sprint S1, lot S1-1, paire A (docs/v2/s1/SPEC.md § 2.1 à § 2.5 ; décisions 151 et 152 du cahier du J3 ; lot S1-1a) :
// plusieurs points poussent ensemble.
// - § 2.1 le service relatif : attrait(i) = max_p [portée − (d_p(i) − dmin_p)/5 + B·[p d'abord]]⁺, B = largeur0 + largeur1·φ̄ + 1
//   (la fenêtre de service du tic, plus une note : § 2.2 et Choix A3 ; forme d'avant, 3 notes, contre-s1-1a.md, M1), d_p recalculé aux seuls
//   changements d'épingle (borne fixe de 2 × portée), dmin_p et le maximum une fois par seconde ; « max » (ou aucune
//   donnée) : la règle d'avant, au bit près ;
// - § 2.2 d'abord ; § 2.3 la prise à min(8 ; n) cellules reliées ; § 2.4 l'usure en distance géodésique ; § 2.5 les jetons.
// Les petites scènes posent et ôtent elles-mêmes les cellules du corps et jouent les deux étapes à la main (relevé des
// tenues, tic ≡ 0 ; intentions, tic ≡ 9) : ce que l'essai juge est la règle, pas une pousse.
// Mutations qui doivent faire échouer un essai : dmin_p ôté ; bonus nul ; TENU_MIN à 1 ; usure jamais remise à 0 ; usure à
// vol d'oiseau ; tenuesEpingles non sauvé ; le verrou posé à l'usure ; le champ d_p recalculé chaque seconde.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerCorps } from '../src/logique/corps.js';
import { avancer, soumettre, empreinteMonde, instantane, restaurer, matiere } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { PAS, LOIN } from '../src/logique/distances.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { RAISONS } from '../src/logique/commandes.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, empreintePartie, creerJumelle, copierDans, avancerJumelle, copierEtat, tailleEtat, restaurerPartie } from '../src/jeu/partie.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { lireLieu, avecS1, champDistance, distanceCorps, petiteScene, poser, oter, coeurEn, fenetreService, releverBonus } from './aides/s1.mjs';

const LIBRE = 0, PRIS = 1;
const PORTEE = 60;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const etats = org => org.etat.jetons.map(j => j.etat);
const numeros = org => org.etat.intentions.map(t => t.n);

/** Une petite scène sous le service relatif (usure 300 par défaut) : `cellules` du corps, cœur sur la première. */
async function scene({ L, H, murs, cellules, gisements = [], usure = 300, service = 'relatif' }) {
  const s = petiteScene({ L, H, murs });
  const nums = gisements.map(g => poserGisement(s.monde, { k: 0, quantite: 40, ...g }));
  poser(s.monde, s.org, cellules); coeurEn(s.monde, s.org, ...cellules[0]);
  for (let i = 0; i < s.monde.N; i++) s.org.revele[i] = 1;
  for (const g of nums) s.monde.etat.gisementsReveles[g] |= 1;
  INTENTION.installerService(s.monde, usure === null ? { service } : { service, usure });
  const { releverTenues } = await import('../src/logique/tenue.js');
  // une seconde : le relevé des tenues au tic ≡ 0, puis l'étape intentions au tic ≡ 9 ; rend les événements publiés
  s.seconde = () => {
    const m = s.monde, e0 = m.evenements.length;
    m.tic = Math.floor(m.tic / 10) * 10; releverTenues(m);
    m.tic += 9; INTENTION.verifierIntentions(m); m.tic += 1;
    return m.evenements.slice(e0).map(e => ({ type: e.type, epingle: e.epingle, x: e.x, y: e.y }));
  };
  s.nums = nums;
  return s;
}

/** L'attrait du § 2.1 calculé par l'essai : les champs d_p bornés à 2 × portée, dmin_p sur le corps, le maximum. */
function attraitAttendu(monde, org, pins, dabord = 0) {
  const att = new Float64Array(monde.N);
  for (const p of pins) {
    const d = champDistance(monde, p.x, p.y, 2 * PORTEE * PAS); let dmin = LOIN;
    for (let a = 0; a < org.n; a++) dmin = Math.min(dmin, d[org.liste[a]]);
    if (dmin >= LOIN) continue;
    const b = p.n === dabord ? fenetreService(org) + 1 : 0;   // (forme d'avant : 3 ; contre-s1-1a.md, M1)
    for (let i = 0; i < monde.N; i++) if (d[i] < LOIN) att[i] = Math.max(att[i], PORTEE - (d[i] - dmin) / PAS + b);
  }
  return att;
}
function memeAttrait(org, attendu, dit) {
  for (let i = 0; i < attendu.length; i++) if (Math.abs(org.attrait[i] - attendu[i]) > 1e-9) assert.fail(`${dit} : cellule ${i}, attrait ${org.attrait[i]}, attendu ${attendu[i]}`);
}

// ------------------------------------------------------------------------------------------------- § 2.1 service

// deux Appels au tic 300 d'Éveil, graine 1 (E1 du cahier), joués jusqu'au tic 1 500 ; le premier pas de B et les atteintes
function jouerE1(lieu, { dabord = false } = {}) {
  const P = creerPartie(lieu, { graine: 1 }), M = mondeDe(P), org = M.organismes[1], B = [72, 30];
  const r = { empreintes: [], atteintes: [], premierB: null, gagnante: 0 };
  let d0 = 0;
  for (let t = 0; t < 1500; t++) {
    if (t === 300) { d0 = distanceCorps(M, org, ...B); soumettreJoueur(P, { type: 'appeler', x: 68, y: 52 }); soumettreJoueur(P, { type: 'appeler', x: B[0], y: B[1] }); if (dabord) soumettreJoueur(P, { type: 'prioriser', epingle: 2 }); }
    avancerPartie(P, 1, { auDela: true });
    for (const e of evenements(P)) if (e.type === 'intentionAtteinte' && e.org === 1) r.atteintes.push([e.epingle, t]);
    if (t > 300 && t % 10 === 9 && r.premierB === null && distanceCorps(M, org, ...B) <= d0 - 2 * PAS) r.premierB = t - 300;
    if (t % 300 === 299) r.empreintes.push(empreintePartie(P));
  }
  return r;
}

test('S1 § 2.1 (E1) : deux Appels au tic 300 d\'Éveil, graine 1 — sous « relatif », la seconde épingle avance de 2 cellules avant 50 tics', () => {
  const r = jouerE1(avecS1(lireLieu('eveil')));
  assert.ok(r.premierB !== null && r.premierB < 50, `premier pas de B à ${r.premierB} tics (moins de 50 attendus)`);
});

test('S1 § 2.1 : sans donnée S1, ou sous service « max », l\'empreinte est celle d\'aujourd\'hui (relevée à 54d09c8, avant la règle)', () => {
  // relevé : creerPartie(Éveil, graine 1), les deux Appels au tic 300, empreintePartie aux tics 299, 599, 899, 1 199, 1 499
  const releve = [599318472, 2760069495, 1923824264, 3565663832, 230991763];
  const nu = jouerE1(sansS1(lireLieu('eveil')));
  assert.deepEqual(nu.empreintes, releve); assert.deepEqual(nu.atteintes, [[1, 819], [2, 1429]]);
  assert.ok(nu.premierB > 50, `sous « max », la seconde attend (${nu.premierB} tics)`);
  // service « max » écrit dans le lieu : la même partie (la donnée du lieu entre à l'état, donc à l'empreinte : on compare les faits)
  const max = sansS1(lireLieu('eveil')); max.service = 'max';
  assert.deepEqual(jouerE1(max).atteintes, nu.atteintes);
});

test('S1 § 2.1 : la formule — deux épingles, dmin_p et le maximum relus à chaque seconde, une épingle seule vaut portée au bord le plus proche', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16), usure: null }), { monde, org } = s;
  INTENTION.appelerEpingle(monde, org, 45, 14, 2); INTENTION.appelerEpingle(monde, org, 8, 14, 2);
  const pins = org.etat.intentions.map(t => ({ n: t.n, x: t.x, y: t.y }));
  memeAttrait(org, attraitAttendu(monde, org, pins), 'à la pose');
  // la formule du bord : la voisine libre la plus proche de chaque épingle a le même attrait (portée + 1), 18 cellules ou 12
  assert.equal(org.attrait[14 * monde.L + 27], PORTEE + 1); assert.equal(org.attrait[14 * monde.L + 19], PORTEE + 1);
  poser(monde, org, rect(27, 14, 30, 14));
  s.seconde();
  memeAttrait(org, attraitAttendu(monde, org, pins), 'le bord a avancé de 4 cellules vers la première');
  assert.equal(org.attrait[14 * monde.L + 31], PORTEE + 1, 'le nouveau bord'); assert.equal(org.attrait[14 * monde.L + 19], PORTEE + 1, 'l\'autre bord ne perd rien');
});

test('S1 § 2.1 : le corps recule de 30 cellules après la pose — l\'attrait reste celui de la formule, sans recalcul du champ ; au-delà de 2 × portée, l\'épingle n\'attire plus', async () => {
  const s = await scene({ L: 200, H: 20, cellules: [[60, 10], ...rect(10, 10, 59, 10), ...rect(61, 10, 100, 10)], usure: null }), { monde, org } = s;
  INTENTION.appelerEpingle(monde, org, 150, 10, 2);
  const pins = [{ n: 1, x: 150, y: 10 }], calc = monde.travail.distances, calculer = calc.calculer; let calculs = 0;
  calc.calculer = function (...a) { calculs++; return calculer.apply(this, a); };
  memeAttrait(org, attraitAttendu(monde, org, pins), 'à la pose, à 50 cellules');
  oter(monde, org, rect(71, 10, 100, 10));
  s.seconde();
  assert.equal(distanceCorps(monde, org, 150, 10), 80 * PAS, 'le corps est à 80 cellules, au-delà de la portée');
  memeAttrait(org, attraitAttendu(monde, org, pins), 'le corps a reculé de 30 cellules');
  assert.equal(org.attrait[10 * monde.L + 71], PORTEE + 1);
  assert.equal(calculs, 0, 'le champ n\'est pas recalculé chaque seconde');
  // au-delà de la borne (120 cellules) : plus d'attrait, aucune direction
  oter(monde, org, rect(29, 10, 59, 10)); oter(monde, org, rect(61, 10, 70, 10)); oter(monde, org, [[60, 10]]);
  s.seconde();
  assert.equal(distanceCorps(monde, org, 150, 10), 122 * PAS);
  assert.ok(org.attrait.every(v => v === 0), 'à 122 cellules, l\'épingle n\'attire plus');
  // une épingle neuve : le champ est calculé alors, une fois ; celui de l'ancienne ne l'est pas de nouveau
  INTENTION.appelerEpingle(monde, org, 50, 10, 2);
  assert.equal(calculs, 1, 'un seul champ calculé à la pose');
});

test('S1 § 2.1 : une épingle de soin ou de Morsure n\'attire pas ; une cible de scène (viser) garde la règle « max »', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16), usure: null }), { monde, org } = s;
  INTENTION.poserSoin(monde, org, 20, 12); s.seconde();
  assert.ok(org.attrait.every(v => v === 0));
  INTENTION.appelerEpingle(monde, org, 45, 14, 2);
  memeAttrait(org, attraitAttendu(monde, org, [{ n: 2, x: 45, y: 14 }]), 'l\'Appel seul attire');
  org.etat.visee = 14 * monde.L + 45; INTENTION.recalculerAttrait(monde, org);
  assert.equal(org.attrait[14 * monde.L + 45], PORTEE, 'une visée : portée − distance à la cible');
});

// ------------------------------------------------------------------------------------------------- § 2.2 d'abord

test('S1 § 2.2 : « d\'abord » sur B, Éveil graine 1 — B atteinte avant A', () => {
  const sans = jouerE1(avecS1(lireLieu('eveil'))), avec = jouerE1(avecS1(lireLieu('eveil')), { dabord: true });
  const tic = (r, n) => (r.atteintes.find(a => a[0] === n) ?? [n, Infinity])[1];
  assert.ok(tic(sans, 1) < tic(sans, 2), `sans d'abord, A la première (${JSON.stringify(sans.atteintes)})`);
  assert.ok(tic(avec, 2) < tic(avec, 1), `avec d'abord sur B, B la première (${JSON.stringify(avec.atteintes)})`);
});

// Refonte (contre-s1-1a.md, M1 : B = 3 notes est sous la fenêtre de service à Premier contact ; le § 2.2 du cahier donne alors
// « fenêtre du tic + 1 »). Forme d'avant : « le bonus de 3 notes au recalcul d'une seconde », `assert.equal(INTENTION.BONUS_DABORD,
// 3)` puis `assert.equal(org.attrait[14 * monde.L + 19] - org.attrait[14 * monde.L + 27], 3)`.
test('S1 § 2.2 : le bonus, la fenêtre de service du tic plus une note, relu au recalcul d\'une seconde ; un seul drapeau ; la commande le pose, le déplace, l\'ôte ; il tombe avec l\'épingle (atteinte, levée, remplacée, usée)', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s;
  monde.etat.acte = 1; monde.etatJ2.lieu.service = 'relatif';
  INTENTION.appelerEpingle(monde, org, 45, 14, 2); INTENTION.appelerEpingle(monde, org, 8, 14, 2);
  const pins = () => org.etat.intentions.map(t => ({ n: t.n, x: t.x, y: t.y }));
  const prioriser = n => { const e0 = monde.evenements.length; monde.executeurs.prioriser(monde, { type: 'prioriser', org: 1, epingle: n }); return monde.evenements.slice(e0); };
  assert.deepEqual(prioriser(2), []); assert.equal(org.epingleDabord[0], 2);
  // (1,8 : la plus grande concentration moyenne donne 4,1 notes de fenêtre, au-dessus des 3 notes d'avant ; puis elle retombe)
  for (const phi of [0.2, 1.8, 0.7]) {
    org.etat.phiMoy = phi; s.seconde();
    memeAttrait(org, attraitAttendu(monde, org, pins(), 2), `d\'abord sur 2, φ̄ ${phi}`);
    const b = org.attrait[14 * monde.L + 19] - org.attrait[14 * monde.L + 27];
    assert.ok(Math.abs(b - (org.P.largeur0 + org.P.largeur1 * phi + 1)) < 1e-9, `φ̄ ${phi} : ${b} notes de plus`);
  }
  prioriser(1); assert.equal(org.epingleDabord[0], 1, 'un seul drapeau : il passe à la première');
  prioriser(1); assert.equal(org.epingleDabord[0], 0, 'posée deux fois : ôté');
  prioriser(1); INTENTION.leverEpingle(monde, org, 1); assert.equal(org.epingleDabord[0], 0, 'levée');
  prioriser(2); INTENTION.remplacerEpingle(monde, org, 2, 30, 5); assert.equal(org.epingleDabord[0], 0, 'remplacée');
  for (const j of org.etat.jetons) { j.etat = LIBRE; j.fin = -1; j.x = -1; j.y = -1; j.type = 0; }
  INTENTION.appelerEpingle(monde, org, 28, 14, 2); prioriser(3); poser(monde, org, [[27, 14], [28, 14]]); s.seconde();
  assert.deepEqual([numeros(org), org.epingleDabord[0]], [[], 0], 'atteinte');
  INTENTION.appelerEpingle(monde, org, 45, 14, 2); prioriser(4);
  for (let k = 0; k < 30; k++) s.seconde();
  assert.deepEqual([numeros(org), org.epingleDabord[0]], [[], 0], 'usée');
});

test('S1 § 2.2 : refus de prioriser — « notion fermée » (sans la notion, ou sous « max »), puis « intention inconnue » ; rien ne change', () => {
  const essai = lieu => {
    const m = chargerLieu(lieu, { graine: 1 }), e = n => { const k = m.evenements.length; soumettre(m, { type: 'prioriser', org: 1, epingle: n }); avancer(m); return m.evenements.slice(k).filter(v => v.type === 'refus').map(v => [v.commande, v.raison, v.code, v.epingle]); };
    soumettre(m, { type: 'appeler', org: 1, x: 68, y: 52 }); avancer(m);
    return [e(1), e(9), m.organismes[1].epingleDabord[0]];
  };
  const s1 = avecS1(lireLieu('eveil'));
  assert.deepEqual(essai(s1), [[], [['prioriser', 'intention inconnue', RAISONS['intention inconnue'], 9]], 1]);
  const ferme = structuredClone(s1); ferme.notions = ferme.notions.filter(n => n !== 'priorite');
  assert.deepEqual(essai(ferme), [[['prioriser', 'notion fermée', 1, 1]], [['prioriser', 'notion fermée', 1, 9]], 0]);
  const max = structuredClone(s1); max.service = 'max'; delete max.usure; delete max.appelDroit;   // (199 b : un Appel ne va droit que sous « relatif »)
  assert.deepEqual(essai(max), [[['prioriser', 'notion fermée', 1, 1]], [['prioriser', 'notion fermée', 1, 9]], 0], 'sous « max », la priorité est fermée');
});

// ------------------------------------------------------------------------------------------------- § 2.3 la prise

test('S1 § 2.3 : une épingle Prendre reste prise à 7 cellules tenues et se libère à la 8e ; un gisement de 5 cellules se libère à 5 ; Explorer, à la première', async () => {
  const s = await scene({ cellules: rect(14, 14, 27, 14), gisements: [{ x: 30, y: 14, rayon: 2 }, { x: 12, y: 14, rayon: 1 }] }), { monde, org } = s;
  // F1 (13 cellules, centre (30, 14)) : la case (28, 14) est au corps dès la première cellule posée
  INTENTION.appelerEpingle(monde, org, 30, 14, 1);
  const ordreF1 = [[28, 14], [29, 14], [30, 14], [31, 14], [32, 14], [29, 13], [30, 13], [31, 13]];
  for (let k = 0; k < 7; k++) {
    poser(monde, org, [ordreF1[k]]);
    assert.deepEqual(s.seconde(), [], `${k + 1} cellules tenues : prise`);
    assert.equal(org.tenuesEpingles[0], k + 1); assert.deepEqual(etats(org), [PRIS, LIBRE]);
  }
  assert.equal(monde.proprio[14 * monde.L + 30], 1, 'la cible est au corps depuis la 3e cellule : elle ne suffit plus');
  poser(monde, org, [ordreF1[7]]);
  assert.deepEqual(s.seconde(), [{ type: 'intentionAtteinte', epingle: 1, x: 30, y: 14 }]);
  assert.deepEqual([etats(org), org.tenuesEpingles[0]], [[LIBRE, LIBRE], 0], 'le jeton revient libre, sans verrou');
  // F2 : 5 cellules, min(8 ; 5) = 5 ; (13, 14) touche le corps (14, 14)
  INTENTION.appelerEpingle(monde, org, 12, 14, 1);
  for (const [k, c] of [[13, 14], [12, 14], [11, 14], [12, 13]].entries()) { poser(monde, org, [c]); assert.deepEqual(s.seconde(), [], `F2, ${k + 1} cellules`); }
  poser(monde, org, [[12, 15]]);
  assert.deepEqual(s.seconde().map(e => e.type), ['intentionAtteinte'], 'F2, 5 cellules sur 5');
  // Explorer (type 2) : la première cellule
  INTENTION.appelerEpingle(monde, org, 20, 10, 2); poser(monde, org, [[20, 13], [20, 12], [20, 11]]); assert.deepEqual(s.seconde(), []);
  poser(monde, org, [[20, 10]]); assert.deepEqual(s.seconde().map(e => e.type), ['intentionAtteinte']);
});

test('S1 § 2.3 : les cellules tenues sont reliées à un cœur non provisoire ; un gisement déjà tenu à la pose est atteint aussitôt ; sous « max », la première cellule suffit', async () => {
  const F = { x: 30, y: 14, rayon: 2 }, dix = [...rect(28, 14, 32, 14), ...rect(29, 13, 31, 13), ...rect(29, 15, 30, 15)];
  // dix cellules sur F1, coupées du corps (27, 14) : aucune tenue
  const s = await scene({ cellules: rect(14, 14, 26, 14), gisements: [F] }), { monde, org } = s;
  INTENTION.appelerEpingle(monde, org, 30, 14, 1); poser(monde, org, dix);
  assert.deepEqual(s.seconde(), []); assert.equal(org.tenuesEpingles[0], 0, 'coupées du cœur');
  poser(monde, org, [[27, 14]]); assert.deepEqual(s.seconde().map(e => e.type), ['intentionAtteinte'], 'reliées');
  // un cœur provisoire ne tient rien
  const p = await scene({ cellules: rect(14, 14, 27, 14), gisements: [F] });
  INTENTION.appelerEpingle(p.monde, p.org, 30, 14, 1); poser(p.monde, p.org, dix); p.org.etat.coeurs[0].provisoire = 1;
  assert.deepEqual(p.seconde(), []); assert.equal(p.org.tenuesEpingles[0], 0, 'cœur provisoire');
  // à la pose, tenu déjà : atteinte au tic même, jeton libre ; tenu à moitié : posée, ses cellules comptées
  const q = await scene({ cellules: [...rect(14, 14, 27, 14), ...dix], gisements: [F] });
  INTENTION.appelerEpingle(q.monde, q.org, 30, 14, 1);
  assert.deepEqual([numeros(q.org), etats(q.org), q.monde.evenements.at(-1).type], [[], [LIBRE, LIBRE], 'intentionAtteinte']);
  const r = await scene({ cellules: rect(14, 14, 31, 14), gisements: [F] });
  INTENTION.appelerEpingle(r.monde, r.org, 30, 14, 1);
  assert.deepEqual([numeros(r.org), r.org.tenuesEpingles[0]], [[1], 4], 'la cible est au corps, 4 cellules tenues : posée');
  // « max » : la règle d'avant (la cible occupée)
  const m = await scene({ cellules: rect(14, 14, 27, 14), gisements: [F], service: 'max', usure: null });
  INTENTION.appelerEpingle(m.monde, m.org, 30, 14, 1); poser(m.monde, m.org, rect(28, 14, 30, 14));
  assert.deepEqual(m.seconde().map(e => e.type), ['intentionAtteinte']);
  assert.ok(m.org.tenuesEpingles.every(v => v === 0) && m.org.sansProgres.every(v => v === 0), 'rien de neuf dans l\'état sous « max »');
});

// ------------------------------------------------------------------------------------------------- § 2.4 l'usure

test('S1 § 2.4 : une épingle derrière un mur fermé est retirée à 300 tics, son jeton LIBRE sans verrou, epingleUsee { epingle, x, y } publié ; sans donnée `usure`, jamais', async () => {
  const murs = [...rect(39, 9, 49, 9), ...rect(39, 19, 49, 19), ...rect(39, 9, 39, 19), ...rect(49, 9, 49, 19)];
  for (const usure of [300, null]) {
    const s = await scene({ murs, cellules: rect(20, 12, 26, 16), usure }), { monde, org } = s;
    INTENTION.appelerEpingle(monde, org, 44, 14, 2);
    for (let k = 1; k <= 29; k++) { assert.deepEqual(s.seconde(), [], `${k} s`); assert.equal(org.sansProgres[0], 10 * k); }
    const e = s.seconde();
    if (usure === null) { assert.deepEqual(e, []); assert.deepEqual(numeros(org), [1]); continue; }
    assert.deepEqual(e, [{ type: 'epingleUsee', epingle: 1, x: 44, y: 14 }]);
    assert.deepEqual([numeros(org), etats(org), org.etat.jetons[0].fin], [[], [LIBRE, LIBRE], -1], 'jeton libre, sans verrou');
    assert.equal(monde.evenements.at(-1).org, 1);
    assert.ok(org.sansProgres.every(v => v === 0) && org.meilleureDist.every(v => v === 0) && org.meilleuresTenues.every(v => v === 0));
  }
});

test('S1 § 2.4 : une épingle qui progresse d\'une cellule toutes les 29 s ne s\'use jamais ; le record, et non la seconde d\'avant : un va-et-vient s\'use', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s;
  INTENTION.appelerEpingle(monde, org, 45, 14, 2);
  for (let pas = 0; pas < 8; pas++) {
    for (let k = 0; k < 28; k++) assert.deepEqual(s.seconde(), [], `pas ${pas}, ${k} s`);
    assert.equal(org.sansProgres[0], 280); poser(monde, org, [[27 + pas, 14]]);
    assert.deepEqual(s.seconde(), []); assert.equal(org.sansProgres[0], 0, 'le compteur revient à 0');
  }
  // le bout va et vient : la distance baisse une seconde sur deux, jamais sous le record
  let usee = null;
  for (let k = 0; k < 40 && usee === null; k++) {
    if (k % 2 === 0) oter(monde, org, [[34, 14]]); else poser(monde, org, [[34, 14]]);
    if (s.seconde().some(e => e.type === 'epingleUsee')) usee = k + 1;
  }
  assert.equal(usee, 30, 'usée à 300 tics sans record');
});

test('S1 § 2.4 : les cellules tenues sur la cible sont un progrès (record), même quand la distance ne baisse plus', async () => {
  const s = await scene({ cellules: rect(14, 14, 30, 14), gisements: [{ x: 30, y: 14, rayon: 2 }] }), { monde, org } = s;
  INTENTION.appelerEpingle(monde, org, 30, 14, 1);
  assert.equal(org.tenuesEpingles[0], 3); assert.equal(org.meilleureDist[0], 0, 'la cible est au corps : la distance ne baissera plus');
  for (let k = 0; k < 29; k++) s.seconde();
  assert.equal(org.sansProgres[0], 290); poser(monde, org, [[31, 14]]); assert.deepEqual(s.seconde(), []);
  assert.deepEqual([org.sansProgres[0], org.meilleuresTenues[0]], [0, 4]);
  for (let k = 0; k < 29; k++) assert.deepEqual(s.seconde(), []);
  assert.deepEqual(s.seconde().map(e => e.type), ['epingleUsee']);
});

test('S1 § 2.4 : scène à mur — le corps contourne un mur ; à vol d\'oiseau il s\'éloigne 40 s, par le chemin il approche : l\'épingle ne s\'use pas', async () => {
  // un U ouvert à l'ouest : la cible est derrière son fond, le corps au fond du U sort par l'ouest puis contourne par le haut
  const murs = [...rect(5, 8, 40, 8), ...rect(40, 8, 40, 22), ...rect(5, 22, 40, 22)];
  const s = await scene({ L: 70, H: 32, murs, cellules: rect(36, 14, 39, 16) }), { monde, org } = s, cible = [44, 15];
  INTENTION.appelerEpingle(monde, org, ...cible, 2);
  assert.deepEqual(numeros(org), [1], 'posée : le chemin existe');
  const oiseau = (x, y) => Math.max(Math.abs(x - cible[0]), Math.abs(y - cible[1]));
  const depart = Math.min(...rect(36, 14, 39, 16).map(c => oiseau(...c)));
  // une cellule par seconde sur le plus court chemin : le corps entier est la tête (la queue meurt), 100 s au moins
  const d = champDistance(monde, ...cible);
  const suivante = i => { let j = i; for (let v = 0; v < 8; v++) { const k = i + monde.voisin[v]; if (!monde.mur[k] && !monde.mur[i + monde.pasX[v]] && !monde.mur[i + monde.pasY[v]] && d[k] < d[j]) j = k; } return j; };
  let i = org.liste[0]; for (let a = 0; a < org.n; a++) if (d[org.liste[a]] < d[i]) i = org.liste[a];
  let loin = 0, suite = 0, secondes = 0;
  const L = monde.L, queue = Array.from(org.liste.subarray(0, org.n)).filter(k => k !== i).map(k => [k % L, Math.floor(k / L)]);
  while (d[i] > 6 * PAS) {
    const j = suivante(i); assert.notEqual(j, i); const c = [j % L, Math.floor(j / L)];
    poser(monde, org, [c]); queue.push([i % L, Math.floor(i / L)]); if (queue.length > 1) oter(monde, org, [queue.shift()]);
    i = j; secondes++;
    let vol = Infinity; for (let a = 0; a < org.n; a++) { const k = org.liste[a]; vol = Math.min(vol, oiseau(k % L, Math.floor(k / L))); }
    suite = vol >= depart ? suite + 1 : 0; loin = Math.max(loin, suite);
    assert.deepEqual(s.seconde(), [], `${secondes} s, à ${d[i] / PAS} cellules par le chemin`);
  }
  assert.ok(loin >= 40, `à vol d'oiseau, ${loin} s de suite sans dépasser le record de départ (40 au moins)`);
  assert.deepEqual(numeros(org), [1]);
});

test('S1 § 2.4 : ni le soin ni la Morsure ne s\'usent ; pendant une Poussée vers l\'épingle, le compteur attend', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s;
  INTENTION.poserSoin(monde, org, 20, 12); INTENTION.appelerEpingle(monde, org, 45, 14, 2);
  for (let k = 0; k < 29; k++) s.seconde();
  assert.deepEqual([org.sansProgres[0], org.sansProgres[1]], [0, 290]);
  const p = monde.etatJ2.poussees[0]; p.org = 1; p.coeur = 0; p.epingle = 2; p.fin = monde.tic + 60;
  for (let k = 0; k < 6; k++) assert.deepEqual(s.seconde(), []);
  assert.equal(org.sansProgres[1], 290, 'le compteur attend la fin de la Poussée');
  assert.deepEqual(s.seconde().map(e => [e.type, e.epingle]), [['epingleUsee', 2]]);
  assert.deepEqual(numeros(org), [1], 'le soin reste');
});

test('S1 § 2.4 : les compteurs suivent leur épingle quand une autre part (rang décalé) ; tout lever les remet à 0', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s;
  org.etat.jetons.push(INTENTION.nouveauJeton());
  INTENTION.appelerEpingle(monde, org, 45, 14, 2); for (let k = 0; k < 5; k++) s.seconde();
  INTENTION.appelerEpingle(monde, org, 23, 25, 2); for (let k = 0; k < 3; k++) s.seconde();
  INTENTION.appelerEpingle(monde, org, 8, 14, 2); s.seconde();
  assert.deepEqual(Array.from(org.sansProgres), [90, 40, 10, 0, 0, 0]);
  INTENTION.leverEpingle(monde, org, 1);
  assert.deepEqual(Array.from(org.sansProgres), [40, 10, 0, 0, 0, 0]);
  assert.deepEqual(Array.from(org.meilleureDist.subarray(0, 3)), [distanceCorps(monde, org, 23, 25), distanceCorps(monde, org, 8, 14), 0]);
  INTENTION.leverTout(monde, org);
  for (const nom of ['sansProgres', 'meilleureDist', 'meilleuresTenues', 'tenuesEpingles']) assert.ok(org[nom].every(v => v === 0), nom);
  assert.ok(org.attrait.every(v => v === 0));
});

// ------------------------------------------------------------- quatre règles sans essai jusque-là (contre-s1-1a.md, m2)

test('S1 § 2.3 : les cellules tenues valent pour tout organisme — l\'épingle Prendre d\'une rivale compte ses cellules et se libère à la 8e', async () => {
  const s = await scene({ cellules: rect(2, 2, 6, 2), gisements: [{ x: 30, y: 14, rayon: 2 }] }), { monde } = s;
  const rivale = creerCorps(monde, { nom: 'rivale', joueur: false });
  poser(monde, rivale, rect(20, 14, 30, 14)); coeurEn(monde, rivale, 20, 14);
  for (let i = 0; i < monde.N; i++) rivale.revele[i] = 1;
  INTENTION.appelerEpingle(monde, rivale, 30, 14, 1);
  assert.deepEqual([numeros(rivale), rivale.tenuesEpingles[0]], [[1], 3], 'posée, 3 cellules tenues');
  poser(monde, rivale, [[31, 14], [29, 13], [30, 13], [31, 13]]); assert.deepEqual(s.seconde(), []);
  assert.equal(rivale.tenuesEpingles[0], 7, 'le relevé d\'une seconde compte celles de la rivale');
  poser(monde, rivale, [[29, 15]]); assert.deepEqual(s.seconde().map(e => [e.type, e.epingle]), [['intentionAtteinte', 1]]);
  assert.equal(monde.evenements.at(-1).org, rivale.id); assert.deepEqual(numeros(rivale), []);
});

test('S1 § 2.4 : seule une Poussée vers cette épingle, de cet organisme, arrête le compteur — ni celle vers une autre épingle, ni celle d\'un autre organisme vers une épingle de même numéro, ni une Poussée finie', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s, p = monde.etatJ2.poussees[0];
  INTENTION.appelerEpingle(monde, org, 45, 14, 2); INTENTION.appelerEpingle(monde, org, 8, 14, 2);
  const poussee = (qui, epingle, fin) => { p.org = qui; p.coeur = 0; p.epingle = epingle; p.fin = fin; s.seconde(); return [org.sansProgres[0], org.sansProgres[1]]; };
  assert.deepEqual(poussee(1, 2, monde.tic + 60), [10, 0], 'une Poussée vers la seconde : la première compte');
  assert.deepEqual(poussee(2, 1, monde.tic + 60), [20, 10], 'celle d\'un autre organisme : les deux comptent');
  assert.deepEqual(poussee(1, 1, monde.tic), [30, 20], 'une Poussée finie : les deux comptent');
  assert.deepEqual(poussee(1, 1, monde.tic + 60), [30, 30], 'une Poussée vers la première : elle seule attend');
});

test('S1 § 2.1 et § 3.1 : une Morsure qui tombe fait changer de rang l\'épingle suivante — epingleDe est refait au même pouls', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s;
  monde.etat.acte = 1;
  const rivale = creerCorps(monde, { nom: 'rivale', joueur: false });
  poser(monde, rivale, rect(34, 14, 36, 14)); coeurEn(monde, rivale, 34, 14);
  INTENTION.poserMorsure(monde, org, 36, 14, rivale.id); INTENTION.appelerEpingle(monde, org, 8, 14, 2);
  const rangs = () => [...new Set(org.epingleDe)].sort();
  assert.deepEqual([numeros(org), rangs()], [[1, 2], [0, 2]], 'l\'Appel, au rang 2, donne l\'attrait');
  INTENTION.entretenirMorsures(monde); assert.deepEqual([numeros(org), rangs()], [[1, 2], [0, 2]], 'la cible vit : rien ne change');
  oter(monde, rivale, [[36, 14]]); INTENTION.entretenirMorsures(monde);
  assert.deepEqual([numeros(org), rangs()], [[2], [0, 1]], 'la Morsure tombe, l\'Appel passe au rang 1');
});

test('S1 § 3.1 : les pointes servies suivent leur épingle quand une autre part — chaque case de dix tics décalée, le reste de la case intact', async () => {
  const s = await scene({ cellules: rect(20, 12, 26, 16) }), { monde, org } = s, l = INTENTION.SERVIES_LARGEUR, n = INTENTION.SERVIES_CASES;
  org.etat.jetons.push(INTENTION.nouveauJeton());
  for (const [x, y] of [[45, 14], [23, 25], [8, 14]]) INTENTION.appelerEpingle(monde, org, x, y, 2);
  // la case c : 100·c + 1, 2, 3 aux trois épingles (places 1 à 3 ; la place 0, sans épingle, vaut 100·c + 9)
  for (let c = 0; c < n; c++) { org.serviesEpingles[l * c] = 100 * c + 9; for (let r = 1; r <= 3; r++) org.serviesEpingles[l * c + r] = 100 * c + r; }
  INTENTION.leverEpingle(monde, org, 1);
  const attendu = Array.from({ length: n }, (_, c) => [100 * c + 9, 100 * c + 2, 100 * c + 3, 0, 0, 0, 0]).flat();
  assert.deepEqual(Array.from(org.serviesEpingles), attendu);
});

// ------------------------------------------------------------------------------------------- restauration, jumelle, matière

/**
 * Une partie d'Éveil sous S1, quatre Appels au fil de la partie, dont une épingle posée dans un enclos (elle s'use) ; avec `dabord`,
 * « d'abord » est posé au tic 90 sur la seconde (contre-s1-1a.md, m1 : la forme d'avant, sans « d'abord », laissait passer un drapeau
 * non sauvé ou non copié ; elle se joue encore, car elle seule voit les cellules tenues non sauvées).
 */
const GESTES_S1 = new Map([[60, [68, 52]], [70, [72, 30]], [600, [30, 74]]]);
function partieS1(graine = 1, { dabord = false } = {}) {
  const l = avecS1(lireLieu('eveil'), { jetonsJoueur: 4 }); l.murs.anneaux = [{ cx: 40, cy: 20, rayonInterieur: 2, rayonExterieur: 4, breches: [] }];
  const P = creerPartie(l, { graine });
  return { P, l, pas(t) { const g = GESTES_S1.get(t); if (g) soumettreJoueur(P, { type: 'appeler', x: g[0], y: g[1] }); if (t === 80) { const M = mondeDe(P); INTENTION.appelerEpingle(M, M.organismes[1], 40, 20, 2); } if (dabord && t === 90) soumettreJoueur(P, { type: 'prioriser', epingle: 2 }); avancerPartie(P, 1, { auDela: true }); } };
}
const faits = P => evenements(P).filter(e => ['intentionAtteinte', 'epingleUsee'].includes(e.type) && e.org === 1).map(e => [e.type, e.epingle]);

test('S1 § 2.3 et § 2.4 : une partie restaurée au tic ≡ 5 libère l\'épingle Prendre et use l\'épingle au même tic que l\'originale (instantané et état creux)', () => {
  for (const dabord of [false, true]) {
    const { P, l, pas } = partieS1(1, { dabord }), releve = [], empreintes = new Map(), comptees = [], o1 = mondeDe(P).organismes[1];
    for (let t = 0; t < 1400; t++) {
      const r3 = o1.etat.intentions.findIndex(e => e.n === 3), libre = r3 >= 0 && o1.etatJ2.attentes[r3] === 0;
      pas(t);
      if (t % 10 === 9 && libre && o1.epingleDabord[0] === 0) comptees.push(t);
      for (const f of faits(P)) releve.push([t, ...f]);
      if (t % 10 === 9) empreintes.set(t, empreintePartie(P));
    }
    const prise = releve.find(r => r[1] === 'intentionAtteinte'), usure = releve.find(r => r[1] === 'epingleUsee');
    assert.ok(prise && usure, JSON.stringify(releve));
    // Refondu au lot S1-1f (décision 154 g du J3 : l'usure attend tant qu'une autre épingle porte « d'abord »). Forme d'avant, pour les deux
    // passes : « assert.equal(usure[0], 379, … posée au tic 80, usée au tic 379 …) ». Le compte se fait aux tics ≡ 9, trente fois 10 : sans
    // « d'abord », de 89 à 379. Avec lui, posé au tic 90 sur l'épingle 2 : une fois au tic 89, puis les 29 autres dès le tic où l'épingle 2
    // est tenue et perd « d'abord » (la libération passe avant l'usure), donc 280 tics après lui.
    const tenue2 = releve.find(r => r[1] === 'intentionAtteinte' && r[2] === 2);
    assert.equal(usure[2], 3, 'l\'épingle de l\'enclos');
    // Refondu au lot T2b-28 (décision 278 a : l'usure attend aussi, sans « d'abord », tant qu'une autre épingle reçoit plus de dix fois ses pointes). Forme d'avant, sans « d'abord » : « 379 », trente secondes après la pose,
    // pendant que les deux autres épingles se servaient. Elle compte maintenant ses trente secondes à elle : celles où, à la fin de la seconde d'avant, rien ne passait devant elle.
    assert.equal(usure[0], comptees[29], `l'épingle de l'enclos, posée au tic 80 (${JSON.stringify(releve)})`); assert.ok(usure[0] > (dabord ? tenue2[0] + 280 : 379), `${usure[0]}`);
    assert.equal(prise[0] % 10, 9);
    // (même refonte : à l'usure, « d'abord » est déjà tombé ; une troisième reprise, au tic 375, pendant que l'usure attend, garde l'exigence
    // d'avant, un drapeau posé et sauvé jusqu'à l'usure. Forme d'avant : « [['prise', prise[0]], ['usure', usure[0]]] », tR = tFait − 4)
    const reprises = [['prise', prise[0], prise[0] - 4, dabord ? 2 : 0], ['usure', usure[0], usure[0] - 4, 0], ...(dabord ? [['attente', usure[0], 375, 2]] : [])];
    for (const [genre, tFait, tR, porte] of reprises) {
      const q = partieS1(1, { dabord });   // (tR ≡ 5 : entre le relevé des tenues, ≡ 0, et l'étape intentions, ≡ 9)
      for (let t = 0; t < tR; t++) { q.pas(t); evenements(q.P); }
      assert.equal(mondeDe(q.P).tic % 10, 5);
      assert.equal(mondeDe(q.P).organismes[1].epingleDabord[0], porte, `${genre} : « d'abord » ${porte ? 'est' : 'n\'est pas'} posé au moment de la sauvegarde`);
      const s = instantane(mondeDe(q.P)), m2 = chargerLieu(l, { graine: 1 }); restaurer(m2, JSON.parse(JSON.stringify(s)));
      const tampon = new ArrayBuffer(tailleEtat(q.P)); copierEtat(q.P, tampon); const R = restaurerPartie(l, tampon);
      const n0 = m2.evenements.length;
      assert.deepEqual([m2.organismes[1].epingleDabord[0], mondeDe(R).organismes[1].epingleDabord[0]], [porte, porte], `${genre} : « d'abord » restauré (instantané, état creux)`);
      const depuis = releve.filter(r => r[0] >= tR && r[0] <= tFait), faitsR = [];
      for (let t = tR; t <= tFait; t++) {
        const g = GESTES_S1.get(t);   // (le geste du tic 600 tombe pendant la reprise du tic 375)
        if (g) soumettreJoueur(R, { type: 'appeler', x: g[0], y: g[1] });
        if (g) soumettre(m2, { type: 'appeler', org: 1, x: g[0], y: g[1] });
        avancer(m2); avancerPartie(R, 1, { auDela: true }); for (const f of faits(R)) faitsR.push([t, ...f]);
      }
      const vus = m2.evenements.slice(n0).filter(e => ['intentionAtteinte', 'epingleUsee'].includes(e.type) && e.org === 1).map(e => [e.tic, e.type, e.epingle]);
      assert.deepEqual(vus, depuis, `${genre} : l'instantané restauré au tic ${tR}`);
      assert.deepEqual(faitsR, depuis, `${genre} : l'état creux restauré au tic ${tR}`);
      assert.equal(empreinteMonde(m2), empreintes.get(tFait), `${genre} : empreinte de l'instantané`);
      assert.equal(empreintePartie(R), empreintes.get(tFait), `${genre} : empreinte de l'état creux`);
    }
  }
});

test('S1 § 2.1 : la jumelle du fantôme, copiée en pleine partie (et recopiée), suit la partie à l\'empreinte près', () => {
  for (const dabord of [false, true]) {
    const { P, pas } = partieS1(2, { dabord });
    for (let t = 0; t < 300; t++) pas(t);
    const J = creerJumelle(P), copiees = [];
    // « d'abord », ôté entre deux copies puis reposé : la copie en place suit le drapeau dans les deux sens
    for (const t0 of [300, 440, 700]) {
      while (mondeDe(P).tic < t0) pas(mondeDe(P).tic);
      copierDans(J, P);
      const drapeau = mondeDe(P).organismes[1].epingleDabord[0]; copiees.push(drapeau);
      assert.equal(J.monde.organismes[1].epingleDabord[0], drapeau, `« d'abord » copié au tic ${t0}`);
      avancerJumelle(J, 60);
      for (let k = 0; k < 60; k++) avancerPartie(P, 1, { auDela: true });
      assert.equal(empreinteMonde(J.monde), empreintePartie(P), `copie au tic ${t0}`);
      if (dabord) soumettreJoueur(P, { type: 'prioriser', epingle: 2 });   // (ôté après 300, reposé après 440)
    }
    assert.deepEqual([copiees.includes(2), copiees.includes(0)], [dabord, true], `« d'abord » posé, puis ôté, au moment des copies (${copiees})`);
  }
});

test('S1-13 : la matière est exacte à 1e-12 à chaque tic, service relatif, prise et usure (Éveil, 1 200 tics ; Premier contact, 600 tics)', () => {
  for (const [nom, n, gestes] of [['eveil', 1200, [[60, 68, 52], [70, 72, 30]]], ['contact', 600, [[60, 34, 36], [70, 49, 57]]]]) {
    const P = creerPartie(avecS1(lireLieu(nom)), { graine: 1 }), M = mondeDe(P), depart = matiere(M, 0); let pire = 0;
    for (let t = 0; t < n; t++) {
      for (const [g, x, y] of gestes) if (g === t) soumettreJoueur(P, { type: 'appeler', x, y });
      avancerPartie(P, 1, { auDela: true });
      pire = Math.max(pire, Math.abs(matiere(M, 0) - depart) / depart);
    }
    assert.ok(pire <= 1e-12, `${nom} : écart ${pire}`);
  }
});

// ------------------------------------------------------------------------------------- § 2.5 et le chargeur

test('S1 § 2.5 et § 0.4 : le chargeur — service, usure (avec « relatif » seulement), jetonsJoueur (2 à 6) ; absents, la règle d\'avant', () => {
  const base = () => sansS1(lireLieu('eveil')), charge = d => chargerLieu(d, { graine: 1 });
  const m0 = charge(base());
  assert.deepEqual([m0.etatJ2.lieu.service, m0.etatJ2.lieu.usure, m0.organismes[1].etat.jetons.length], [undefined, undefined, 2]);
  const m1 = charge({ ...base(), service: 'relatif', usure: 300, jetonsJoueur: 5 });
  assert.deepEqual([m1.etatJ2.lieu.service, m1.etatJ2.lieu.usure, m1.organismes[1].etat.jetons.length], ['relatif', 300, 5]);
  for (const [donnees, motif] of [
    [{ service: 'autre' }, /service/], [{ usure: 300 }, /usure/], [{ service: 'max', usure: 300 }, /usure/],
    [{ service: 'relatif', usure: 0 }, /usure/], [{ service: 'relatif', usure: 305 }, /usure/], [{ service: 'relatif', usure: '300' }, /usure/],
    [{ jetonsJoueur: 1 }, /jetonsJoueur/], [{ jetonsJoueur: 7 }, /jetonsJoueur/], [{ jetonsJoueur: '3' }, /jetonsJoueur/],
  ]) assert.throws(() => charge({ ...base(), ...donnees }), e => e instanceof RangeError && motif.test(e.message), JSON.stringify(donnees));
  // les rivales gardent leurs jetons
  const c = charge({ ...sansS1(lireLieu('contact')), jetonsJoueur: 4 });
  assert.deepEqual(c.organismes.slice(1).map(o => o.etat.jetons.length), [4, 2]);
});

test('S1 § 2.5 : les données livrées — Éveil 2 jetons, Le détour, Premier contact et La lampe 3 ; service relatif, usure 300, notion priorite ouverte', () => {
  for (const [nom, jetons] of [['eveil', 2], ['detour', 3], ['contact', 3], ['lampe', 3]]) {
    const d = lireLieu(nom);
    assert.deepEqual([d.service, d.usure, d.jetonsJoueur, d.notions.includes('priorite')], ['relatif', 300, jetons, true], nom);
    const s = sansS1(d);
    assert.deepEqual([s.service, s.usure, s.jetonsJoueur, s.notions.includes('priorite')], [undefined, undefined, undefined, false], `${nom} sans S1`);
  }
});

// ------------------------------------------------------------------------------------- § 2.2 le bonus, § 3.1 champ 50

// Refonte (contre-s1-1a.md, M1). Forme d'avant : « B (3 notes) dépasse la fenêtre de service », `pire < INTENTION.BONUS_DABORD`, où
// pire est la plus grande fenêtre de la graine 3 arrêtée à 3 000 tics : la constante passait là et manquait la fenêtre plus tard et sur
// d'autres graines. L'essai lit maintenant le bonus dans l'attrait que la logique pose ; les parties entières des graines 1 à 10
// sont dans tests/dabord-s1.test.mjs.
test('S1 § 2.2 : B dépasse la fenêtre de service (largeur0 + largeur1·φ̄) à chaque recalcul des parties du banc de la campagne (politique à l\'écran, Éveil, Le détour, Premier contact, La lampe, graine 3)', async () => {
  const { jouerEcranS1 } = await import('../tools/sondes/usure-s1.mjs');
  // (refondu, décision 199 b : un Appel va droit, il attire moins longtemps, 89 recalculs à l'Éveil. Le nombre qui garde l'essai plein, 100, se juge sur les données d'avant, « libre », comme
  // dans tests/dabord-s1.test.mjs, et les parties d'aujourd'hui s'y ajoutent, jugées sur la règle. Forme d'avant : une seule passe, sur les données du lieu, 100 recalculs partout)
  for (const lieu of ['eveil', 'detour', 'contact', 'lampe']) for (const donnees of ['libre', 'lieu']) {
    const r = releverBonus(jouerEcranS1, lieu, { graine: 3, duree: 3000, donnees });
    assert.ok(r.recalculs >= (donnees === 'libre' ? 100 : 1), `${lieu} : ${r.recalculs} recalculs`);
    assert.deepEqual(r.manques, [], `${lieu} : fenêtre de ${r.pireFenetre} notes`);
    assert.ok(r.ecart < 1e-9, `${lieu} : B s'écarte de ${r.ecart} de la fenêtre + 1`);
  }
});
