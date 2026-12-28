// Cahier du jalon 2, § 3.3 (campagne, src/jeu/campagne.js), § 4.6, § 3.8 (bloc de campagne) ; lot L, tâche 3.
// J2-37 (sans la page) : l'ordre des lieux ; l'état porté (génome, expressionEnAttente, marques, profil, sort et Humeur
// d'Azur, devoresAPorter) passe d'un lieu au suivant ; chaque lieu part de son état d'entrée (goutte de 40 cellules,
// trésor 0, 2 jetons) ; [Rejouer] rend l'empreinte du tic 0 de la première entrée ; une défaite n'avance pas.
// J2-14 (f) : la campagne où Azur est dévorée à Premier contact ; à la première fin de ronde de La lampe, les gains comptent
// 4 points de plus que dans la même campagne où Azur est épargnée, puis devoresAPorter revient à 0 ; une sauvegarde faite
// entre les deux lieux garde le compte.
// J2-46 (état de campagne) : le bloc de campagne à la disposition du § 3.8, relu à l'identique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LIEUX_ACTE_I, LIEUX_ACTE_II, creerCampagne, partieDuLieu, finirLieu, rejouer, graineDuLieu, ecrireBlocCampagne, lireBlocCampagne,
  TAILLE_BLOC_CAMPAGNE,
} from '../src/jeu/campagne.js';
import { CAMPAGNE } from '../src/interface/textes/campagne.js';
import {
  avancerPartie, etatPartie, empreintePartie, mondeDe, soumettreJoueur, instantanePartie,
} from '../src/jeu/partie.js';
import { matiere } from '../src/logique/monde.js';
import { hache } from '../src/logique/alea.js';

// Décision 77 (b) : la graine d'un lieu mélange ses deux arguments. Ancienne forme : hash32(graine, rang) || 1, qui ne
// dépend que de graine XOR rang (graineDuLieu(1, 2) = graineDuLieu(2, 1) = graineDuLieu(3, 0)). Nouvelle forme :
// hache(rang, hache(graine, SEL_LIEU)) || 1, le mélange de la graine d'abord, puis le rang.
const SEL_LIEU = 0x4C494555;
const graineAttendue = (g, r) => hache(r, hache(g, SEL_LIEU)) || 1;

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(LIEUX_ACTE_I.map(n => [n, lire(n)]));

/** Une issue fabriquée (campagne fabriquée : l'issue posée à la main, comme la règle du lieu la poserait). */
function issue(P, etat, cause) {
  const I = mondeDe(P).etat.lieu.issue;
  I.etat = etat; I.cause = cause; I.tic = mondeDe(P).tic;
}
const tresorTotal = o => { let s = 0; for (const c of o.etat.coeurs) for (let k = 0; k < c.tresor.length; k++) s += c.tresor[k]; return s; };
/** Un état porté complet, fabriqué. */
const porteFabrique = () => ({
  genome: [1, 0, 0, 0, 0, 0, 0, 0],
  expressionEnAttente: { locus: 2, allele: 1 },
  marques: [1, 0, 2, 0, 0, 1, 0, 3, 1, 2, 0, 0, 1, 0],
  profil: [4, 2, 1, 3, 5, 0, 1, 1, 0, 2, 1, 0],
  azur: { sort: 'epargnee', humeur: 4 },
  devoresAPorter: 1,
});

test('décision 77 (b) : graineDuLieu mélange ses deux arguments (aucune collision sur les graines 1 à 1 000 et les rangs 0 à 3)', () => {
  assert.notEqual(graineDuLieu(1, 2), graineDuLieu(2, 1), '(1, 2) contre (2, 1)');
  assert.notEqual(graineDuLieu(1, 2), graineDuLieu(3, 0), '(1, 2) contre (3, 0)');
  for (let g = 1; g <= 3; g++) assert.notEqual(graineDuLieu(g, g), 1, `(${g}, ${g}) ne vaut pas 1`);
  const vues = new Map();
  for (let g = 1; g <= 1000; g++) for (let r = 0; r < 4; r++) {
    const v = graineDuLieu(g, r);
    assert.ok(Number.isInteger(v) && v >= 1 && v <= 0xffffffff, `(${g}, ${r}) : ${v}`);
    assert.ok(!vues.has(v), `(${g}, ${r}) entre en collision avec ${vues.get(v)}`);
    vues.set(v, `(${g}, ${r})`);
  }
});

