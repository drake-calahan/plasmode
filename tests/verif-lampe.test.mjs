// Lot L, tâche 7, seconde partie (cahier du jalon 2, § 7.7 ; § 4.5 ; § 0.7, décisions 25, 28 et 29) : la vérification
// de La lampe avant toute batterie, faite par tools/verif-lampe.mjs.
// - Les données d'un essai : richesse10 de F1, F2, F4 et F5 (15 à 8), pas de quantité (0 à 4, 10 % de la table chacun),
//   richesse10 de F6 (20 à 25), place de F6 (la place de départ ou l'une des 16 places de la région ouest), durée de la
//   lampe (Vigilance, pas de 60 tics) ; F0 et F3 ne changent jamais.
// - Les places de F6 : les distances de la décision 25 (chanfrein 5-7 du § 0), la région ouest et l'ordre du levier 3.
// - Le verdict d'un essai sur les cinq lignes (J2-33 privé, J2-15, J2-38, « Quand avancer », nécessité a, b, c).
// - Les leviers dans l'ordre et dans les seuls sens écrits (décision 29) ; les cas contradictoires ou non couverts
//   reviennent au directeur ; la projection du Choix 59.
// - J2-26, ligne Curiosité (décision 28 b), et le score de lieu (§ 2.1).
// - Les parties jouées : aucun état neuf (la partie est celle de l'automate joué seul), déterministes, matière à 1e-12 ;
//   la branche de J2-15 (sansIntervention, restaurée au tic d'application, même journal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, mondeDe, empreintePartie } from '../src/jeu/partie.js';
import { creerExpert } from '../src/jeu/automates/expert.js';
import { jouerScripte } from '../tools/automates/scriptes.mjs';
import * as V from '../tools/verif-lampe.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const lampe = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/lampe.json', import.meta.url), 'utf8'));
// (décision 88 a : la durée de la lampe de lampe.json passe à 720 tics ; avant, « dureeLampe: 600 »)
// (décision 63 a du J3 : F6 en (46, 64), la place de lampe.json, retenue sans placeValide ; avant, « place: [10, 43] »)
const BASE = { richesse10: 15, pasQuantite: 0, richesseF6: 20, place: [46, 64], dureeLampe: 720 };
const gis = (d, n) => d.gisements.find(g => g.numero === n);

// ------------------------------------------------------------------------------------------------- données d'un essai

test('données d\'un essai : la base est celle de lampe.json ; richesse, quantité, F6 et durée de la lampe changent seuls', () => {
  assert.deepEqual(V.DONNEES_BASE, BASE);
  const l = lampe(), b = V.donneesEssai(l, BASE);
  assert.deepEqual(b, l, 'la base rend lampe.json tel quel');
  assert.notEqual(b, l, 'une copie');
  // (décision 88 a : la durée essayée est 780, la base étant 720 ; avant, « dureeLampe: 720 » sur la base 600)
  const d = V.donneesEssai(l, { ...BASE, richesse10: 12, pasQuantite: 2, richesseF6: 23, place: [7, 44], dureeLampe: 780 });
  for (const n of [1, 2, 4, 5]) assert.equal(gis(d, n).richesse10, 12, `richesse de F${n}`);
  assert.equal(gis(d, 1).parCellule, 55 * 0.8); assert.equal(gis(d, 2).parCellule, 55 * 0.8);
  assert.equal(gis(d, 4).parCellule, 7 * 0.8); assert.equal(gis(d, 5).parCellule, 7 * 0.8);
  for (const n of [0, 3]) assert.deepEqual(gis(d, n), gis(l, n), `F${n} ne change pas`);
  const f6 = gis(d, 6);
  assert.deepEqual([f6.x, f6.y, f6.richesse10, f6.parCellule, f6.sansTache, f6.rayon], [7, 44, 23, 108, true, 2]);
  // (décision 89 a : la lampe qui brûle F3 ; avant, « d.observateur.lampe.fu10, 40 »)
  assert.equal(d.observateur.lampe.duree, 780); assert.equal(d.observateur.lampe.forme, 'gisement'); assert.equal(d.observateur.lampe.gisement, 3);
  // décision 88 (c) : l'objectif ne se gagne qu'après la première lampe ; « apres » suit la durée essayée
  assert.equal(l.objectif.apres, 4320); assert.equal(d.objectif.apres, 4380);
  assert.equal(V.donneesEssai(l, { ...BASE, dureeLampe: 600 }).objectif.apres, 4200);
  assert.deepEqual(l, lampe(), 'les données de départ ne sont pas touchées');
  // quantité à 60 % : 429 S pour F1 et F2 (13 cellules), comme le § 4.5
  const q = V.donneesEssai(l, { ...BASE, pasQuantite: 4 });
  assert.equal(Math.round(gis(q, 1).parCellule * 13), 429);
  // hors des bornes des décisions 25, 28 et 29
  for (const faux of [{ richesse10: 16 }, { richesse10: 7 }, { richesse10: 14.5 }, { pasQuantite: 5 }, { pasQuantite: -1 },
    // (décision 88 a : la Vigilance part de 720 ; avant, « { dureeLampe: 900 } » sortait des 4 pas autour de 600)
    { richesseF6: 19 }, { richesseF6: 26 }, { place: [22, 88] }, { place: [10, 38] }, { dureeLampe: 630 }, { dureeLampe: 1020 }, { dureeLampe: 420 }]) {
    assert.throws(() => V.donneesEssai(l, { ...BASE, ...faux }), RangeError, JSON.stringify(faux));
  }
});

// ------------------------------------------------------------------------------------------------------ places de F6

test('places de F6 : distances de la décision 25 (chanfrein du § 0) ; (10, 43) tient, (22, 88) manque F4 à 18,8', () => {
  assert.equal(V.distanceChanfrein(30, 3), 31.2); assert.equal(V.distanceChanfrein(-10, 27), 31);
  const p = V.placeValide([10, 43]);
  assert.equal(p.tient, true);
  assert.equal(p.segment, 47); assert.equal(p.F1, 31.2); assert.equal(p.F4, 31); assert.equal(p.depart, 58.6);
  assert.ok(Math.abs(p.centre - 49.04) < 0.01);
  const q = V.placeValide([22, 88]);
  assert.equal(q.tient, false); assert.equal(q.F4, 18.8); assert.deepEqual(q.manques, ['F4']);
  assert.equal(V.placeValide([45, 43]).tient, false, 'trop près de l\'axe d\'avance');
});

test('places de F6 : la région ouest compte 68 places, (10, 43) y est la 22e ; les 16 premières sont la liste du § 4.5', () => {
  const r = V.regionOuest();
  assert.equal(r.length, 68);
  assert.equal(r.findIndex(([x, y]) => x === 10 && y === 43), 21);
  assert.deepEqual(V.PLACES_OUEST, [[6, 45], [6, 44], [6, 43], [7, 45], [7, 44], [7, 43], [7, 42], [8, 44], [7, 41], [8, 43],
    [7, 40], [8, 42], [9, 44], [8, 41], [9, 43], [8, 40]]);
  assert.deepEqual(r.slice(0, 16), V.PLACES_OUEST);
  for (const pl of V.PLACES_OUEST) assert.equal(V.placeValide(pl).tient, true);
  assert.equal(V.placeValide([9, 42]).depart, 59.2);
});

// Décision 68 (g) du J3 : F6 en (46, 64) déroge à placeValide par la décision 63 (a) ; la dérogation s'écrit dans une table
// (lieu, gisement, décision) que le contrôle lit (placeAdmise, et donneesEssai par lui) ; aucune autre place ne déroge. La
// place dérogée est celle du gisement dans les données du lieu (lampe.json) : une autre place du même gisement reste
// soumise à placeValide. Mutations : la table vidée (la place de base est alors refusée) ; une dérogation lue sans le
// gisement ou sans la place (une autre place invalide passe).
test('places de F6, décision 68 (g) du J3 : la table des dérogations (lieu, gisement, décision) n\'a que F6 de La lampe ; le contrôle la lit ; toute autre place invalide reste refusée', () => {
  assert.deepEqual(V.DEROGATIONS_PLACE, [{ lieu: 'lampe', gisement: 6, decision: '63 (a)' }]);
  assert.ok(Object.isFrozen(V.DEROGATIONS_PLACE) && V.DEROGATIONS_PLACE.every(Object.isFrozen));
  assert.equal(V.placeValide([46, 64]).tient, false, 'la place de F6 manque les distances de la décision 25');
  assert.equal(V.placeAdmise([46, 64]), true, 'admise par sa dérogation');
  assert.equal(V.placeAdmise([46, 64], { derogations: [] }), false, 'sans la table, refusée : le contrôle lit la table');
  assert.equal(V.placeAdmise([10, 43]), true, 'une place qui tient les distances, sans dérogation');
  // aucune autre place ne déroge : toute place de la boîte qui manque les distances est refusée, sauf (46, 64)
  const derogees = [];
  for (let x = 0; x < 114; x++) for (let y = 0; y < 114; y++) if (!V.placeValide([x, y]).tient && V.placeAdmise([x, y])) derogees.push([x, y]);
  // (en nombre puis en place : une table qui admettrait des milliers de places ferait un message d'échec démesuré)
  assert.equal(derogees.length, 1, `places dérogées : ${derogees.length}, dont ${JSON.stringify(derogees.slice(0, 5))}`);
  assert.deepEqual(derogees[0], [46, 64]);
  // la dérogation est celle du gisement F6 de La lampe : un autre gisement ou un autre lieu n'en a pas
  assert.equal(V.placeAdmise([46, 64], { gisement: 1 }), false);
  assert.equal(V.placeAdmise([46, 64], { lieu: 'detour' }), false);
  // (décision 74 (e) du J3, mineur m1 de contre-t3.md : la mutation « dérogation lue sans le gisement » survivait) chaque
  // autre gisement de La lampe, à sa propre place (qui manque les distances), reste refusé : la dérogation de F6 ne vaut pas
  // pour lui
  for (const g of V.lieuLampe().gisements.filter(g => g.numero !== 6)) {
    assert.equal(V.placeValide([g.x, g.y]).tient, false, `F${g.numero}`);
    assert.equal(V.placeAdmise([g.x, g.y], { gisement: g.numero }), false, `F${g.numero} en (${g.x}, ${g.y})`);
  }
  // le contrôle des données d'un essai : la place de base passe par sa dérogation ; une autre place invalide est refusée
  const l = V.lieuLampe();
  assert.doesNotThrow(() => V.donneesEssai(l, BASE));
  for (const place of [[45, 64], [47, 64], [46, 63], [22, 88], [45, 43]]) {
    assert.equal(V.placeValide(place).tient, false, JSON.stringify(place));
    assert.throws(() => V.donneesEssai(l, { ...BASE, place }), RangeError, JSON.stringify(place));
  }
});

// ------------------------------------------------------------------------------------------------------------ verdict

// une ligne fabriquée de la vérification
function ligne(variante, graine, o = {}) {
  return { variante, graine, issue: { etat: o.gagne === false || o.ticGagne === null ? 'perdu' : 'gagne' }, ticGagne: o.ticGagne ?? null,
    f6: { ticRevele: o.revele ?? -1, ticTenu: o.tenu ?? -1, distMin: o.dist ?? 40, lampe: o.lampe ?? 0, lampe1: o.lampe1 ?? -1 }, ticEtape4: o.etape4 ?? null,
    j215: o.j215 ?? null, avancement: o.avancement ?? 0.3, biomasse: o.biomasse ?? 100 };
}
// un essai fabriqué où les cinq lignes tiennent ; `change(v, g)` rend des options pour la ligne de la variante v, graine g
function essai(change = () => ({})) {
  const L = [];
  for (let g = 1; g <= 20; g++) {
    const o = (v, base) => ({ ...base, ...change(v, g) });
    // (décision 88 b : J2-15 se lit sur le Scripté sans parade ; le Scripté complet porte le coût avec sa parade ; avant,
    // « j215: { cout: 0.1 } » sur la ligne complet, et pas de ligne sansParade)
    // (décision 89 c : J2-15 refondé, le coût sans parade au moins le double du coût avec, celui-ci au plus 20 % ; avant,
    // « cout: 0.07 » et « cout: 0.1 », moyenne sans parade dans [8 %, 12 %] ; la ligne « Quand avancer » se lit sur la
    // ruée, avant sur « L.push(ligne('avance0', g, o('avance0', { ticGagne: 5500 }))) »)
    // (décision 2 du § 0.8 et décision 63 du J3 : la ligne (b) se lit sur « F6 tenu pendant la première lampe » ; la ligne
    // complet de base porte donc des tics tenus pendant la lampe, « lampe: 30, lampe1: 3700 » ; avant, sans eux)
    L.push(ligne('complet', g, o('complet', { ticGagne: 5000, tenu: 2500, etape4: 4199, lampe: 30, lampe1: 3700, j215: { cout: 0.08 } })));
    L.push(ligne('sansParade', g, o('sansParade', { ticGagne: 5000, j215: { cout: 0.2 } })));
    L.push(ligne('force0', g, o('force0', { ticGagne: null })));
    L.push(ligne('ruee', g, o('ruee', { ticGagne: 5500 })));
    L.push(ligne('avance5400', g, o('avance5400', { ticGagne: null })));
    L.push(ligne('prive', g, o('prive', { ticGagne: null, dist: 30 })));
  }
  return L;
}