test('J2-37 : l\'ordre des lieux est celui de textes/campagne.js ; creerCampagne rend { rang, graine, porte, essais } ; la graine d\'un lieu vaut hache(rang, hache(graine, SEL_LIEU)) (décision 77 b ; avant : hash32(graine, rang))', () => {
  // (lot I5-dédale du J3 : CAMPAGNE gagne les six lieux de l'acte II, à la suite ; forme d'avant :
  // « assert.deepEqual([...LIEUX_ACTE_I], CAMPAGNE.map(c => c.lieu)) ».)
  assert.deepEqual([...LIEUX_ACTE_I], CAMPAGNE.filter(c => c.acte === 1).map(c => c.lieu));
  assert.deepEqual([...LIEUX_ACTE_I, ...LIEUX_ACTE_II], CAMPAGNE.map(c => c.lieu));
  assert.deepEqual([...LIEUX_ACTE_I], ['eveil', 'detour', 'contact', 'lampe']);
  const c = creerCampagne({ graine: 5, lieux: LIEUX });
  assert.deepEqual(Object.keys(c), ['rang', 'graine', 'porte', 'essais']);
  assert.deepEqual({ ...c }, { rang: 0, graine: 5, porte: null, essais: 0 });
  for (let r = 0; r < 4; r++) assert.equal(graineDuLieu(5, r), graineAttendue(5, r), `rang ${r}`);
  // la campagne avance par victoires, dans l'ordre ; après La lampe, plus de lieu
  const vus = [];
  for (let r = 0; r < 4; r++) {
    const P = partieDuLieu(c), s = instantanePartie(P);
    vus.push(s.lieu);
    assert.equal(s.graine, graineAttendue(5, r), `${s.lieu} : graine du lieu`);
    issue(P, 'gagne', 'objectif');
    finirLieu(c, P);
    assert.equal(c.rang, r + 1);
  }
  assert.deepEqual(vus, ['eveil', 'detour', 'contact', 'lampe']);
  assert.equal(partieDuLieu(c), null, 'acte fini : plus de lieu');
  assert.throws(() => partieDuLieu(creerCampagne({ graine: 1 })), /lieux/, 'sans les données des lieux');
  assert.throws(() => creerCampagne({ graine: 0 }), RangeError);
});