test('verdict : les cinq lignes tiennent sur un essai fabriqué ; il faut les 20 graines de chaque variante', () => {
  const v = V.verdictLampe(essai());
  assert.equal(v.passe, true);
  // (décision 89 c : la ligne ruee ; avant, « avance0: true »)
  // (décision 2 du § 0.8 et décision 63 du J3 : la ligne (c), « novice privé à plus de 12 cellules de F6 », est publiée sans
  // seuil et sort de `tient` ; avant, « { …, a: true, b: true, c: true } »)
  assert.deepEqual(v.tient, { j233: true, j215: true, j238: true, ruee: true, avance5400: true, a: true, b: true });
  assert.deepEqual(v.manques, []);
  assert.equal(v.j215.moyenne, 0.2); assert.equal(v.j215.sansLampe, 0); assert.equal(v.j215.parade, 0.08);
  // décision 88 (b) : le coût de la lampe avec la parade, publié (moyenne du Scripté complet, rapport aux sans parade)
  assert.equal(v.detail.parade.avec, 0.08); assert.equal(v.detail.parade.sans, 0.2); assert.ok(Math.abs(v.detail.parade.rapport - 0.4) < 1e-12);
  assert.throws(() => V.verdictLampe(essai().filter(l => l.variante !== 'ruee')), RangeError, 'la ruée');
  assert.throws(() => V.verdictLampe(essai().filter(l => !(l.variante === 'prive' && l.graine === 20))), RangeError);
  assert.throws(() => V.verdictLampe(essai().filter(l => l.variante !== 'sansParade')), RangeError, 'les six lignes');
  assert.throws(() => V.verdictLampe([...essai(), ligne('complet', 3)]), RangeError);
});

test('verdict : seuils de chaque ligne, aux bornes (16, 18 graines, 6 000 tics, 10 % plus tard ; J2-15 : double, 20 %)', () => {
  const tient = ch => V.verdictLampe(essai(ch)).tient;
  // J2-33 : le novice privé perd sur au moins 16 graines (80 %)
  assert.equal(tient((v, g) => v === 'prive' && g <= 4 ? { ticGagne: 7000 } : {}).j233, true);
  assert.equal(tient((v, g) => v === 'prive' && g <= 5 ? { ticGagne: 7000 } : {}).j233, false);
  // J2-38 : le Scripté complet gagne avant 6 000 tics sur chaque graine
  assert.equal(tient((v, g) => v === 'complet' && g === 7 ? { ticGagne: 5999 } : {}).j238, true);
  assert.equal(tient((v, g) => v === 'complet' && g === 7 ? { ticGagne: 6000 } : {}).j238, false);
  assert.equal(tient((v, g) => v === 'complet' && g === 7 ? { ticGagne: null } : {}).j238, false);
  // Quand avancer : la variante perd, ou gagne au moins 10 % plus tard, sur au moins 16 graines
  // (décision 89 c : la ruée ; avant, la variante avance0, « v === 'avance0' » et « .avance0 »)
  assert.equal(tient((v, g) => v === 'ruee' && g <= 4 ? { ticGagne: 5499 } : {}).ruee, true);
  assert.equal(tient((v, g) => v === 'ruee' && g <= 5 ? { ticGagne: 5499 } : {}).ruee, false);
  assert.equal(tient((v, g) => v === 'avance5400' && g <= 5 ? { ticGagne: 5500 } : {}).avance5400, true, '5 500 = 1,1 × 5 000');
  // une graine où le Scripté complet perd : seule une variante qui perd aussi y tient (lecture du rapport)
  assert.equal(tient((v, g) => (v === 'complet' && g <= 5 ? { ticGagne: null } : {})).ruee, false);
  assert.equal(tient((v, g) => (v === 'complet' && g <= 5 ? { ticGagne: null } : v === 'ruee' && g <= 5 ? { ticGagne: null } : {})).ruee, true);
  // (a) le Scripté forcé à 0 perd sur au moins 18 graines
  assert.equal(tient((v, g) => v === 'force0' && g <= 2 ? { ticGagne: 6500 } : {}).a, true);
  assert.equal(tient((v, g) => v === 'force0' && g <= 3 ? { ticGagne: 6500 } : {}).a, false);
  // (b) refondue par la décision 2 du § 0.8 (seuil de la passe de conception) et la décision 63 du J3 (S8S, critères de
  // la tâche, (b) « F6 tenu pendant la première lampe ≥ 50 % ») : le Scripté complet tient F6 au moins un tic pendant la
  // première lampe dans au moins 10 graines sur 20 (50 %). Forme ancienne (décision 28 a du J2, § 4.5) : « le Scripté
  // complet tient F6 avant l'étape 4 sur au moins 16 graines » — « tenu: 4300 » sur 4 graines tenait, « tenu: -1 » ou
  // « tenu: 4199 » (au tic de l'étape 4) sur 5 manquait, « tenu: 4000, etape4: null » tenait. Sous S8S l'étape 4 se joue
  // à la première annonce (1 799) et F6 n'est révélé qu'après : l'ancienne forme ne pouvait plus tenir (contre-t2.md, D1).
  // Mutations : seuil à 9 (l'essai à 9 sur 20 passe alors) ; seuil à 11 (l'essai à 10 sur 20 manque alors) ; l'ancienne
  // forme gardée (elle manque sur l'essai de base, où F6 est tenu avant l'étape 4 mais aussi pendant la lampe : voir les
  // deux dernières lignes).
  assert.equal(tient((v, g) => v === 'complet' && g <= 10 ? { lampe: 0, lampe1: -1 } : {}).b, true, '10 sur 20 : la borne');
  assert.equal(tient((v, g) => v === 'complet' && g <= 11 ? { lampe: 0, lampe1: -1 } : {}).b, false, '9 sur 20');
  assert.equal(tient((v, g) => v === 'complet' ? { tenu: -1, lampe: g <= 10 ? 1 : 0 } : {}).b, true, 'un tic tenu suffit, F6 jamais tenu avant');
  assert.equal(tient((v, g) => v === 'complet' ? { tenu: 4199, etape4: 1799 } : {}).b, true, 'tenu après l\'étape 4 : l\'ancienne forme manquait');
  assert.equal(tient((v, g) => v === 'complet' ? { tenu: 2500, etape4: 4199, lampe: 0 } : {}).b, false, 'tenu avant l\'étape 4, jamais pendant la lampe');
  // l'ancienne forme (b) est publiée sans seuil (detail.b.avantEtape4) ; la ligne neuve porte son seuil (detail.b.seuil)
  const vb = V.verdictLampe(essai((v, g) => v === 'complet' && g <= 5 ? { tenu: 4199 } : {}));
  assert.equal(vb.detail.b.avantEtape4, 15); assert.equal(vb.detail.b.tenues, 20); assert.equal(vb.detail.b.seuil, 10);
  // (c) publiée sans seuil (décision 2 du § 0.8 et décision 63 du J3 : seuils (a) et (b) seuls ; « le novice privé de
  // Curiosité ne gagne plus La lampe : c'est voulu »). Forme ancienne (décision 28 a du J2) : « aucune cellule du novice
  // privé à 12 cellules ou moins de F6 sur au moins 18 graines » — « dist: 12 » sur 2 graines tenait, sur 3 manquait,
  // « dist: 12.2 » tenait. Le compte reste publié (detail.c.tenues, detail.c.distMin), sans seuil ni manque.
  // Mutation : remettre (c) dans `tient` (l'essai de base garde 20 sur 20 ; ici 17 sur 20 manquerait).
  const vc = V.verdictLampe(essai((v, g) => v === 'prive' && g <= 3 ? { dist: 12 } : {}));
  assert.equal(vc.passe, true); assert.equal('c' in vc.tient, false); assert.deepEqual(vc.manques, []);
  assert.equal(vc.detail.c.tenues, 17); assert.equal(vc.detail.c.distMin, 12); assert.equal('seuil' in vc.detail.c, false);
  assert.equal(V.verdictLampe(essai((v, g) => v === 'prive' && g <= 3 ? { dist: 12.2 } : {})).detail.c.tenues, 20);
  // J2-15, refondé à la décision 89 (c) : le coût moyen sans parade au moins le double du coût moyen avec la parade, celui-ci
  // au plus 20 % ; au plus 2 graines sans lampe (sans parade). Avant (décision 88 b) : « moyenne dans [8 %, 12 %] » sur la
  // ligne sansParade (« cout: g <= 10 ? 0.06 : 0.1 » tenait, « 0.121 » manquait, cause « bas » à 0,05, « haut » à 0,2)
  const j215 = (sans, avec) => (v, g) => v === 'sansParade' ? { j215: { cout: typeof sans === 'function' ? sans(g) : sans } }
    : v === 'complet' ? { j215: { cout: avec } } : {};
  assert.equal(tient(j215(0.16, 0.08)).j215, true, 'le double tout juste');
  assert.equal(tient(j215(g => g <= 10 ? 0.12 : 0.2, 0.08)).j215, true, 'moyenne 16 %');
  assert.equal(tient(j215(0.1599, 0.08)).j215, false);
  assert.equal(tient(j215(0.5, 0.2)).j215, true, 'parade à 20 %');
  assert.equal(tient(j215(0.5, 0.2001)).j215, false);
  assert.equal(tient((v, g) => v === 'sansParade' && g <= 2 ? { j215: null } : {}).j215, true);
  const v3 = V.verdictLampe(essai((v, g) => v === 'sansParade' && g <= 3 ? { j215: null } : {}));
  assert.equal(v3.tient.j215, false); assert.equal(v3.j215.sansLampe, 3); assert.equal(v3.j215.cause, 'sansLampe');
  assert.equal(V.verdictLampe(essai(j215(0.1, 0.08))).j215.cause, 'bas');
  assert.equal(V.verdictLampe(essai(j215(0.6, 0.25))).j215.cause, 'haut');
  assert.equal(V.verdictLampe(essai((v) => v === 'sansParade' ? { j215: null } : {})).j215.cause, 'sansLampe');
  assert.equal(V.verdictLampe(essai((v) => v === 'complet' ? { j215: null } : {})).j215.cause, 'sansLampe', 'aucune lampe avec la parade');
  const m = V.verdictLampe(essai((v, g) => v === 'force0' ? { ticGagne: 5000 } : v === 'complet' && g === 1 ? { ticGagne: 6100 } : {}));
  assert.deepEqual(m.manques.sort(), ['J2-38', 'a']);
});