test('J2-37 : l\'état porté passe d\'un lieu au suivant (génome, expressionEnAttente, marques, profil, sort et Humeur d\'Azur, devoresAPorter)', () => {
  const c = creerCampagne({ graine: 3, lieux: LIEUX });
  c.rang = 1; c.porte = porteFabrique();
  // Le détour : l'état porté est appliqué avant le tic 0
  const P1 = partieDuLieu(c), m1 = mondeDe(P1), o1 = m1.organismes[1];
  assert.equal(m1.tic, 0);
  assert.deepEqual(Array.from(o1.genome), [1, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(o1.etatJ2.expressionEnAttente, { locus: 2, allele: 1 });
  assert.deepEqual(Array.from(o1.marques), porteFabrique().marques);
  assert.deepEqual(Array.from(o1.profil), porteFabrique().profil);
  assert.equal(m1.etatJ2.observateur.devoresAPorter, 1);
  avancerPartie(P1, 20);
  issue(P1, 'gagne', 'objectif');
  finirLieu(c, P1);
  // au lieu suivant : le génome, l'expression, les marques de la campagne, le profil, Azur (absente du Détour : son sort et
  // son Humeur passent tels quels) et le compte des dévorés ; les marques du lieu repartent de 0
  assert.equal(c.rang, 2);
  assert.deepEqual(c.porte.genome, [1, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(c.porte.expressionEnAttente, { locus: 2, allele: 1 });
  assert.deepEqual(c.porte.marques, [0, 0, 0, 0, 0, 0, 0, 3, 1, 2, 0, 0, 1, 0]);
  assert.deepEqual(c.porte.profil, porteFabrique().profil);
  assert.deepEqual(c.porte.azur, { sort: 'epargnee', humeur: 4 });
  assert.equal(c.porte.devoresAPorter, 1);
  // Premier contact : Azur reçoit son Humeur et son sort
  const P2 = partieDuLieu(c), m2 = mondeDe(P2), az = m2.organismes[2];
  assert.equal(az.etatJ2.souche, 2);
  assert.equal(az.humeur[0], 4);
  assert.equal(az.etatJ2.epargnee, true);
  az.humeur[0] = -2;   // ce que le lieu en fait passe au suivant
  issue(P2, 'gagne', 'objectif');
  finirLieu(c, P2);
  assert.deepEqual(c.porte.azur, { sort: 'epargnee', humeur: -2 });
  // La lampe, sans Azur : le sort et l'Humeur passent encore
  const P3 = partieDuLieu(c);
  assert.equal(mondeDe(P3).organismes[2], undefined);
  issue(P3, 'gagne', 'objectif');
  finirLieu(c, P3);
  assert.deepEqual(c.porte.azur, { sort: 'epargnee', humeur: -2 });
  assert.equal(c.rang, 4);
  // l'état porté de la campagne est gelé : la partie ne le change pas
  assert.ok(Object.isFrozen(c.porte) && Object.isFrozen(c.porte.genome) && Object.isFrozen(c.porte.azur));
});

// Refondu au lot S1-1a du sprint S1 (docs/v2/s1/SPEC.md § 2.5 : jetonsJoueur, Éveil 2, les lieux 2 à 4 de l'acte I 3). Forme
// d'avant : « assert.equal(o1.etat.jetons.length, 2, `${nom} : jetons`) » à chaque lieu ; le titre est gardé, ses « 2 jetons
// libres » valent pour Éveil, les nombres des autres lieux se lisent dans JETONS.
const JETONS = { eveil: 2, detour: 3, contact: 3, lampe: 3 };
test('J2-37 : chaque lieu part de son état d\'entrée (goutte de 40 cellules, trésor 0, 8 S à Premier contact (décision 266 b), 2 jetons libres, E et C à 0), état porté ou non', () => {
  for (let r = 0; r < 4; r++) for (const porte of [null, porteFabrique()]) {
    if (r === 0 && porte !== null) continue;
    const c = creerCampagne({ graine: 2, lieux: LIEUX });
    c.rang = r; c.porte = porte;
    const P = partieDuLieu(c), m = mondeDe(P), o1 = m.organismes[1], nom = LIEUX_ACTE_I[r];
    assert.equal(m.tic, 0, nom);
    assert.equal(o1.n, 40, `${nom} : goutte`);
    // refondu à la décision 266 (b) du J3 (lot T2b-22 : 8 S de Trésor au départ à Premier contact) ; forme d'avant : « assert.equal(tresorTotal(o1), 0, `${nom} : trésor`); »
    assert.equal(tresorTotal(o1), nom === 'contact' ? 8 : 0, `${nom} : trésor`);
    assert.equal(o1.etat.jetons.length, JETONS[nom], `${nom} : jetons`);
    assert.ok(o1.etat.jetons.every(j => j.etat === 0), `${nom} : jetons libres`);
    assert.equal(m.etatJ2.brecheE, 0, `${nom} : E`); assert.equal(m.etatJ2.brecheC, 0, `${nom} : C`);
    assert.equal(etatPartie(P).etat, 'enCours');
  }
});

test('J2-37 : une défaite n\'avance pas ; [Rejouer] rend l\'empreinte du tic 0 de la première entrée ; une partie en cours ne finit pas le lieu', () => {
  const c = creerCampagne({ graine: 4, lieux: LIEUX });
  // (Premier contact entré avec Azur non encore traitée : un sort « épargnée » porté y donnerait la victoire au tic 0)
  c.rang = 2; c.porte = { ...porteFabrique(), azur: { sort: null, humeur: 4 } };
  const porte0 = c.porte;
  const P = partieDuLieu(c), e0 = empreintePartie(P);
  avancerPartie(P, 40);
  assert.notEqual(empreintePartie(P), e0);
  assert.throws(() => finirLieu(c, P), RangeError, 'partie en cours');
  assert.deepEqual({ ...c }, { rang: 2, graine: 4, porte: porte0, essais: 0 });
  issue(P, 'perdu', 'plusDeCellule');
  finirLieu(c, P);
  assert.equal(c.rang, 2, 'une défaite n\'avance pas');
  assert.equal(c.essais, 1);
  assert.equal(c.porte, porte0, 'l\'état porté ne change pas');
  const R = rejouer(c);
  assert.equal(mondeDe(R).tic, 0);
  assert.equal(empreintePartie(R), e0, '[Rejouer] : l\'empreinte du tic 0 de la première entrée');
  // une seconde défaite, puis [Rejouer] encore
  avancerPartie(R, 10); issue(R, 'perdu', 'finDatee'); finirLieu(c, R);
  assert.equal(c.essais, 2);
  assert.equal(empreintePartie(rejouer(c)), e0);
  // deux campagnes de même graine : mêmes parties
  const d = creerCampagne({ graine: 4, lieux: LIEUX }); d.rang = 2; d.porte = { ...porteFabrique(), azur: { sort: null, humeur: 4 } };
  assert.equal(empreintePartie(partieDuLieu(d)), e0, 'déterminisme');
});

test('J2-37 : un lieu joué avec un état porté (génome non sauvage) garde la matière à 1e-12 (300 tics, Le détour)', () => {
  const c = creerCampagne({ graine: 6, lieux: LIEUX });
  c.rang = 1; c.porte = porteFabrique();
  const P = partieDuLieu(c), m = mondeDe(P), m0 = matiere(m, 0);
  for (let t = 0; t < 300; t++) {
    avancerPartie(P, 1);
    const x = matiere(m, 0);
    assert.ok(Math.abs(x - m0) <= 1e-12 * Math.max(1, Math.abs(m0)), `tic ${m.tic} : matière ${x} pour ${m0}`);
  }
});

// une merci fabriquée (le cœur 0 d'Azur à merci du joueur), puis l'acte du joueur ; la partie est jouée jusqu'à la victoire
function contactTraite(acte) {
  const c = creerCampagne({ graine: 1, lieux: LIEUX });
  c.rang = 2; c.porte = { genome: [0, 0, 0, 0, 0, 0, 0, 0], expressionEnAttente: null, marques: new Array(14).fill(0), profil: new Array(12).fill(0), azur: { sort: null, humeur: 0 }, devoresAPorter: 0 };
  const P = partieDuLieu(c), m = mondeDe(P);
  avancerPartie(P, 30);
  // (le contact fabriqué : chacun a touché l'autre, comme le contact le tient, etatJ2.touchees, bit de la souche)
  m.organismes[1].etatJ2.touchees |= 1 << 2; m.organismes[2].etatJ2.touchees |= 1 << 1;
  const l = m.etatJ2.mercis[0];
  l.org = 2; l.coeur = 0; l.attaquant = 1; l.fin = m.tic + 180; l.compte = 6;
  soumettreJoueur(P, { type: 'traiter', cible: 2, acte });
  for (let k = 0; k < 400 && etatPartie(P).etat === 'enCours'; k++) avancerPartie(P, 1);
  assert.equal(etatPartie(P).etat, 'gagne', `${acte} : Premier contact gagné`);
  finirLieu(c, P);
  return c;
}

// La lampe à la Curiosité 0, jusqu'à la première fin de ronde (tic 1 799) : { avant, apres, points, niveau, annonce }
function lampePremiereRonde(c) {
  const P = partieDuLieu(c), m = mondeDe(P), O = m.etatJ2.observateur;
  soumettreJoueur(P, { type: 'regler', parametre: 'curiosite', valeur: 0 });
  const avant = O.devoresAPorter;
  avancerPartie(P, 1799);
  assert.equal(m.tic, 1799);
  const pendant = O.devoresAPorter;
  avancerPartie(P, 1);
  const annonce = m.evenements.some(e => e.type === 'annonce' && e.tic === 1799 && e.genre === 2);
  return { avant, pendant, apres: O.devoresAPorter, points: O.points, niveau: O.niveau, annonce, curiosite: m.organismes[1].etat.curiosite };
}

test('J2-14 (f) : Azur dévorée à Premier contact, une sauvegarde entre les deux lieux ; à la première fin de ronde de La lampe, 4 points de plus qu\'épargnée, puis devoresAPorter à 0', () => {
  const dev = contactTraite('devorer'), epa = contactTraite('epargner');
  assert.equal(dev.rang, 3); assert.equal(epa.rang, 3);
  assert.equal(dev.porte.devoresAPorter, 1, 'un dévoré à porter');
  assert.equal(dev.porte.azur.sort, 'devoree');
  assert.equal(epa.porte.devoresAPorter, 0);
  assert.equal(epa.porte.azur.sort, 'epargnee');
  // la sauvegarde faite entre les deux lieux : le bloc de campagne, relu
  const vue = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
  ecrireBlocCampagne(dev, vue, 0);
  const relue = lireBlocCampagne(vue, 0, { lieux: LIEUX });
  assert.deepEqual({ ...relue }, { ...dev }, 'la sauvegarde garde la campagne');
  assert.equal(relue.porte.devoresAPorter, 1, 'la sauvegarde garde le compte');
  const d = lampePremiereRonde(relue), e = lampePremiereRonde(epa);
  assert.equal(d.curiosite, 0); assert.equal(e.curiosite, 0);
  assert.deepEqual([d.avant, d.pendant, d.apres], [1, 1, 0], 'dévorée : le compte porté, puis 0 après la fin de ronde');
  assert.deepEqual([e.avant, e.pendant, e.apres], [0, 0, 0]);
  assert.equal(d.points - e.points, 4, `gains : ${d.points} dévorée, ${e.points} épargnée`);
  assert.ok(d.points >= 6 && d.niveau >= 1 && d.annonce, `dévorée : lampe annoncée même à la Curiosité 0 (points ${d.points}, niveau ${d.niveau})`);
});

test('J2-46 (état de campagne) : le bloc de campagne à la disposition du § 3.8 (58 octets, petit-boutiste), relu à l\'identique', () => {
  assert.equal(TAILLE_BLOC_CAMPAGNE, 1 + 4 + 2 + 8 + 2 + 14 + 24 + 1 + 1 + 1);
  const c = creerCampagne({ graine: 0xA1B2C3D4, lieux: LIEUX });
  c.rang = 3; c.essais = 513;
  c.porte = { ...porteFabrique(), azur: { sort: 'devoree', humeur: -5 }, devoresAPorter: 2 };
  const buf = new ArrayBuffer(TAILLE_BLOC_CAMPAGNE + 20), u = new Uint8Array(buf);
  u.fill(0xEE);
  const vue = new DataView(buf);
  assert.equal(ecrireBlocCampagne(c, vue, 10), 10 + TAILLE_BLOC_CAMPAGNE, 'rend la fin du bloc');
  assert.ok(u.subarray(0, 10).every(x => x === 0xEE) && u.subarray(10 + TAILLE_BLOC_CAMPAGNE).every(x => x === 0xEE), 'rien hors du bloc');
  const b = 10;
  assert.equal(vue.getUint8(b), 3, 'rang Uint8');
  assert.equal(vue.getUint32(b + 1, true), 0xA1B2C3D4, 'graine Uint32');
  assert.equal(vue.getUint16(b + 5, true), 513, 'essais Uint16');
  assert.deepEqual(Array.from(u.subarray(b + 7, b + 15)), [1, 0, 0, 0, 0, 0, 0, 0], 'génome Uint8 × 8');
  assert.deepEqual([vue.getInt8(b + 15), vue.getInt8(b + 16)], [2, 1], 'expressionEnAttente Int8 × 2');
  assert.deepEqual(Array.from(u.subarray(b + 17, b + 31)), porteFabrique().marques, 'marques Uint8 × 7 × 2');
  const profil = []; for (let k = 0; k < 12; k++) profil.push(vue.getUint16(b + 31 + 2 * k, true));
  assert.deepEqual(profil, porteFabrique().profil, 'profil Uint16 × 6 × 2');
  assert.equal(vue.getUint8(b + 55), 1, 'sort : 1 dévorée');
  assert.equal(vue.getInt8(b + 56), -5, 'humeur Int8');
  assert.equal(vue.getUint8(b + 57), 2, 'devoresAPorter Uint8');
  const r = lireBlocCampagne(vue, 10, { lieux: LIEUX });
  assert.deepEqual({ ...r }, { ...c });
  assert.deepEqual(r.porte, c.porte);
  assert.equal(empreintePartie(partieDuLieu(r)), empreintePartie(partieDuLieu(c)), 'la campagne relue rend la même partie');
  // sans expression en attente : −1, −1 ; sort épargnée : 2 ; aucun : 0
  c.porte = { ...c.porte, expressionEnAttente: null, azur: { sort: 'epargnee', humeur: 3 } };
  ecrireBlocCampagne(c, vue, 0);
  assert.deepEqual([vue.getInt8(15), vue.getInt8(16), vue.getUint8(55)], [-1, -1, 2]);
  assert.deepEqual(lireBlocCampagne(vue, 0).porte, c.porte);
  c.porte = { ...c.porte, azur: { sort: null, humeur: 0 } };
  ecrireBlocCampagne(c, vue, 0);
  assert.equal(vue.getUint8(55), 0);
  assert.deepEqual(lireBlocCampagne(vue, 0).porte, c.porte);
  // la campagne neuve (Éveil, rien de porté)
  const n = creerCampagne({ graine: 9, lieux: LIEUX });
  ecrireBlocCampagne(n, vue, 0);
  assert.ok(Array.from(new Uint8Array(buf, 7, 8)).every(x => x === 0));
  assert.deepEqual({ ...lireBlocCampagne(vue, 0) }, { rang: 0, graine: 9, porte: null, essais: 0 });
  // un bloc trop court ou faux est refusé
  assert.throws(() => ecrireBlocCampagne(c, new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE - 1)), 0), RangeError);
  assert.throws(() => lireBlocCampagne(new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE)), 1), RangeError);
  const faux = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE)); faux.setUint32(1, 1, true);
  faux.setUint8(0, 5); assert.throws(() => lireBlocCampagne(faux, 0), RangeError, 'rang > 4');
  // refondu (décision 91 a, J2-53 : le sort 3, Azur éteinte sans merci) ; ancienne forme :
  //   faux.setUint8(0, 1); faux.setUint8(55, 3); assert.throws(() => lireBlocCampagne(faux, 0), RangeError, 'sort > 2');
  faux.setUint8(0, 1); faux.setUint8(55, 3); assert.equal(lireBlocCampagne(faux, 0).porte.azur.sort, 'eteinte', 'sort 3 : éteinte');
  faux.setUint8(55, 4); assert.throws(() => lireBlocCampagne(faux, 0), RangeError, 'sort > 3');
  faux.setUint8(55, 0); faux.setUint32(1, 0, true); assert.throws(() => lireBlocCampagne(faux, 0), RangeError, 'graine 0');
});