// Décision 63 du J3 (S8S) : « F6 tenu pendant la première lampe » (b de la conception, 94 sur 100 sous S8S, runs 48742522264
// et 48743097383) se compte avec la mesure du J2 (gisementTenu, une cellule d'un corps à cœur) aux tics tEffet + 1 à
// tEffet + durée de la première lampe ; publié par le verdict (detail.f6Lampe : parties du Scripté complet, parties où F6
// est tenu au moins un tic pendant la lampe). La place de F6 étant celle de la décision 63, la jouerLampe en relève les
// tics (f6.lampe) et le premier (f6.lampe1). Mutation : compter les parties sans tic tenu.
test('décision 63 (S8S) : le verdict publie « F6 tenu pendant la première lampe » sur le Scripté complet', () => {
  const v = V.verdictLampe(essai((va, g) => va === 'complet' ? { lampe: g <= 15 ? 30 : 0, lampe1: g <= 15 ? 3700 : -1 } : {}));
  assert.deepEqual(v.detail.f6Lampe, { parties: 20, tenues: 15 });
});

// Contre-épreuve de T2 (contre-t2.md, D1) : l'outil du lieu, sur la variante livrée (S8S), rend « tenu ». Relevé : les 120
// parties des graines 1 à 20 (complet, sansParade, ruee, force0, prive, avance5400) jouées au conteneur au code de j3
// (docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl) ; les 100 que le run 48811256206 a jouées y sont égales à la CI
// (issue, tic, empreinte de fin, F6 révélé, F6 tenu pendant la lampe ; avance5400 n'est pas jouée en CI). Avant la
// refonte, « passe »: false, manques b (0 sur 20 pour 16) et c (12 sur 20 pour 18), alors que la valeur décidée (b
// neuve) vaut 20 sur 20. Mutation : l'ancienne (b) ou (c) avec seuil font manquer l'essai.
test('décision 63 (S8S) : sur les 120 parties relevées de la variante livrée, le verdict de l\'outil tient ; (b) 20 sur 20, (c) publiée à 12 sur 20', () => {
  const L = readFileSync(new URL('../docs/v2/j3/batteries/t2-corrections/lampe-1-20.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
  assert.equal(L.length, 120);
  const v = V.verdictLampe(L);
  assert.equal(v.passe, true, JSON.stringify(v.manques));
  assert.deepEqual(v.manques, []);
  assert.equal(v.detail.b.tenues, 20); assert.equal(v.detail.b.seuil, 10); assert.equal(v.detail.b.avantEtape4, 0);
  assert.equal(v.detail.c.tenues, 12);
  assert.equal(v.detail.ruee.tenues, 17); assert.equal(v.detail.a.perdues, 20); assert.equal(v.detail.j238.avant6000, 20);
});

// ---------------------------------------------------------------------------------------------------------- leviers

// (décision 89 c : ruee ; avant, avance0)
const TOUT = { j233: true, j215: true, j238: true, ruee: true, avance5400: true, a: true, b: true, c: true };
const manques = e => Object.keys(e.verdict.tient).filter(k => e.verdict.tient[k] === false);
const ess = (donnees, manque = [], j215 = { moyenne: 0.1, sansLampe: 0 }) => {
  const tient = { ...TOUT }; for (const k of manque) tient[k] = false;
  return { donnees: { ...BASE, ...donnees }, verdict: { tient, j215 } };
};

// Refondé (décision 76, § 0.15) : avant, « J2-38 ou (b) seule au premier essai → échec publié » (boucle sur ['j238', 'b']) ;
// désormais le levier 3 (place de F6) s'ouvre aussi pour (b) avant l'échec publié : (b) est éprouvée par l'essai suivant,
// J2-38 seule garde l'échec. Mutation : retirer l'ouverture du levier 3 pour (b) fait tomber l'essai suivant.
test('leviers : tout tient → tenu ; J2-38 seule au premier essai → échec publié ; (a) seule → richesse à la baisse', () => {
  assert.equal(V.prochainEssai([ess({})]).action, 'tenu');
  assert.equal(V.prochainEssai([ess({}, ['j238'])]).action, 'echec', 'j238');
  const r = V.prochainEssai([ess({}, ['a'])]);
  assert.equal(r.action, 'essai'); assert.equal(r.levier, '1');
  assert.deepEqual(r.donnees, { ...BASE, richesse10: 14 });
  // J2-33 privé ou la variante du tic 0 : levier 1 à la baisse aussi (décision 29 c)
  for (const k of ['j233', 'ruee']) assert.deepEqual(V.prochainEssai([ess({}, [k])]).donnees, { ...BASE, richesse10: 14 }, k);
});

test('leviers : (a) avec J2-38 ou (b) → levier 2 bis (F6 de 20 à 25) ; une autre ligne de baisse avec eux → directeur', () => {
  const r = V.prochainEssai([ess({}, ['a', 'j238'])]);
  assert.equal(r.action, 'essai'); assert.equal(r.levier, '2 bis');
  assert.deepEqual(r.donnees, { ...BASE, richesseF6: 21 });
  const s = V.prochainEssai([ess({}, ['a', 'b']), ess({ richesseF6: 21 }, ['a', 'b'])]);
  assert.deepEqual(s.donnees, { ...BASE, richesseF6: 22 });
  // 2 bis épuisé
  const h = [20, 21, 22, 23, 24, 25].map(f => ess({ richesseF6: f }, ['a', 'j238']));
  assert.equal(V.prochainEssai(h).action, 'echec');
  // contradiction : une ligne de baisse autre que (a) avec une ligne de hausse
  for (const m of [['j233', 'j238'], ['ruee', 'b'], ['a', 'j233', 'j238']]) assert.equal(V.prochainEssai([ess({}, m)]).action, 'directeur', m.join(' '));
});

test('leviers : richesse sans valeur rejouée ; quantités à la richesse 8 ; fin du levier 1', () => {
  // 15 (a manque) → 14 (J2-38 seule manque) : la hausse rejouerait 15 → le levier 1 prend fin, échec publié
  const h = [ess({}, ['a']), ess({ richesse10: 14 }, ['j238'])];
  assert.equal(V.prochainEssai(h).action, 'echec');
  // 15 → 14 → 13 (a manque) → 12 ; puis J2-38 seule à 12 → la hausse va à 13 ? déjà jouée → échec
  const k = [ess({}, ['a']), ess({ richesse10: 14 }, ['a']), ess({ richesse10: 13 }, ['a'])];
  assert.deepEqual(V.prochainEssai(k).donnees, { ...BASE, richesse10: 12 });
  // à la richesse 8, (a) manque encore → quantité par pas de 10 %
  const q = [15, 14, 13, 12, 11, 10, 9, 8].map(r => ess({ richesse10: r }, ['a']));
  const r = V.prochainEssai(q);
  assert.equal(r.levier, '2'); assert.deepEqual(r.donnees, { ...BASE, richesse10: 8, pasQuantite: 1 });
  const q4 = [...q, ...[1, 2, 3, 4].map(p => ess({ richesse10: 8, pasQuantite: p }, ['a']))];
  assert.equal(V.prochainEssai(q4).action, 'echec');
  // à la richesse 8, J2-33 seule manque : la quantité ne joue que pour (a) → échec
  const j = [15, 14, 13, 12, 11, 10, 9].map(x => ess({ richesse10: x }, ['a'])).concat([ess({ richesse10: 8 }, ['j233'])]);
  assert.equal(V.prochainEssai(j).action, 'echec');
});

// Refondu et renommé par la décision 68 (d) du J3 : le levier (c) de prochainEssai (levier 3 pour la ligne (c), décision 28 a
// du J2) est retiré ; (c) n'ouvre plus aucun levier et va au directeur, comme une ligne sans levier. Ancien nom : « leviers :
// (c) → places de la région ouest, données du pas où le plus de lignes tenaient (à égalité, la plus haute) » ; il jouait
// (c) seule → levier 3 en (6, 45), (a) et (c) → levier 1, le meilleur pas et la place suivante sur des essais où (c)
// manquait. Le choix du meilleur pas et de la place suivante, que garde le levier 3 de (b) (décision 76), y est rejoué sur
// (b). Mutation : rendre à (c) un levier (ôter 'c' de SANS_LEVIER : (c) seule rejoue alors le levier 1 ou le levier 3).
test('leviers, décision 68 (d) du J3 : (c) n\'ouvre plus aucun levier (directeur) ; le levier 3 de (b) prend les données du pas où le plus de lignes tenaient (à égalité, la plus haute)', () => {
  for (const h of [[ess({}, ['c'])], [ess({}, ['a', 'c'])], [ess({}, ['j238', 'c'])], [ess({}, ['b']), ess({ place: [6, 45] }, ['c'])]]) {
    const r = V.prochainEssai(h);
    assert.equal(r.action, 'directeur', JSON.stringify(h.map(e => manques(e))));
    assert.match(r.raison, /aucun levier ne couvre c/);
  }
  // meilleur pas : 14 (une ligne manque) plutôt que 15 (deux) ; à égalité, 15 plutôt que 14 (la hausse de (b) rejouerait 15)
  const h = [ess({}, ['a', 'j233']), ess({ richesse10: 14 }, ['b'])];
  assert.deepEqual(V.prochainEssai(h).donnees, { ...BASE, richesse10: 14, place: [6, 45] });
  const e = [ess({}, ['a']), ess({ richesse10: 14 }, ['b'])];
  assert.deepEqual(V.prochainEssai(e).donnees, { ...BASE, place: [6, 45] });
  const g = [ess({}, ['a', 'j233']), ess({ richesse10: 14 }, ['j238'])];
  assert.equal(V.prochainEssai(g).action, 'echec', 'J2-38 seule après une baisse : la hausse rejouerait 15');
});

// Refondu et renommé par la décision 68 (d) du J3 (levier (c) retiré). Ancien nom : « leviers : (b) qui manque, seule ou
// avec J2-38 ou (c), là où la hausse mènerait à l'échec → levier 3 (décision 76) ; à une place neuve, (b) encore → place
// suivante » ; (b) avec (c), au premier essai ou à une place neuve, y ouvrait le levier 3 ; désormais (c) avec elle va au
// directeur. Mutation : ôter 'c' des lignes sans levier (SANS_LEVIER de tools/verif-lampe.mjs) ; elle fait aussi échouer
// l'essai précédent.
test('leviers, décision 68 (d) du J3 : (b) qui manque, seule ou avec J2-38, là où la hausse mènerait à l\'échec → levier 3 (décision 76) ; à une place neuve, (b) encore → place suivante ; (c) avec elle → directeur', () => {
  for (const m of [['b'], ['b', 'j238']]) {
    const r = V.prochainEssai([ess({}, m)]);
    assert.equal(r.action, 'essai', m.join(' ')); assert.equal(r.levier, '3', m.join(' '));
    assert.deepEqual(r.donnees, { ...BASE, place: [6, 45] }, m.join(' '));
  }
  for (const m of [['b', 'c'], ['b', 'j238', 'c']]) assert.equal(V.prochainEssai([ess({}, m)]).action, 'directeur', m.join(' '));
  // à la place neuve, (b) ou (b) et J2-38 manquent encore : la place suivante ; (c) avec (b) : directeur
  for (const m of [['b'], ['b', 'j238']]) {
    assert.deepEqual(V.prochainEssai([ess({}, ['b']), ess({ place: [6, 45] }, m)]).donnees, { ...BASE, place: [6, 44] }, m.join(' '));
  }
  assert.equal(V.prochainEssai([ess({}, ['b']), ess({ place: [6, 45] }, ['c', 'b'])]).action, 'directeur');
  // J2-38 seule à une place neuve : cas non couvert (comme avant)
  assert.equal(V.prochainEssai([ess({}, ['b']), ess({ place: [6, 45] }, ['j238'])]).action, 'directeur');
  // les 16 places jouées : échec publié
  const tout = [ess({}, ['b']), ...V.PLACES_OUEST.map(pl => ess({ place: pl }, ['b']))];
  assert.equal(V.prochainEssai(tout).action, 'echec');
  // (a) avec (b) : le levier 2 bis d'abord (inchangé)
  assert.equal(V.prochainEssai([ess({}, ['a', 'b'])]).levier, '2 bis');
});

// Contre-épreuve de T2 (contre-t2.md, D1) : prochainEssai lit le verdict refondu (décision 2 du § 0.8 et décision 63 du
// J3), où la ligne (c) n'a plus de seuil et n'est plus dans `tient`, et où (b) est « F6 tenu pendant la première lampe ».
// Sur un verdict rendu par verdictLampe : tout tient → tenu ; (b) seule manque au premier essai → levier 3 (décision 76,
// le levier de la ligne (b)) ; un novice privé près de F6 (l'ancienne (c)) ne déclenche plus aucun levier. Mutation :
// remettre (c) dans `tient` (le dernier cas rend alors un essai du levier 3 au lieu de « tenu »).
test('leviers : sur un verdict de l\'outil refondu (b neuve, c sans seuil), prochainEssai rend tenu, ou le levier de (b)', () => {
  const sur = ch => V.prochainEssai([{ donnees: { ...BASE }, verdict: V.verdictLampe(essai(ch)) }]);
  assert.equal(sur().action, 'tenu');
  const r = sur((v, g) => v === 'complet' && g <= 11 ? { lampe: 0, lampe1: -1 } : {});
  assert.equal(r.action, 'essai'); assert.equal(r.levier, '3'); assert.deepEqual(r.donnees, { ...BASE, place: [6, 45] });
  assert.equal(sur((v) => v === 'prive' ? { dist: 3 } : {}).action, 'tenu', 'le novice privé près de F6 : publié, aucun levier');
});

test('leviers : J2-15 seule → Vigilance (durée ± 60 tics, au plus 4 pas) ; avec une autre ligne, les leviers de l\'autre', () => {
  const bas = V.prochainEssai([ess({}, ['j215'], { moyenne: 0.05, sansLampe: 0, cause: 'bas' })]);
  // (décision 88 a : la base à 720 ; avant, 660 et 540 autour de 600, quatre pas de 600 à 840)
  assert.equal(bas.levier, 'vigilance'); assert.deepEqual(bas.donnees, { ...BASE, dureeLampe: 780 });
  const haut = V.prochainEssai([ess({}, ['j215'], { moyenne: 0.2, sansLampe: 0, cause: 'haut' })]);
  assert.deepEqual(haut.donnees, { ...BASE, dureeLampe: 660 });
  const quatre = [720, 780, 840, 900, 960].map(d => ess({ dureeLampe: d }, ['j215'], { moyenne: 0.05, sansLampe: 0, cause: 'bas' }));
  assert.equal(V.prochainEssai(quatre).action, 'echec');
  // trop de graines sans lampe : la durée n'y peut rien → directeur
  assert.equal(V.prochainEssai([ess({}, ['j215'], { moyenne: 0.1, sansLampe: 5, cause: 'sansLampe' })]).action, 'directeur');
  assert.equal(V.prochainEssai([ess({}, ['j215', 'a'])]).levier, '1');
});

test('leviers : une ligne qu\'aucun levier ne couvre (variante du tic 5 400) → directeur ; projection au-delà de 40 heures-cœur → directeur', () => {
  assert.equal(V.prochainEssai([ess({}, ['avance5400'])]).action, 'directeur');
  assert.equal(V.prochainEssai([ess({}, ['a'])], { projection: 40.01 }).action, 'directeur');
  assert.equal(V.prochainEssai([ess({}, ['a'])], { projection: 40 }).action, 'essai');
  // la borne de 37 essais
  const h = Array.from({ length: 37 }, () => ess({}, ['a']));
  assert.equal(V.prochainEssai(h).action, 'directeur');
});

test('projection du Choix 59 : table du § 2.1 sans la vérification, essais joués, essai suivant, au coût mesuré', () => {
  assert.equal(V.TABLE_SANS_VERIFICATION, 31.82);
  assert.equal(V.projeter({ joues: [], prochain: 0.3 }), 32.12);
  assert.ok(Math.abs(V.projeter({ joues: [0.3, 0.4], prochain: 0.3 }) - 32.82) < 1e-9);
  // au coût mesuré : la table se met à l'échelle quand la partie mesurée coûte plus que le haut du cahier (10,8 s)
  assert.ok(Math.abs(V.projeter({ joues: [], prochain: 0.3, secondesPartie: 21.6 }) - (2 * 31.82 + 0.3)) < 1e-9);
  assert.equal(V.projeter({ joues: [], prochain: 0.3, secondesPartie: 5 }), 32.12, 'jamais en dessous de la table écrite');
  assert.equal(V.heuresEssai([{ secondes: 3600 }, { secondes: 1800 }]), 1.5);
});

test('décision 82 (c) : l\'outil refuse de projeter sur un essai dont le coût par partie dépasse le double de la médiane des essais d\'avant', () => {
  // essai 10 de l'échelle d'avant : 15,7 s par partie, contre 6 à 7 s aux essais 1 à 9 (charge d'autres calculs)
  assert.throws(() => V.projeter({ joues: [1, 1, 1], prochain: 1, secondesPartie: 15.7, secondesAvant: [6, 7, 6.5] }), /faussé/);
  assert.doesNotThrow(() => V.projeter({ joues: [1, 1, 1], prochain: 1, secondesPartie: 13, secondesAvant: [6, 7, 6.5] }), 'au double de la médiane (6,5 s), la projection a lieu');
  assert.doesNotThrow(() => V.projeter({ joues: [], prochain: 1, secondesPartie: 50, secondesAvant: [] }), 'premier essai : rien à comparer');
});

// --------------------------------------------------------------------------------------------- J2-26, score de lieu

test('score de lieu (§ 2.1) et J2-26, ligne Curiosité (décision 28 b) : 0 publié hors seuil ; entre 1 et 2, au plus 70 %, au moins 2 graines chacune', () => {
  assert.equal(V.scoreLieu({ ticGagne: 3600, avancement: 0.4 }), 1.5);
  assert.equal(V.scoreLieu({ ticGagne: null, avancement: 0.4 }), 0.4);
  // décision 77 (c) : un lieu non gagné reste sous 1, même à l'avancement 1 (goal() peut rendre 1 sans victoire)
  assert.equal(V.scoreLieu({ ticGagne: null, avancement: 1 }), 0.999);
  assert.equal(V.scoreLieu({ ticGagne: null, avancement: 0.9995 }), 0.999);
  const niches = gagnant => {
    const L = [];
    for (let g = 1; g <= 20; g++) for (const c of [0, 1, 2]) {
      const w = gagnant(g);
      L.push({ variante: `niche${c}`, graine: g, ticGagne: c === 0 ? null : c === w ? 4000 : 5000, avancement: 0.2, biomasse: 100 });
    }
    return L;
  };
  const a = V.nicheCuriosite(niches(g => (g <= 14 ? 1 : 2)));
  assert.equal(a.passe, true); assert.deepEqual([a.meilleur[1], a.meilleur[2]], [14, 6]);
  assert.equal(V.nicheCuriosite(niches(g => (g <= 15 ? 1 : 2))).passe, false, '15 sur 20 : plus de 70 %');
  assert.equal(V.nicheCuriosite(niches(g => (g <= 1 ? 2 : 1))).passe, false, 'une seule graine pour 2');
  // la valeur 0 meilleure partout ne compte pas
  const z = niches(g => (g <= 10 ? 1 : 2)).map(l => (l.variante === 'niche0' ? { ...l, ticGagne: 100 } : l));
  const vz = V.nicheCuriosite(z);
  assert.equal(vz.passe, true); assert.ok(vz.moyennes[0] > vz.moyennes[1]);
  // égalité de score : la biomasse départage ; égalité persistante : aucune
  const e = niches(() => 1).map(l => (l.variante !== 'niche0' ? { ...l, ticGagne: 4000, biomasse: l.variante === 'niche2' && l.graine <= 6 ? 120 : 100 } : l));
  const ve = V.nicheCuriosite(e);
  assert.deepEqual([ve.meilleur[1], ve.meilleur[2], ve.egalites], [0, 6, 14]);
  assert.throws(() => V.nicheCuriosite(niches(() => 1).slice(3)), RangeError);
});

// ------------------------------------------------------------------------------------------------- parties jouées

test('partie jouée : le Scripté complet de l\'outil joue la partie du Scripté seul (aucun état neuf), déterministe, matière à 1e-12', () => {
  const a = V.jouerLampe({ graine: 1, variante: 'complet', duree: 600 });
  const b = V.jouerLampe({ graine: 1, variante: 'complet', duree: 600 });
  const { secondes: s1, ...ra } = a, { secondes: s2, ...rb } = b;
  assert.deepEqual(ra, rb); assert.ok(s1 >= 0 && s2 >= 0);
  const seul = jouerScripte('lampe', { graine: 1, duree: 600 });
  assert.equal(a.empreinteFin, empreintePartie(seul.P));
  assert.equal(a.tics, 600); assert.equal(a.variante, 'complet'); assert.equal(a.graine, 1);
  assert.ok(a.matiere.ecartMax <= 1e-12, `matière ${a.matiere.ecartMax}`);
  assert.ok(Number.isFinite(a.f6.distMin) && a.f6.distMin > 0);
  assert.ok(a.exploratrices && 'distMin' in a.exploratrices);
  assert.deepEqual(a.donnees, BASE);
  // le Scripté forcé à 0 règle la Curiosité à 0 au tic 0
  const f = V.jouerLampe({ graine: 1, variante: 'force0', duree: 300 });
  assert.equal(f.curiositeFin, 0);
  assert.equal(a.curiositeFin, 1);
  assert.throws(() => V.jouerLampe({ graine: 1, variante: 'autre', duree: 10 }), RangeError);
  // décision 88 (b) : le Scripté sans parade (J2-15)
  assert.deepEqual(V.VARIANTES.sansParade, { automate: 'scripte', options: { parade: false } });
  // décision 89 (b) : la ruée, droit à F3 dès le départ et sans parade
  assert.deepEqual(V.VARIANTES.ruee, { automate: 'scripte', options: { avance: 0, parade: false } });
  assert.throws(() => V.jouerLampe({ graine: 0, variante: 'complet', duree: 10 }), RangeError);
});

test('partie jouée : le novice privé (horizon 1, Curiosité forcée à 0) et l\'expert des niches jouent la partie de l\'expert seul', () => {
  for (const [variante, horizon, curiosite] of [['prive', 1, 0], ['niche2', 10, 2]]) {
    const a = V.jouerLampe({ graine: 2, variante, duree: 600 });
    const P = creerPartie(lampe(), { graine: 2, reglagesForces: { curiosite } }), X = creerExpert(1, { horizon });
    for (let t = 0; t < 600; t++) { avancerPartie(P, 1); X.jouer(P); }
    assert.equal(a.empreinteFin, empreintePartie(P), variante);
    assert.equal(a.curiositeFin, curiosite, variante);
    assert.equal(mondeDe(P).organismes[1].etat.curiosite, curiosite);
    assert.ok(a.matiere.ecartMax <= 1e-12);
  }
});

test('partie jouée : les données d\'un essai entrent dans la partie (richesse de F1, place de F6) ; la base rejoue lampe.json', () => {
  const a = V.jouerLampe({ graine: 3, variante: 'complet', duree: 200 });
  const P = creerPartie(lampe(), { graine: 3 }); avancerPartie(P, 1);
  const d = V.donneesEssai(lampe(), { ...BASE, richesse10: 9, place: [6, 45] });
  const Q = creerPartie(d, { graine: 3 }), m = mondeDe(Q);
  assert.equal(m.richesse[0][40 * m.L + 40], 0.9, 'F1 à la richesse 0,9');
  assert.equal(m.gisement[45 * m.L + 6], 7, 'F6 (numéro 7 du monde) en (6, 45)');
  assert.equal(m.gisement[43 * m.L + 10], 0);
  const b = V.jouerLampe({ graine: 3, variante: 'complet', duree: 200, donnees: { ...BASE, richesse10: 9, place: [6, 45] } });
  assert.notEqual(a.empreinteFin, b.empreinteFin);
  assert.deepEqual(b.donnees, { ...BASE, richesse10: 9, place: [6, 45] });
  void P;
});

test('J2-15 : branche restaurée au tic d\'application, sans intervention, même journal ; mêmes cumuls au départ, la lampe coûte', () => {
  // la lampe tôt : vigilanceDepart 12 (annonce à la fin de la ronde 1, lampe à la fin de la ronde 2) ; fenêtre réduite
  const l = { ...lampe(), vigilanceDepart: 12 };
  // refondé (décision 89 b) : avant, la partie mesurée était celle du Scripté complet (« variante: 'complet' ») ; avec la lampe
  // qui brûle F3, sa parade le tient hors du disque et la lampe ne lui coûte aucun tissu dans la fenêtre : la propriété
  // « la lampe coûte » se lit sur la ruée (sur F3 quand la lampe tombe), la branche du complet est vérifiée plus bas
  const r = V.jouerLampe({ graine: 1, variante: 'ruee', lieu: l, duree: 3800, fenetre: 120 });
  const j = r.j215;
  assert.ok(j !== null, 'une lampe');
  assert.equal(j.fenetre, 120);
  assert.ok(r.lampe.interventions.length >= 1 && r.lampe.interventions[0].tic === j.tEffet, JSON.stringify(r.lampe));
  assert.ok(r.lampe.annonces.length >= 1 && r.lampe.annonces[0] < j.tEffet);
  assert.ok(r.tics >= j.tEffet + 120, `la partie va jusqu'au bout de la fenêtre (${r.tics})`);
  for (const k of ['pertes', 'recycle', 'extrait']) assert.equal(j.depart.avec[k], j.depart.sans[k], `${k} au départ`);
  const dPR = (j.fin.avec.pertes + j.fin.avec.recycle - j.depart.avec.pertes - j.depart.avec.recycle)
    - (j.fin.sans.pertes + j.fin.sans.recycle - j.depart.sans.pertes - j.depart.sans.recycle);
  const Rs = j.fin.sans.extrait - j.depart.sans.extrait, Ra = j.fin.avec.extrait - j.depart.avec.extrait;
  assert.ok(dPR > 0, `la lampe coûte du tissu : ${dPR}`);
  assert.ok(Math.abs(j.surcout - dPR) < 1e-9); assert.ok(Math.abs(j.revenuPerdu - (Rs - Ra)) < 1e-9);
  assert.ok(Math.abs(j.cout - (dPR + Rs - Ra) / Rs) < 1e-12);
  assert.ok(j.sans.matiere.ecartMax <= 1e-12);
  // la branche est déterministe
  const r2 = V.jouerLampe({ graine: 1, variante: 'ruee', lieu: l, duree: 3800, fenetre: 120 });
  assert.deepEqual(r2.j215, r.j215);
  // décision 88 (b) : la branche est jouée pour le Scripté complet et le Scripté sans parade (et la ruée, décision 89 b)
  for (const variante of ['complet', 'sansParade']) {
    const s = V.jouerLampe({ graine: 1, variante, lieu: l, duree: 3800, fenetre: 120 });
    assert.ok(s.j215 !== null && s.j215.fenetre === 120 && s.tics >= s.j215.tEffet + 120, JSON.stringify(s.j215));
  }
});

// Refondé à la décision 83 (a, b) : l'ancienne forme jouait la graine 9 (« graine: 9, variante: 'complet', duree: 4400 ») ;
// avec l'étape 4 et l'étape 2 du Scripté corrigées, la graine 9 ne tient plus F6 avant 4 400 ; sur les graines 1 à 20, la
// graine 6 est la seule qui le tienne (révélé à 3 186, tenu à 4 399). La propriété vérifiée ne change pas.
// Refondé de nouveau à la décision 84 (a) : la forme d'avant jouait les données du dépôt (« V.jouerLampe({ graine: 6, variante:
// 'complet', duree: 4400 }) ») ; avec F3 en (57, 80), le Scripté complet ne tient F6 sur aucune des graines 1 à 20. La
// propriété est celle de l'outil, non des données : l'essai joue la graine 6 sur les données d'avant, F3 en (57, 100).
// Refondé de nouveau à la décision 88 (b) : la forme d'avant (« l.gisements[3].y = 100 » seul) ne tient plus F6 avant 4 400 :
// l'étape 4 se joue désormais à la première annonce de lampe (tic 1 799) et le Scripté part vers F3. L'essai retire la
// lampe de la partie (vigilanceDepart 0 : aucune annonce avant 4 400), le Scripté joue alors comme avant (F6 révélé à
// 3 186, tenu à 4 399).
// Refondé de nouveau à la décision 63 (a) du J3 : la forme d'avant (« V.jouerLampe({ graine: 6, variante: 'complet', duree:
// 4400, lieu: l }) ») jouait F6 à la place de départ, alors (10, 43) ; elle est désormais (46, 64), où le Scripté ne le
// tient pas avant 4 400. L'essai joue F6 à la place du J2 (V.PLACE_J2, donnees.place) : révélé à 3 024 par une
// exploratrice élue à 13,8 cellules (décision 63 b), tenu à 4 399. La propriété vérifiée ne change pas.
// Refondé de nouveau par S1-1a (décision 151) : la forme d'avant (« const l = V.lieuLampe() ») joue désormais La lampe sous
// les données de S1 (service relatif, usure, 3 jetons), où le Scripté ne tient pas F6 avant 4 400 (« F6 tenu (-1) »).
// L'essai joue la même partie sur les données d'avant S1 (sansS1). La propriété vérifiée, celle de l'outil, ne change pas.
test('partie jouée : F6 révélé au joueur au tic de son gisementRevele (numéro 6 du lieu), avant d\'être tenu (graine 6, F3 en (57, 100), sans lampe)', () => {
  const l = sansS1(V.lieuLampe()); l.gisements[3].y = 100; l.vigilanceDepart = 0;
  const a = V.jouerLampe({ graine: 6, variante: 'complet', duree: 4400, lieu: l, donnees: { ...V.DONNEES_BASE, place: [...V.PLACE_J2] } });
  assert.ok(a.f6.ticTenu >= 0, `F6 tenu (${a.f6.ticTenu})`);
  assert.ok(a.f6.ticRevele >= 0 && a.f6.ticRevele <= a.f6.ticTenu, `révélé (${a.f6.ticRevele}) avant d'être tenu (${a.f6.ticTenu})`);
  assert.ok(a.exploratrices.auReveil === null || a.exploratrices.auReveil.tic === a.f6.ticRevele);
});
