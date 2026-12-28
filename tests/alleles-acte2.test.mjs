// J3-40 Génome et lot de l'acte II (cahier du J3, partie 3 § 2.1, § 2.2, § 2.10 ; lot E1). Cinq points :
//   1. ALLELES a 21 entrées et GREFFES en a 3 ; dansLot est faux pour Myéline, Réflexe médullaire et Sporulation aisée ;
//   2. pour chaque allèle neuf (et chaque greffe), jeuGenome change exactement les places de son tableau, et jeuSauvage
//      rend les valeurs sauvages du tableau du § 2.2 ;
//   3. chaque règle propre agit sur sa scène ;
//   4. matière exacte par k sur chaque scène ;
//   5. déterminisme.
// Ce fichier porte d'abord les points 1 et 2 et l'état qui les porte (org.greffes, jeux relus d'un état d'avant le J3) ;
// les règles propres suivent, dans l'ordre du § 2.2.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LOCUS, L_PLASTICITE, L_RYTHME, L_LARGEUR, L_PAROI, L_METABOLISME, L_MEMOIRE, L_CONDUCTION, L_REPRODUCTION } from '../src/logique/evolution/genome.js';
import {
  ALLELES, LOT_PREMIERE_PIOCHE, PC, PC_TAILLE, SAUVAGE, jeuSauvage, jeuGenome, allele, dansLot, dansPremierePioche,
} from '../src/logique/evolution/alleles.js';
import { GREFFES, GREFFE_MAX, EXCLUSIONS, greffe, exclue } from '../src/logique/evolution/greffes.js';
import { SCALAIRES, RENDRE } from '../src/logique/parametres.js';
import { POUSSEE } from '../src/logique/poussee.js';
import { sceneDisqueNourri } from '../src/logique/scenes.js';
import { empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';

// Le tableau des places neuves du § 2.2, recopié du cahier : (place, valeur sauvage). Les 16 places du J2 gardent leur
// rang ; les neuves suivent dans l'ordre du tableau (evitementMucus prend deux places : étrangères, siennes).
const PLACES_J2 = [
  ['mu', 1.25], ['Qh', 9], ['periode', 60], ['coutPompe', 1], ['largeur0', 0.5], ['largeur1', 2], ['inertie', 2], ['rayons', 5],
  ['bloc', 16], ['coutExploration', 1], ['entretien', 0.01], ['extraction', 0.3], ['entretienVeine', 1], ['richesseDetritus', 1],
  ['floconsFrais', 1], ['arythmie', 0],
];
const PLACES_NEUVES = [
  ['paroi', 1], ['tissuS', 1.5], ['mucus', 1], ['evitementMucusEtr', 0], ['evitementMucusSien', 0], ['facteurLampe', 4],
  ['vigilanceRonde', 0], ['gainPhoto', 0], ['entretienSombre', 1], ['oubli', 150], ['tissuAncien', 0.6], ['horloge', 0],
  ['habGain', 0.1], ['habPerte', 0.02], ['quorum', 0], ['glyphesFusion', 3], ['masseTolerance', 0.4], ['recyclage', 0.8],
  ['faimDelie', 1], ['greffeArbo', 0], ['greffeTresor', 0], ['greffeSymbiose', 0], ['plafondTresor', 1], ['poussee', 40],
  ['morsure', 1],
];

// Les allèles neufs du § 2.1 et ce qu'ils changent (§ 2.2), recopiés du cahier
const NEUFS = [
  ['Chitineuse', L_PAROI, 1, { paroi: 1.5, tissuS: 1.8 }],
  ['Mucilage', L_PAROI, 2, { mucus: 3, evitementMucusEtr: -4, evitementMucusSien: -2 }],
  ['Pigmentée', L_PAROI, 3, { facteurLampe: 2.5, vigilanceRonde: 1 }],
  ['Phototrophe', L_METABOLISME, 3, { gainPhoto: 0.006, entretienSombre: 1.4 }],
  ['Empreintes longues', L_MEMOIRE, 1, { oubli: 450, tissuAncien: 0.8 }],
  ['Horloge interne', L_MEMOIRE, 2, { horloge: 1 }],
  ['Accoutumance vive', L_MEMOIRE, 3, { habGain: 0.1 * 10 / 3, habPerte: 0.02 * 3 }],
  ['Quorum', L_CONDUCTION, 3, { quorum: 1 }],
  ['Anastomose', L_REPRODUCTION, 1, { glyphesFusion: 2, masseTolerance: 0.2 }],
  ['Autotomie', L_REPRODUCTION, 3, { recyclage: 0.95, faimDelie: 2 }],
];
// Les greffes de l'acte II (§ 2.1) : numéro, nom, souche (NOMS_SOUCHES : 2 Azur, 3 Carmin, 4 Lichen), places
const GREFFES_ACTE2 = [
  [1, 'Arborescence', 2, { greffeArbo: 1, entretienVeine: 0.85 }],
  [2, 'Trésor gonflé', 3, { greffeTresor: 1, plafondTresor: 1.5, poussee: 60 }],
  [3, 'Symbiose', 4, { greffeSymbiose: 1, morsure: 0.5 }],
];

const jeuDe = (genome, greffes) => jeuGenome(genome, new Float64Array(PC_TAILLE), greffes);
const genomeAvec = (l, a) => { const g = new Uint8Array(LOCUS); g[l] = a; return g; };
// les places où deux jeux diffèrent, par nom
function placesChangees(j, ref) {
  const noms = Object.keys(PC), out = {};
  for (const nom of noms) if (j[PC[nom]] !== ref[PC[nom]]) out[nom] = j[PC[nom]];
  return out;
}

test('J3-40 (1) : ALLELES a 21 entrées, GREFFES 3 ; Myéline, Réflexe médullaire et Sporulation aisée hors du lot', () => {
  assert.equal(ALLELES.length, 21);
  assert.equal(GREFFES.length, 3);
  // les 11 du J2 gardent leur rang et leur acte, les 10 neufs sont de l'acte II
  assert.equal(LOT_PREMIERE_PIOCHE.length, 11);
  assert.deepEqual(LOT_PREMIERE_PIOCHE.map(a => a.nom), ['Maillée', 'Fidèle', 'Tranchante', 'Tachycarde', 'Bradycarde', 'Arythmie',
    'Filamenteuse', 'Nappe', 'Éclaireuse', 'Fermentation', 'Charognard']);
  for (const a of LOT_PREMIERE_PIOCHE) { assert.equal(a.acte, 1, a.nom); assert.ok(dansPremierePioche(a.locus, a.allele)); }
  for (const [nom, l, a] of NEUFS) {
    const x = allele(l, a);
    assert.ok(x !== null, `${nom} (${l}, ${a}) dans le lot`);
    assert.equal(x.nom, nom); assert.equal(x.acte, 2, nom);
    assert.ok(dansLot(l, a)); assert.ok(!dansPremierePioche(l, a), `${nom} hors de la première pioche (elle reste celle du J2)`);
  }
  // rangés par (locus, allèle), sans doublon
  const cles = ALLELES.map(a => 4 * a.locus + a.allele);
  assert.deepEqual(cles, [...cles].sort((x, y) => x - y));
  assert.equal(new Set(cles).size, 21);
  // D-1 : Charognard reste Métabolisme 2, le Phototrophe prend le 3
  assert.equal(allele(L_METABOLISME, 2).nom, 'Charognard'); assert.equal(allele(L_METABOLISME, 3).nom, 'Phototrophe');
  // D-2 : Myéline (6, 1), Réflexe médullaire (6, 2) et Sporulation aisée (7, 2) au J4
  assert.ok(!dansLot(L_CONDUCTION, 1) && !dansLot(L_CONDUCTION, 2) && !dansLot(L_REPRODUCTION, 2));
  for (let l = 0; l < LOCUS; l++) assert.ok(!dansLot(l, 0), 'le sauvage n\'est pas une carte');
  // les greffes : numéro, nom, souche, acte II ; les numéros 4 à 7 sont réservés (J4, J5)
  assert.equal(GREFFE_MAX, 7);
  assert.deepEqual(GREFFES.map(g => [g.numero, g.nom, g.souche, g.acte]), GREFFES_ACTE2.map(([n, nom, s]) => [n, nom, s, 2]));
  for (const [n, nom] of GREFFES_ACTE2) assert.equal(greffe(n).nom, nom);
  for (let n = 4; n <= 7; n++) assert.equal(greffe(n), null, `greffe ${n} réservée`);
  assert.equal(greffe(0), null);
});

test('J3-40 (2) : jeuSauvage rend les valeurs sauvages du § 2.2, une place par grandeur', () => {
  const toutes = [...PLACES_J2, ...PLACES_NEUVES];
  assert.equal(PC_TAILLE, toutes.length, `${toutes.length} places (16 du J2, ${PLACES_NEUVES.length} neuves)`);
  assert.deepEqual(Object.keys(PC), toutes.map(([n]) => n), 'les places, dans l\'ordre');
  toutes.forEach(([nom], k) => assert.equal(PC[nom], k, nom));
  const j = jeuSauvage(new Float64Array(PC_TAILLE));
  for (const [nom, v] of toutes) assert.equal(j[PC[nom]], v, `sauvage ${nom}`);
  assert.deepEqual([...SAUVAGE], toutes.map(([, v]) => v));
  // les valeurs sauvages sont celles des règles qui les lisent aujourd'hui
  assert.equal(SAUVAGE[PC.oubli], SCALAIRES.tauOubli[0], 'oubli : tauOubli');
  assert.equal(SAUVAGE[PC.tissuAncien], SCALAIRES.pEmpreinte[0], 'tissu ancien : pEmpreinte');
  assert.equal(SAUVAGE[PC.recyclage], RENDRE.recyclage, 'recyclage : rendu du Rétracter');
  assert.equal(SAUVAGE[PC.poussee], POUSSEE.quantite, 'Poussée : 40 S');
  // le génome sauvage sans greffe donne le jeu sauvage
  assert.deepEqual([...jeuDe(new Uint8Array(LOCUS))], [...j]);
  assert.deepEqual([...jeuDe(new Uint8Array(LOCUS), new Uint8Array(2))], [...j]);
});

test('J3-40 (2) : chaque allèle neuf change exactement les places de son tableau', () => {
  const sauvage = jeuSauvage(new Float64Array(PC_TAILLE));
  for (const [nom, l, a, valeurs] of NEUFS) {
    const changees = placesChangees(jeuDe(genomeAvec(l, a)), sauvage);
    assert.deepEqual(changees, valeurs, nom);
  }
  // les 11 du J2 ne touchent aucune place neuve
  for (const a of LOT_PREMIERE_PIOCHE) {
    const changees = placesChangees(jeuDe(genomeAvec(a.locus, a.allele)), sauvage);
    for (const [nom] of PLACES_NEUVES) assert.ok(!(nom in changees), `${a.nom} touche ${nom}`);
  }
});

test('J3-40 (2) : chaque greffe change exactement ses places ; une greffe portée est un jeu, comme un allèle', () => {
  const sauvage = jeuSauvage(new Float64Array(PC_TAILLE)), g0 = new Uint8Array(LOCUS);
  for (const [n, nom, , valeurs] of GREFFES_ACTE2) {
    assert.deepEqual(placesChangees(jeuDe(g0, Uint8Array.of(n, 0)), sauvage), valeurs, `${nom} en case 0`);
    assert.deepEqual(placesChangees(jeuDe(g0, Uint8Array.of(0, n)), sauvage), valeurs, `${nom} en case 1`);
  }
  // Arborescence sous l'Arythmie, qu'elle n'exclut pas : les deux facteurs se multiplient (0,9775)
  const arythmie = genomeAvec(L_RYTHME, 3), j = jeuDe(arythmie, Uint8Array.of(1, 0));
  assert.equal(j[PC.entretienVeine], 1.15 * 0.85);
  assert.equal(jeuDe(arythmie)[PC.entretienVeine], 1.15);
  // deux greffes : les places des deux
  const j2 = jeuDe(g0, Uint8Array.of(2, 3));
  assert.deepEqual(placesChangees(j2, sauvage), { ...GREFFES_ACTE2[1][3], ...GREFFES_ACTE2[2][3] });
  // une case vide ou un numéro sans greffe (4 à 7 au J3) ne change rien
  assert.deepEqual([...jeuDe(g0, Uint8Array.of(0, 5))], [...sauvage]);
  // Phototrophe sous la Pigmentée : le gain est divisé par 2 (§ 2.2)
  const pp = new Uint8Array(LOCUS); pp[L_PAROI] = 3; pp[L_METABOLISME] = 3;
  assert.equal(jeuDe(pp)[PC.gainPhoto], 0.006 / 2);
  assert.equal(jeuDe(pp)[PC.facteurLampe], 2.5);
});

test('greffes : la table d\'exclusion du § 2.4 (Arborescence, Symbiose ; Trésor gonflé exclu avec rien), lue dans les deux sens', () => {
  assert.deepEqual(EXCLUSIONS[1], { alleles: [[L_PLASTICITE, 1], [L_PLASTICITE, 2], [L_PLASTICITE, 3]], greffes: [7] });
  assert.deepEqual(EXCLUSIONS[2], { alleles: [], greffes: [] });
  assert.deepEqual(EXCLUSIONS[3], { alleles: [[L_METABOLISME, 3]], greffes: [] });
  const org = (genome, greffes = [0, 0]) => ({ genome: Uint8Array.from(genome), greffes: Uint8Array.from(greffes) });
  const g = new Array(LOCUS).fill(0);
  // une greffe exclue par le génome porté
  for (let a = 1; a <= 3; a++) { const x = [...g]; x[L_PLASTICITE] = a; assert.ok(exclue(org(x), { greffe: 1 }), `Arborescence sous Plasticité ${a}`); }
  const photo = [...g]; photo[L_METABOLISME] = 3;
  assert.ok(exclue(org(photo), { greffe: 3 }), 'Symbiose sous Phototrophe');
  assert.ok(!exclue(org(photo), { greffe: 2 }), 'Trésor gonflé : rien ne l\'exclut');
  assert.ok(!exclue(org(g), { greffe: 1 }) && !exclue(org(g), { greffe: 3 }));
  // un allèle exclu par une greffe portée (l'autre sens)
  assert.ok(exclue(org(g, [3, 0]), { locus: L_METABOLISME, allele: 3 }), 'Phototrophe sous Symbiose');
  assert.ok(exclue(org(g, [0, 1]), { locus: L_PLASTICITE, allele: 2 }), 'Plasticité sous Arborescence');
  assert.ok(!exclue(org(g, [0, 1]), { locus: L_PLASTICITE, allele: 0 }), 'le retour au sauvage n\'est jamais exclu');
  assert.ok(!exclue(org(g, [1, 0]), { locus: L_RYTHME, allele: 3 }), 'Arythmie sous Arborescence : permise');
  // la greffe 7 (Canalisation, J5) : la ligne joue dans les deux sens même sans carte au J3
  assert.ok(exclue(org(g, [7, 0]), { greffe: 1 }));
  assert.ok(exclue(org(g, [1, 0]), { greffe: 7 }));
  // l'allèle porté au même locus que la carte ne compte pas (exprimer Fidèle sous Maillée remplace Maillée)
  const m = [...g]; m[L_PLASTICITE] = 1;
  assert.ok(!exclue(org(m), { locus: L_PLASTICITE, allele: 2 }));
});

test('état : org.greffes (Uint8 × 2, déclaré), neutre dans l\'empreinte, porté par l\'instantané', () => {
  const { monde: m, org } = sceneDisqueNourri({ cellules: 60 });
  assert.ok(org.greffes instanceof Uint8Array && org.greffes.length === 2);
  assert.deepEqual([...org.greffes], [0, 0]);
  const e0 = empreinteMonde(m), s = instantane(m);
  org.greffes[1] = 2;
  assert.notEqual(empreinteMonde(m), e0, 'une greffe portée entre dans l\'empreinte');
  restaurer(m, s);
  assert.deepEqual([...org.greffes], [0, 0]);
  assert.equal(empreinteMonde(m), e0);
  org.greffes[0] = 3; const s2 = instantane(m); org.greffes[0] = 0; restaurer(m, s2);
  assert.equal(org.greffes[0], 3);
});

test('état : un jeu exprimé d\'avant le J3 (16 places) se relit au jeu entier, les places neuves au sauvage', () => {
  const { monde: m, org } = sceneDisqueNourri({ cellules: 60 });
  const s = instantane(m);
  const vieux = Array.from(SAUVAGE).slice(0, 16); vieux[0] = 0.75;   // Maillée, écrite par une sauvegarde du J2
  s.organismes[0].etatJ2.parametresExprimes = [vieux];
  restaurer(m, s);
  const L = org.etatJ2.parametresExprimes;
  assert.equal(L.length, 1); assert.equal(L[0].length, PC_TAILLE);
  assert.equal(L[0][0], 0.75);
  for (let c = 16; c < PC_TAILLE; c++) assert.equal(L[0][c], SAUVAGE[c], `place ${c}`);
});

// ---------------------------------------------------------------- J3-40 (3), (4), (5) : les règles propres
//
// Horloge interne (§ 2.2) : chocs[type] {t1, t2} pour lampe, sel, vapeur, chasse, jet et coupe étrangère. Au 2e choc d'un
// type, horloge = {type, t1, t2, prevu = t2 + (t2 − t1), manques 0, zone}. À prevu − 60, les cellules de la zone gèlent
// leurs pointes et divisent mC par 2 pendant 120 tics, même si le choc est annulé. Un choc à ± 60 tics de prevu remet
// manques à 0 et devient t2. Sans lui, à prevu + 60, manques += 1 et prevu += t2 − t1 ; à 2 manques, l'horloge s'efface.
// Mutation nommée du lot E1 (partie 3 § 6.1) : « Horloge interne qui ne gèle pas si le choc est annulé ».
import * as RP from '../src/logique/evolution/regles-propres.js';
import { avancer, matiere } from '../src/logique/monde.js';
import { reference } from './aides.mjs';
import { creerJoueurPrototype } from '../src/logique/scenes.js';

// la scène de référence (joueur scripté) ; `horloge` : l'organisme porte Horloge interne (Mémoire 2)
function sceneHorloge(graine = 7, horloge = true) {
  const s = reference({ graine });
  if (horloge) s.org.genome[L_MEMOIRE] = 2;
  return s;
}
const pas = s => { s.joueur.tic(); avancer(s.monde); };
// les cellules de l'organisme dans le rectangle [x0, x1] × [y0, y1]
function dansZone(monde, org, z) {
  const t = [];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a], x = i % monde.L, y = (i / monde.L) | 0; if (x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]) t.push(i); }
  return t;
}

test('J3-40 (3) Horloge interne : la zone gèle à prevu − 60, pointes gelées et mC divisée par 2, même si le choc est annulé', () => {
  // trois mondes jumeaux : A (zone : un amas de tissu sans pointe, loin du front), Z (zone : toute la maille), B (aucun
  // choc) ; chocs de lampe aux tics 1 800 et 2 400 : prevu = 3 000, gel de 2 940 à 3 059
  const A = sceneHorloge(), Z = sceneHorloge(), B = sceneHorloge();
  const tous = [A, Z, B], ZI = [39, 65, 41, 67], ZT = [0, 0, 119, 89];
  const depart = tous.map(s => matiere(s.monde, 0));
  let pire = 0;
  const jouer = n => { for (let t = 0; t < n; t++) { for (const s of tous) pas(s); tous.forEach((s, k) => { const e = Math.abs(matiere(s.monde, 0) - depart[k]) / depart[k]; if (e > pire) pire = e; }); } };
  jouer(1800);
  RP.chocSubi(A.monde, 1, RP.CHOCS.lampe, ...ZI); RP.chocSubi(Z.monde, 1, RP.CHOCS.lampe, ...ZT);
  const H = s => s.org.etatJ2.horloge;
  assert.equal(H(A).type, -1, 'un seul choc : pas d\'horloge');
  jouer(600);
  RP.chocSubi(A.monde, 1, RP.CHOCS.lampe, ...ZI); RP.chocSubi(Z.monde, 1, RP.CHOCS.lampe, ...ZT);
  assert.deepEqual([H(A).type, H(A).t1, H(A).t2, H(A).prevu, H(A).manques], [RP.CHOCS.lampe, 1800, 2400, 3000, 0]);
  assert.deepEqual([H(A).x0, H(A).y0, H(A).x1, H(A).y1], ZI);
  // jusqu'au tic 2 939 inclus, aucun gel : les trois corps sont les mêmes (le choc n'est que de l'état)
  jouer(2940 - A.monde.tic);
  assert.equal(A.monde.tic, 2940);
  assert.deepEqual([...A.monde.m], [...B.monde.m], 'A et B jumeaux avant le gel');
  assert.deepEqual([...Z.monde.cible], [...B.monde.cible], 'Z et B jumeaux avant le gel');
  // le tic 2 940 = prevu − 60 : le gel commence, sans troisième choc (annulé)
  jouer(1);
  assert.equal(RP.horlogeGele(A.monde, A.org), 1, 'gel au tic prevu − 60');
  const zi = dansZone(A.monde, A.org, ZI);
  assert.ok(zi.length >= 6, `${zi.length} cellules dans l'amas`);
  assert.ok(zi.every(i => B.monde.front[i] === 0), 'amas sans pointe chez le jumeau (le transport est le même)');
  for (let i = 0; i < A.monde.N; i++) {
    const dedans = zi.includes(i);
    assert.equal(A.monde.cible[i], dedans ? 0.5 * B.monde.cible[i] : B.monde.cible[i], `cellule ${i} (${dedans ? 'zone' : 'hors zone'})`);
  }
  assert.ok(zi.some(i => B.monde.cible[i] > 0));
  // pointes gelées : aucune pointe dans Z pendant les 120 tics, alors que le jumeau en a
  let pointesB = 0;
  for (let t = 0; t < 119; t++) {
    for (let a = 0; a < Z.org.n; a++) assert.equal(Z.monde.front[Z.org.liste[a]], 0, `tic ${Z.monde.tic} : pointe dans la zone gelée`);
    for (let a = 0; a < B.org.n; a++) pointesB += B.monde.front[B.org.liste[a]];
    // (contre-épreuve d'E1, m1) le tic 3 059 est le dernier gelé
    if (Z.monde.tic === 3059) assert.equal(RP.horlogeGele(Z.monde, Z.org), 1, 'le tic 3 059 est encore gelé');
    jouer(1);
  }
  assert.ok(pointesB > 0, 'le jumeau a des pointes');
  assert.equal(Z.monde.tic, 3060);
  // (contre-épreuve d'E1, m1) le gel dure 120 tics, ni 119 ni 121 : le tic 3 059 joué est gelé, le tic 3 060 ne l'est plus,
  // et les pointes reviennent dès ce premier tic dégelé
  for (let a = 0; a < Z.org.n; a++) assert.equal(Z.monde.front[Z.org.liste[a]], 0, 'tic 3 059 : pointe dans la zone gelée');
  assert.equal(RP.horlogeGele(Z.monde, Z.org), 0, 'le tic 3 060 est dégelé');
  // le tic 3 060 (prevu + 60), sans choc : un manque, prevu avance d'une période ; le gel de 120 tics (2 940 à 3 059) est fini
  assert.equal(H(A).manques, 0, 'pas de manque avant le tic prevu + 60');
  jouer(1);
  assert.deepEqual([H(A).manques, H(A).prevu], [1, 3600]);
  assert.equal(RP.horlogeGele(Z.monde, Z.org), 0, 'gel fini après 120 tics');
  let pointes3060 = 0; for (let a = 0; a < Z.org.n; a++) pointes3060 += Z.monde.front[Z.org.liste[a]];
  assert.ok(pointes3060 > 0, 'tic 3 060, le premier dégelé : des pointes dans Z');
  let pointesZ = 0; for (let t = 0; t < 40; t++) { jouer(1); for (let a = 0; a < Z.org.n; a++) pointesZ += Z.monde.front[Z.org.liste[a]]; }
  assert.ok(pointesZ > 0, 'les pointes reviennent après le gel');
  // second gel à 3 540, puis au tic 3 660 le second manque efface l'horloge
  jouer(3540 - A.monde.tic); jouer(1);
  assert.equal(RP.horlogeGele(A.monde, A.org), 1, 'second gel à prevu − 60');
  jouer(3661 - A.monde.tic);
  assert.equal(H(A).type, -1, 'à 2 manques, l\'horloge s\'efface');
  assert.equal(RP.horlogeGele(A.monde, A.org), 0);
  // J3-40 (4) : matière exacte à chaque tic (tolérance de J3-10)
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
});

test('J3-40 (3) Horloge interne : un choc à ± 60 tics de prevu remet manques à 0 et devient t2 ; sans l\'allèle, rien', () => {
  const { monde, org } = sceneDisqueNourri({ cellules: 60 }), H = () => org.etatJ2.horloge;
  const e0 = empreinteMonde(monde);
  // sans Horloge interne : le choc n'est pas compté, l'état reste à sa valeur de chargement
  monde.tic = 100; RP.chocSubi(monde, 1, RP.CHOCS.coupe, 1, 1, 5, 5);
  monde.tic = 200; RP.chocSubi(monde, 1, RP.CHOCS.coupe, 1, 1, 5, 5);
  assert.equal(H().type, -1); assert.ok(org.etatJ2.chocs.every(v => v === -1));
  monde.tic = 0; assert.equal(empreinteMonde(monde), e0, 'aucun état sans l\'allèle');
  org.genome[L_MEMOIRE] = 2;
  const a = (t, type = RP.CHOCS.coupe) => { for (; monde.tic < t; monde.tic++) RP.horlogeInterne(monde, 1); RP.chocSubi(monde, 1, type, 2, 2, 6, 6); };
  a(100); a(200);
  assert.deepEqual([H().t1, H().t2, H().prevu, H().manques], [100, 200, 300, 0]);
  // premier manque à 360 ; prevu passe à 400 ; un choc à 430 (± 60 de 400) : manques 0, t2 = 430, prevu = 430 + 30
  for (; monde.tic <= 360; monde.tic++) RP.horlogeInterne(monde, 1);
  assert.deepEqual([H().manques, H().prevu], [1, 400]);
  a(430);
  assert.deepEqual([H().t1, H().t2, H().prevu, H().manques], [200, 430, 660, 0]);
  // un choc d'un autre type au 2e choc pose son horloge (Choix : la dernière remplace)
  a(500, RP.CHOCS.lampe); assert.equal(H().type, RP.CHOCS.coupe, 'un seul choc de lampe');
  a(560, RP.CHOCS.lampe); assert.deepEqual([H().type, H().t1, H().t2, H().prevu], [RP.CHOCS.lampe, 500, 560, 620]);
  // deux chocs au même tic comptent pour un (sinon la période serait nulle)
  a(560, RP.CHOCS.lampe); assert.deepEqual([H().t1, H().t2], [500, 560]);
  // les chocs : t1, t2 par type, dans l'ordre lampe, sel, vapeur, chasse, jet, coupe
  assert.deepEqual(org.etatJ2.chocs, [500, 560, -1, -1, -1, -1, -1, -1, -1, -1, 200, 430]);
});

test('J3-40 (5) Horloge interne : même empreinte à 3 000 tics pour deux mondes de même graine, et l\'instantané pris pendant le gel redonne la même suite', () => {
  const jouerJusqua = (s, t) => { while (s.monde.tic < t) pas(s); };
  const partie = () => {
    const s = sceneHorloge(3);
    jouerJusqua(s, 200); RP.chocSubi(s.monde, 1, RP.CHOCS.lampe, 50, 35, 70, 55);
    jouerJusqua(s, 400); RP.chocSubi(s.monde, 1, RP.CHOCS.lampe, 50, 35, 70, 55);
    return s;
  };
  const A = partie(), B = partie();
  jouerJusqua(A, 560); jouerJusqua(B, 560);
  assert.equal(RP.horlogeGele(A.monde, A.org), 1, 'pendant le gel');
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  jouerJusqua(A, 3000); jouerJusqua(B, 3000);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'même graine, même empreinte à 3 000 tics');
  // l'instantané repris au milieu du gel, dans un monde neuf, continue la partie à l'identique jusqu'à 3 000 tics
  const C = reference({ graine: 99 });
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'état du tic 560');
  assert.equal(RP.horlogeGele(C.monde, C.monde.organismes[1]), 1, 'le gel est dans l\'instantané');
  const C2 = { monde: C.monde, joueur: creerJoueurPrototype(C.monde, C.monde.organismes[1]) };
  jouerJusqua(C2, 3000);
  assert.equal(empreinteMonde(C2.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
});

// ---------------------------------------------------------------- Horloge interne : les sources de chocs du jeu
//
// Contre-épreuve d'E1 (docs/v2/j3/contre-e1.md, D1) : les essais ci-dessus appellent chocSubi à la main ; ceux-ci passent
// par les trois appels du jeu (b6de0c5) : la chute de la lampe en octants (laborantin, observateur.js), la chute de la
// lampe qui brûle (bruler, observateur.js), la coupe ou l'entaille étrangère reçue (couperEtranger, coupe.js). Zones :
// les Choix de l'écart 4 de lot-e1.md (rectangle des cellules éclairées ; carré du disque ; segment élargi du rayon de
// coupe de la cible).
import { mondeDessin, coeur as coeurDessin, vivant } from './aides-structures.mjs';
import { configurerObservateur, effetsDates, accumuler, finDeRonde, facteurLampe } from '../src/logique/observateur.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';

const LAMPE_OCTANTS = Object.freeze({ type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { fu10: 40, duree: 600, octants: 2 } });
const CHOCS_VIDES = Array(2 * RP.CHOCS_N).fill(-1);
// un bloc de 480 cellules du joueur (lignes de 20 à partir de (20, 10)), cœur au centre (comme tests/observateur.test.mjs)
function blocLampe(horloge) {
  const d = mondeDessin({ L: 80, H: 60 });
  for (let a = 0; a < 480; a++) vivant(d, 20 + (a % 20), 10 + ((a / 20) | 0));
  coeurDessin(d, 30, 22);
  if (horloge) d.org.genome[L_MEMOIRE] = 2;
  return d;
}
// la fin de ronde du tic t (la lampe annoncée à t − 1 800 y tombe)
function finRondeAu(m, t) { m.tic = t; effetsDates(m); accumuler(m); finDeRonde(m); }
// le rectangle [x0, y0, x1, y1] des cellules de l'organisme sous la lampe (facteur 4) ; null si aucune
function rectangleEclaire(m, org) {
  let x0 = m.L, y0 = m.H, x1 = -1, y1 = -1;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; if (facteurLampe(m, i) !== 4) continue;
    const x = i % m.L, y = (i / m.L) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return x1 < 0 ? null : [x0, y0, x1, y1];
}
const zoneH = H => [H.x0, H.y0, H.x1, H.y1];

test('J3-40 (3) Horloge interne, source « lampe en octants » : un choc de lampe au tic de la chute ; à la 2e chute, l\'horloge sur le rectangle des cellules éclairées ; rien sans l\'allèle', () => {
  const d = blocLampe(true), m = d.monde, org = d.org, C = () => org.etatJ2.chocs, H = () => org.etatJ2.horloge;
  configurerObservateur(m, LAMPE_OCTANTS, { vigilanceDepart: 40, refLieu: 2000 });
  // tic 1 799 : la lampe est annoncée, rien ne tombe : aucun choc
  finRondeAu(m, 1799);
  assert.equal(m.etatJ2.observateur.niveau, 1, 'lampe annoncée');
  assert.deepEqual(C(), CHOCS_VIDES, 'l\'annonce n\'est pas un choc');
  // tic 3 599 : la lampe tombe (laborantin) : un choc de lampe noté au tic même
  finRondeAu(m, 3599);
  const z1 = rectangleEclaire(m, org);
  assert.ok(z1 !== null, 'des cellules éclairées');
  assert.deepEqual(C().slice(2 * RP.CHOCS.lampe, 2 * RP.CHOCS.lampe + 2), [-1, 3599], 'choc de lampe au tic 3 599');
  assert.deepEqual(C().filter((v, k) => k >> 1 !== RP.CHOCS.lampe), CHOCS_VIDES.slice(2), 'aucun autre type');
  assert.equal(H().type, -1, 'un seul choc : pas d\'horloge');
  // tic 5 399 : la seconde lampe tombe : l'horloge est posée, zone = rectangle des cellules éclairées par cette chute
  assert.equal(m.etatJ2.observateur.niveau, 1, 'seconde lampe annoncée');
  finRondeAu(m, 5399);
  const z2 = rectangleEclaire(m, org);
  assert.ok(z2 !== null);
  assert.deepEqual(C().slice(0, 2), [3599, 5399]);
  assert.deepEqual([H().type, H().t1, H().t2, H().prevu, H().manques], [RP.CHOCS.lampe, 3599, 5399, 7199, 0]);
  assert.deepEqual(zoneH(H()), z2, 'zone : le rectangle des cellules éclairées');
  // l'horloge gèle sa zone à prevu − 60 (étape du lieu)
  for (m.tic = 5400; m.tic <= 7139; m.tic++) RP.horlogeInterne(m, org.id);
  assert.equal(RP.horlogeGele(m, org), 1, 'gel au tic 7 139 = prevu − 60');
  assert.deepEqual([...RP.zoneGel(m, org)], z2);
  // sans l'allèle : les mêmes chutes ne notent rien
  const e = blocLampe(false), n = e.monde;
  configurerObservateur(n, LAMPE_OCTANTS, { vigilanceDepart: 40, refLieu: 2000 });
  for (const t of [1799, 3599, 5399]) finRondeAu(n, t);
  assert.ok(rectangleEclaire(n, e.org) !== null, 'la lampe est tombée');
  assert.deepEqual(e.org.etatJ2.chocs, CHOCS_VIDES, 'sans l\'allèle, aucun choc');
  assert.equal(e.org.etatJ2.horloge.type, -1);
  // sansIntervention (option d'essai de J2-15) : la lampe ne tombe pas, aucun choc
  const s = blocLampe(true), p = s.monde;
  configurerObservateur(p, LAMPE_OCTANTS, { vigilanceDepart: 40, refLieu: 2000, sansIntervention: true });
  for (const t of [1799, 3599, 5399]) finRondeAu(p, t);
  assert.deepEqual(s.org.etatJ2.chocs, CHOCS_VIDES, 'aucune lampe tombée, aucun choc');
});

test('J3-40 (3) Horloge interne, source « lampe qui brûle » : un choc de lampe au tic de la chute ; à la 2e chute, l\'horloge sur le carré du disque ; rien sans l\'allèle', () => {
  // le gisement visé (numéro 1 du monde, 0 du lieu) : le disque de rayon 2 autour de (28, 20) ; lampe de rayon 4
  const gx = 28, gy = 20, R = 4;
  const L89 = { ...LAMPE_OCTANTS, lampe: { forme: 'gisement', gisement: 0, rayon: R, duree: 600, cicatrice: 600 } };
  const monter = horloge => {
    const d = blocLampe(horloge), m = d.monde;
    for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) if ((x - gx) ** 2 + (y - gy) ** 2 <= 4) m.gisement[y * m.L + x] = 1;
    configurerObservateur(m, L89, { vigilanceDepart: 40, refLieu: 2000 });
    return d;
  };
  const d = monter(true), m = d.monde, org = d.org, C = () => org.etatJ2.chocs, H = () => org.etatJ2.horloge;
  finRondeAu(m, 1799);
  assert.deepEqual(C(), CHOCS_VIDES, 'l\'annonce n\'est pas un choc');
  // tic 3 599 : la lampe tombe (bruler) : un choc de lampe noté au tic même
  finRondeAu(m, 3599);
  assert.equal(m.evenements.filter(e => e.type === 'intervention' && e.genre === 2).length, 1, 'la lampe qui brûle est tombée');
  assert.deepEqual(C().slice(0, 2), [-1, 3599], 'choc de lampe au tic 3 599');
  assert.deepEqual(C().slice(2), CHOCS_VIDES.slice(2), 'aucun autre type');
  assert.equal(H().type, -1);
  // tic 5 399 : la seconde chute pose l'horloge, zone = le carré du disque (centre du gisement ± rayon)
  finRondeAu(m, 5399);
  assert.deepEqual([H().type, H().t1, H().t2, H().prevu, H().manques], [RP.CHOCS.lampe, 3599, 5399, 7199, 0]);
  assert.deepEqual(zoneH(H()), [gx - R, gy - R, gx + R, gy + R], 'zone : le carré du disque brûlé');
  // sans l'allèle : rien
  const e = monter(false), n = e.monde;
  for (const t of [1799, 3599, 5399]) finRondeAu(n, t);
  assert.equal(n.evenements.filter(x => x.type === 'intervention' && x.genre === 2).length, 2, 'les deux lampes sont tombées');
  assert.deepEqual(e.org.etatJ2.chocs, CHOCS_VIDES, 'sans l\'allèle, aucun choc');
  assert.equal(e.org.etatJ2.horloge.type, -1);
});

test('J3-40 (3) Horloge interne, source « coupe étrangère » : une entaille puis une coupe d\'une rivale notent un choc de coupe au tic du coup ; l\'horloge sur le segment élargi du rayon de coupe ; rien sans l\'allèle', () => {
  // le joueur (1) : une barre y = 15, x de 15 à 25, cœur en (25, 15) ; la rivale (2) : cœur en (5, 12) et une barre y = 12,
  // x de 17 à 19 (le bout du segment de coupe est sur son corps : coup accepté)
  const W = 40, Hm = 30, ix = (x, y) => y * W + x;
  const monter = horloge => {
    const monde = creerMonde({ largeur: W, hauteur: Hm, graine: 1 });
    installerRegles(monde, { structures: false });
    monde.etat.acte = 1;
    const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
    for (let x = 15; x <= 25; x++) naitre(monde, a, ix(x, 15), 1);
    placerCoeur(monde, a, ix(25, 15));
    for (const [x, y] of [[5, 12], [17, 12], [18, 12], [19, 12]]) naitre(monde, b, ix(x, y), 1);
    placerCoeur(monde, b, ix(5, 12));
    if (horloge) a.genome[L_MEMOIRE] = 2;
    return { monde, a };
  };
  const coup = (monde, t) => {
    monde.tic = t; monde.evenements.length = 0;
    monde.executeurs.couper(monde, { type: 'couper', org: 2, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 1 });
    return monde.evenements.filter(e => e.type === 'refus' || e.type === 'entaille' || e.type === 'coupe').map(e => e.type);
  };
  const { monde, a } = monter(true), C = () => a.etatJ2.chocs, H = () => a.etatJ2.horloge;
  // tic 100 : l'arête Est de (18, 15) à Dmax : le coup l'entaille, aucune cellule ôtée ; un choc de coupe quand même
  monde.D[4 * ix(18, 15)] = a.P.Dmax;
  const n0 = a.n;
  assert.deepEqual(coup(monde, 100), ['entaille']);
  assert.equal(a.n, n0, 'entaille : aucune cellule ôtée');
  assert.deepEqual(C().slice(2 * RP.CHOCS.coupe), [-1, 100], 'choc de coupe au tic 100');
  assert.deepEqual(C().slice(0, 2 * RP.CHOCS.coupe), CHOCS_VIDES.slice(2), 'aucun autre type');
  assert.equal(H().type, -1);
  // tic 400 (autre pouls : pas de verrou) : le coup tranche ; l'horloge est posée
  assert.deepEqual(coup(monde, 400), ['coupe']);
  assert.ok(a.n < n0, 'coupe : des cellules ôtées');
  const rc = Math.ceil(a.P.rayonCoupe);
  assert.deepEqual([H().type, H().t1, H().t2, H().prevu, H().manques], [RP.CHOCS.coupe, 100, 400, 700, 0]);
  assert.deepEqual(zoneH(H()), [18 - rc, 12 - rc, 19 + rc, 17 + rc], 'zone : le segment élargi du rayon de coupe de la cible');
  // sans l'allèle : les deux mêmes coups ne notent rien
  const s = monter(false);
  s.monde.D[4 * ix(18, 15)] = s.a.P.Dmax;
  assert.deepEqual(coup(s.monde, 100), ['entaille']); assert.deepEqual(coup(s.monde, 400), ['coupe']);
  assert.deepEqual(s.a.etatJ2.chocs, CHOCS_VIDES, 'sans l\'allèle, aucun choc');
  assert.equal(s.a.etatJ2.horloge.type, -1);
});

test('J3-40 (3) Horloge interne : l\'allèle ôté pendant le gel, l\'horloge s\'efface au tic suivant (plus de gel, horloge à sa valeur de chargement)', () => {
  // contre-épreuve d'E1 (m2) : le Choix « sans l'allèle, l'horloge s'efface » (écart 4 de lot-e1.md)
  const { monde, org } = sceneDisqueNourri({ cellules: 60 }), H = () => org.etatJ2.horloge;
  const neuve = JSON.stringify(RP.horlogeNeuve());
  org.genome[L_MEMOIRE] = 2;
  monde.tic = 100; RP.chocSubi(monde, 1, RP.CHOCS.sel, 2, 2, 6, 6);
  monde.tic = 200; RP.chocSubi(monde, 1, RP.CHOCS.sel, 2, 2, 6, 6);
  for (monde.tic = 200; monde.tic <= 250; monde.tic++) RP.horlogeInterne(monde, 1);
  assert.equal(RP.horlogeGele(monde, org), 1, 'gelé (prevu 300, gel de 240 à 359)');
  assert.deepEqual([...RP.zoneGel(monde, org)], [2, 2, 6, 6]);
  // le génome perd Mémoire 2 (paiement d'une autre carte au locus) : au tic suivant, l'horloge s'efface
  org.genome[L_MEMOIRE] = 0;
  RP.horlogeInterne(monde, 1);
  assert.equal(JSON.stringify(H()), neuve, 'horloge à sa valeur de chargement');
  assert.equal(RP.horlogeGele(monde, org), 0, 'plus de gel');
  const z = RP.zoneGel(monde, org);
  assert.ok(z[0] > z[2], 'zone vide');
  // et rien ne la repose sans l'allèle
  monde.tic = 300; RP.chocSubi(monde, 1, RP.CHOCS.sel, 2, 2, 6, 6);
  for (; monde.tic <= 400; monde.tic++) RP.horlogeInterne(monde, 1);
  assert.equal(JSON.stringify(H()), neuve);
});

test('J3-40 (3) Horloge interne (décision 86 h) : quand l\'allèle est ôté, horloge et chocs s\'effacent tous deux ; un allèle rendu repart de rien', () => {
  // forme d'avant (Choix de l'écart 4 de lot-e1.md, essai précédent) : l'allèle ôté effaçait l'horloge et gardait `chocs`
  const { monde, org } = sceneDisqueNourri({ cellules: 60 }), H = () => org.etatJ2.horloge, C = () => org.etatJ2.chocs;
  const neuve = JSON.stringify(RP.horlogeNeuve());
  const choc = (t, type) => { for (; monde.tic < t; monde.tic++) RP.horlogeInterne(monde, 1); RP.chocSubi(monde, 1, type, 2, 2, 6, 6); };
  // 1. un seul choc noté, aucune horloge : l'allèle ôté, les chocs s'effacent au tic suivant
  org.genome[L_MEMOIRE] = 2;
  choc(100, RP.CHOCS.sel);
  assert.equal(H().type, -1); assert.deepEqual(C().slice(2, 4), [-1, 100]);
  org.genome[L_MEMOIRE] = 0;
  RP.horlogeInterne(monde, 1);
  assert.deepEqual(C(), CHOCS_VIDES, 'sans horloge : les chocs effacés');
  // l'allèle rendu : un choc de sel de plus ne pose pas d'horloge (le choc du tic 100 est oublié)
  org.genome[L_MEMOIRE] = 2;
  choc(200, RP.CHOCS.sel);
  assert.equal(H().type, -1, 'un allèle rendu repart de rien');
  assert.deepEqual(C().slice(2, 4), [-1, 200]);
  // 2. une horloge posée (sel 200 et 300) et un choc de lampe noté : l'allèle ôté efface l'horloge et tous les chocs
  choc(300, RP.CHOCS.sel); choc(320, RP.CHOCS.lampe);
  assert.deepEqual([H().type, H().t1, H().t2, H().prevu], [RP.CHOCS.sel, 200, 300, 400]);
  org.genome[L_MEMOIRE] = 0;
  RP.horlogeInterne(monde, 1);
  assert.equal(JSON.stringify(H()), neuve, 'horloge effacée');
  assert.deepEqual(C(), CHOCS_VIDES, 'chocs effacés');
  // rendu, un choc de lampe puis un de sel : aucune horloge (un seul choc de chaque type depuis)
  org.genome[L_MEMOIRE] = 2;
  choc(400, RP.CHOCS.lampe); choc(420, RP.CHOCS.sel);
  assert.equal(H().type, -1);
  assert.deepEqual(C(), [-1, 400, -1, 420, -1, -1, -1, -1, -1, -1, -1, -1]);
});

// ---------------------------------------------------------------- Autotomie (Reproduction 3 ; lot E1b, décision 86 k)
//
// Partie 3 § 2.2 : « recyclage 0,95 au Rétracter ; kFaim × 2 sur un corps délié ». Places `recyclage` (0,8 sauvage,
// RENDRE.recyclage) et `faimDelie` (× 1 sauvage). La règle lit le jeu de la cellule (appels.js, modeJeu : org.P et
// RENDRE en mode 0, le jeu du corps en mode 1, celui de la cellule pendant une onde) : la fonte de Rétracter
// (rendre.js, fonteRendre), la mort d'une cellule rendue (corps.js, leguer), l'aperçu de Rétracter (apercuRendre) et
// l'autodigestion d'une cellule déliée (tissu.js).
import { veine, grain, passer, poserArete, parType } from './aides-structures.mjs';
import { verserBrule } from '../src/logique/corps.js';
import { releverMorts, enterrer } from '../src/logique/croissance.js';
import { apercuRendre } from '../src/logique/rendre.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { soumettre } from '../src/logique/monde.js';

// le dessin de tests/rendre.test.mjs : un tronc de 40 cellules entre deux gisements, cœur à l'ouest, et une branche morte
// de 8 cellules vers le sud depuis (35, 30), Veine en déclin (VD1) ; `autotomie` : le génome porte Reproduction 3
function dessinRendre(autotomie) {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeurDessin(d, 15, 30);
  veine(d, [[15, 30], [55, 30]], 40, 2);
  const br = veine(d, [[35, 30], [35, 38]], 40, 0.05);
  for (let k = 0; k + 1 < br.length; k++) d.monde.empreinte[poserArete(d, br[k], br[k + 1], 40, 0.05)] = 0;
  const r = passer(d, 3);
  d.V = parType(r, 'declin')[0];
  assert.ok(d.V, 'une Veine en déclin visible');
  d.empreinte = [...d.V.cellules];
  if (autotomie) d.org.genome[L_REPRODUCTION] = 3;
  d.monde.evenements.length = 0;
  return d;
}
const executer = (monde, c) => monde.executeurs[c.type](monde, c);
const DECROIT_R = 1 - 0.1 / RENDRE.tauM;

test('J3-40 (3) Autotomie : la fonte de Rétracter rend 0,95 × (1 − (1 − dt/τM)^n) de la branche (0,8 sans l\'allèle), le reste brûle ; matière à 1e-12', () => {
  const parts = [];
  for (const auto of [false, true]) {
    const d = dessinRendre(auto), m = d.monde, comp = d.org.P.composition[0], cu = d.org.etat.cumul, r = auto ? 0.95 : 0.8;
    const M0 = comp * d.empreinte.length, r0 = cu.recycle[0], p0 = cu.pertes[0], MM = matiere(m, 0);
    executer(m, { type: 'rendre', org: 1, structure: 'VD1' });
    // un tic seul : chaque cellule rendue met r de sa matière libérée au stock, 1 − r brûle
    const avant = d.empreinte.map(i => [m.m[i], m.provision[0][i]]), b0 = m.brule[0];
    m.tic++; m.appels.fonteRendre(m); verserBrule(m);
    let brule = 0;
    d.empreinte.forEach((i, a) => {
      const [mi, pi] = avant[a], dm = mi * 0.1 / RENDRE.tauM;
      assert.ok(Math.abs(m.provision[0][i] - (pi + r * comp * dm)) <= 1e-15, `${auto ? 'Autotomie' : 'sauvage'} : stock de ${i}`);
      brule += (1 - r) * comp * dm;
    });
    assert.ok(Math.abs((m.brule[0] - b0) - brule) <= 1e-14, `${auto ? 'Autotomie' : 'sauvage'} : brûlé ${m.brule[0] - b0}, attendu ${brule}`);
    for (let t = 1; t < 150; t++) { m.tic++; m.appels.fonteRendre(m); verserBrule(m); releverMorts(m); enterrer(m); }
    for (const i of d.empreinte) assert.equal(m.proprio[i], d.org.id, 'vivante à 150 tics');
    const part = (cu.recycle[0] - r0) / M0;
    assert.ok(Math.abs(part - r * (1 - DECROIT_R ** 150)) <= 1e-12, `${auto ? 'Autotomie' : 'sauvage'} : part ${part}, attendu ${r * (1 - DECROIT_R ** 150)}`);
    assert.ok(Math.abs((cu.pertes[0] - p0) / M0 - (1 - r) * (1 - DECROIT_R ** 150)) <= 1e-12, 'pertes');
    assert.ok(Math.abs(matiere(m, 0) - MM) <= 1e-12 * MM, 'matière');
    parts.push(part);
  }
  console.log(`J3-40 (3) Autotomie : part rendue en 150 tics ${parts[0].toFixed(4)} sans l'allèle, ${parts[1].toFixed(4)} avec`);
});

test('J3-40 (3) Autotomie : sous mMort, la cellule rendue meurt avec un recyclage de 0,95 (sa voisine reçoit 0,95 de son tissu et ses stocks)', () => {
  const d = dessinRendre(true), m = d.monde, P = d.org.P, comp = P.composition[0];
  executer(m, { type: 'rendre', org: 1, structure: 'VD1' });
  const bout = d.empreinte.find(i => i === 38 * m.L + 35), voisine = 37 * m.L + 35;
  m.m[bout] = 0.081; m.provision[0][bout] = 0.3;
  const M0 = matiere(m, 0);
  m.tic++; m.appels.fonteRendre(m); verserBrule(m);
  const mb = m.m[bout], pb = m.provision[0][bout], pv = m.provision[0][voisine], b0 = m.brule[0];
  assert.ok(mb <= P.mMort, `sous mMort (${mb})`);
  releverMorts(m); enterrer(m);
  assert.equal(m.proprio[bout], 0, 'morte');
  assert.ok(Math.abs(m.provision[0][voisine] - (pv + pb + 0.95 * comp * mb)) <= 1e-15, 'la voisine reçoit 0,95 du tissu et le stock');
  assert.ok(Math.abs(m.brule[0] - b0 - 0.05 * comp * mb) <= 1e-15, '0,05 du tissu brûle');
  assert.ok(Math.abs(matiere(m, 0) - M0) <= 1e-12 * M0, 'matière');
});

test('J3-40 (3) Autotomie : l\'aperçu de Rétracter annonce 0,95 × (1 − e^−3) de la matière de la branche aval (0,8 sans l\'allèle)', () => {
  const s = [new Float64Array(4), new Float64Array(4)];
  [false, true].forEach((auto, a) => { const d = dessinRendre(auto); assert.equal(apercuRendre(d.monde, 1, 'VD1', s[a]), true); });
  assert.deepEqual([s[1][0], s[1][1], s[1][3]], [s[0][0], s[0][1], s[0][3]], 'cellules, matière et résorption : les mêmes');
  const f = 1 - Math.exp(-3);
  assert.ok(Math.abs(s[0][2] - 0.8 * f * s[0][1]) <= 1e-12, 'sauvage : 0,8');
  assert.ok(Math.abs(s[1][2] - 0.95 * f * s[1][1]) <= 1e-12, `Autotomie : ${s[1][2]}, attendu ${0.95 * f * s[1][1]}`);
});

test('J3-40 (3) Autotomie : une cellule déliée à jeun s\'autodigère deux fois plus vite (kFaim × 2) ; une cellule reliée, comme le sauvage ; matière à 1e-12', () => {
  // état fabriqué : la branche VD1 (8 cellules) marquée déliée (tDelie = 0), à jeun (satisfaction et S à 0) ; une étape
  // de tissu. Après la résorption (la même chez les jumeaux), m' = mi·(1 − a) sans l'allèle et mi·(1 − 2a) avec, a =
  // kFaim·dt : m_B = m_A·(1 − 2a)/(1 − a). Les autres cellules : les mêmes, au bit près.
  const mondes = [false, true].map(auto => {
    const d = dessinRendre(auto), m = d.monde;
    for (const i of d.empreinte) { m.tDelie[i] = 0; m.sat[i] = 0; m.travail.sK[0][i] = 0; }
    d.M0 = matiere(m, 0); d.f0 = d.org.etat.cumul.faim[0]; d.q0 = d.org.etat.cumul.pertesDelie[0];
    m.tic++; m.etapes.find(e => e.nom === 'tissu').fonction(m);
    return d;
  });
  const [A, B] = mondes, a = A.org.P.kFaim * A.monde.dt;
  for (const i of A.empreinte) {
    const att = A.monde.m[i] * (1 - 2 * a) / (1 - a);
    assert.ok(Math.abs(B.monde.m[i] - att) <= 1e-15 * att, `cellule déliée ${i} : ${B.monde.m[i]}, attendu ${att}`);
  }
  for (let i = 0; i < A.monde.N; i++) if (!A.empreinte.includes(i)) assert.equal(B.monde.m[i], A.monde.m[i], `cellule reliée ${i}`);
  const fA = A.org.etat.cumul.faim[0] - A.f0, fB = B.org.etat.cumul.faim[0] - B.f0;
  assert.ok(fA > 0, 'la faim brûle chez le sauvage');
  // la faim de la branche double (les cellules reliées ne changent pas)
  let fBranche = 0; const comp = A.org.P.composition[0];
  for (const i of A.empreinte) fBranche += comp * A.monde.m[i] * a / (1 - a);
  assert.ok(Math.abs((fB - fA) - fBranche) <= 1e-12, `faim en plus ${fB - fA}, attendu ${fBranche}`);
  // les pertes du délié croissent de la faim en plus (elles comptent aussi la résorption, la même chez les jumeaux).
  // Forme d'avant (79f92af, corrigée avec la règle) : « pertes du délié doublées », (qB − q0) = 2 (qA − q0), fausse
  // pour cette raison : la part de la résorption n'est pas doublée.
  assert.ok(Math.abs((B.org.etat.cumul.pertesDelie[0] - B.q0) - (A.org.etat.cumul.pertesDelie[0] - A.q0) - (fB - fA)) <= 1e-12, 'pertes du délié : la faim en plus');
  for (const d of mondes) assert.ok(Math.abs(matiere(d.monde, 0) - d.M0) <= 1e-12 * d.M0, 'matière');
});

test('J3-40 (3, 4, 5) Autotomie, scène de référence : Rétracter au tic 1 500 rend plus au corps qu\'au sauvage, matière à 1e-12 à chaque tic ; même empreinte à 3 000 tics, et l\'instantané pris pendant la fonte redonne la même suite', () => {
  const jouerJusqua = (s, t, f) => { while (s.monde.tic < t) { pas(s); if (f) f(s); } };
  const partie = auto => {
    const s = reference({ graine: 1 });
    if (auto) s.org.genome[L_REPRODUCTION] = 3;
    jouerJusqua(s, 1500);
    const S = [], n = lireStructures(s.monde, s.org, S), coeurs = s.org.etat.coeurs.map(c => c.cellule);
    const cible = S.slice(0, n).find(x => x.type !== 'charniere' && x.nCellules >= 8 && ![...x.cellules].some(i => coeurs.includes(i)));
    assert.ok(cible, 'une structure sans cœur au tic 1 500');
    s.cible = cible.id; s.r0 = s.org.etat.cumul.recycle[0]; s.p0 = s.org.etat.cumul.pertes[0];
    soumettre(s.monde, { type: 'rendre', org: 1, structure: cible.id });
    return s;
  };
  const W = partie(false), A = partie(true), B = partie(true);
  assert.equal(W.cible, A.cible, 'la même structure (le génome ne joue pas avant le Rétracter)');
  const M0 = matiere(A.monde, 0); let pire = 0;
  const suivre = s => { const e = Math.abs(matiere(s.monde, 0) - M0) / M0; if (e > pire) pire = e; };
  jouerJusqua(W, 1540); jouerJusqua(A, 1540, suivre); jouerJusqua(B, 1540);
  let rendues = 0; for (let i = 0; i < A.monde.N; i++) rendues += A.monde.rendue[i];
  assert.ok(rendues > 0, 'pendant la fonte');
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  jouerJusqua(W, 1680); jouerJusqua(A, 1680, suivre);
  // en 180 tics, le recyclé sur les pertes : plus grand avec l'allèle (0,95 / 0,05 contre 0,8 / 0,2 sur la fonte)
  const ratio = s => (s.org.etat.cumul.recycle[0] - s.r0) / (s.org.etat.cumul.pertes[0] - s.p0);
  console.log(`J3-40 (3) Autotomie, référence graine 1 : ${W.cible} rendue au tic 1 500 ; recyclé / pertes en 180 tics ${ratio(W).toFixed(3)} sauvage, ${ratio(A).toFixed(3)} Autotomie`);
  assert.ok(ratio(A) > ratio(W), 'l\'Autotomie rend plus et brûle moins');
  jouerJusqua(A, 3000, suivre); jouerJusqua(B, 3000);
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'même graine, même empreinte à 3 000 tics');
  const C = reference({ graine: 99 });
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'état du tic 1 540');
  const C2 = { monde: C.monde, joueur: creerJoueurPrototype(C.monde, C.monde.organismes[1]) };
  jouerJusqua(C2, 3000);
  assert.equal(empreinteMonde(C2.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
});

// ---------------------------------------------------------------- Quorum (Conduction 3 ; lot E1b, décision 86 k)
//
// Partie 3 § 2.2 : « un corps délié de ≥ 30 cellules reçoit un cœur provisoire sans gisement. À sa fonte, son trésor
// brûle (Pertes) au lieu de passer à l'autre cœur. » Place `quorum` (drapeau). Choix (lot-e1.md, seconde partie) : le
// délai de 180 tics et le droit au cœur provisoire (né délié à 30 cellules, gardé à 15 : composerCorps) restent ; sans
// gisement, le corps doit compter 30 cellules au moins au tic de la naissance ; le drapeau se lit au jeu de la cellule
// du futur cœur (plusGrossesVeines) ; à la fonte, au jeu de la cellule du cœur provisoire qui fond.
import { poserGisement } from '../src/logique/sol.js';
import { coeursProvisoires, plafondCoeur, composerCorps } from '../src/logique/coeur.js';

// la scène de tests/coeurs.test.mjs : deux corps séparés par un mur en x = 15, le corps du cœur (35 cellules, sur un
// gisement) et un corps sans cœur de 30 cellules (sur un gisement si `gisementDelie`) ; acte I (acte 0 : trésors sans
// plafond) ; sans exploratrice
function sceneQuorum({ quorum, gisementDelie = false, acte = 1 }) {
  const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
  installerRegles(monde);
  monde.etat.acte = acte;
  const L = monde.L;
  for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
  if (quorum) org.genome[L_CONDUCTION] = 3;
  poserGisement(monde, { k: 0, x: 6, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  if (gisementDelie) poserGisement(monde, { k: 0, x: 24, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  for (const [x0, x1] of [[3, 9], [20, 25]]) for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L + x;
    naitre(monde, org, i, 1);
    for (let k = 0; k < monde.K; k++) { monde.phi[k][i] = 1; monde.provision[k][i] = org.P.capaciteReserve[k]; }
  }
  placerCoeur(monde, org, 6 * L + 6);
  return { monde, org, L };
}
const jouerMonde = (monde, t, f) => { while (monde.tic < t) { avancer(monde); if (f) f(); } };
const annoncesDe = (monde, type) => monde.evenements.filter(e => e.type === type);

test('J3-40 (3) Quorum : un fragment délié de 30 cellules sans gisement reçoit un cœur provisoire au 180e tic ; sans l\'allèle, jamais ; matière à 1e-12', () => {
  const W = sceneQuorum({ quorum: false }), Q = sceneQuorum({ quorum: true });
  for (const s of [W, Q]) { s.M0 = matiere(s.monde, 0); s.pire = 0; }
  const suivre = s => () => { const e = Math.abs(matiere(s.monde, 0) - s.M0) / s.M0; if (e > s.pire) s.pire = e; };
  for (const s of [W, Q]) jouerMonde(s.monde, 10, suivre(s));
  const delie = Q.org.liste.subarray(0, Q.org.n).filter(i => i % Q.L >= 16);
  assert.equal(delie.length, 30);
  assert.ok(delie.every(i => Q.monde.tDelie[i] === 9), 'délié au tic 9');
  for (const s of [W, Q]) jouerMonde(s.monde, 189, suivre(s));
  assert.equal(Q.org.etat.coeurs.length, 1, 'pas de cœur provisoire avant 180 tics');
  for (const s of [W, Q]) jouerMonde(s.monde, 190, suivre(s));
  assert.equal(Q.org.etat.coeurs.length, 2, 'Quorum : un cœur provisoire au tic 9 + 180, sans gisement');
  const H = Q.org.etat.coeurs[1], pc = H.cellule;
  assert.equal(H.provisoire, 1); assert.ok(pc % Q.L >= 16, 'sur le corps délié');
  assert.equal(Q.monde.gisement[pc], 0);
  assert.deepEqual([0, 1, 2].map(k => plafondCoeur(Q.monde, Q.org, k, 1)), [40, 20, 15]);
  assert.deepEqual(annoncesDe(Q.monde, 'coeurProvisoire').map(e => [e.tic, e.coeur, e.cellule]), [[189, 1, pc]]);
  assert.ok(delie.every(i => Q.monde.tDelie[i] === -1), 'le fragment n\'est plus délié');
  // le sauvage : sans gisement, jamais de cœur provisoire
  for (const s of [W, Q]) jouerMonde(s.monde, 600, suivre(s));
  assert.equal(W.org.etat.coeurs.length, 1, 'sauvage : pas de cœur provisoire sans gisement');
  assert.equal(annoncesDe(W.monde, 'coeurProvisoire').length, 0);
  assert.ok(delie.every(i => W.monde.proprio[i] !== W.org.id || W.monde.tDelie[i] === 9), 'sauvage : toujours délié');
  for (const s of [W, Q]) assert.ok(s.pire <= 1e-12, `écart relatif ${s.pire}`);
});

test('J3-40 (3) Quorum : sans gisement, le fragment doit compter 30 cellules au tic de la naissance (Choix) ; à 20, rien', () => {
  const Q = sceneQuorum({ quorum: true }), m = Q.monde, L = Q.L;
  jouerMonde(m, 100);
  // dix cellules du fragment meurent (colonnes x = 24 et 25) : il garde son droit (15 au moins), pas le quorum
  for (let y = 4; y <= 8; y++) for (const x of [24, 25]) m.m[y * L + x] = Q.org.P.mMort / 2;
  jouerMonde(m, 110);
  const reste = Q.org.liste.subarray(0, Q.org.n).filter(i => i % L >= 16);
  assert.equal(reste.length, 20);
  assert.ok(reste.every(i => m.droitProvisoire[i] === 1), 'le droit est gardé');
  jouerMonde(m, 600);
  assert.equal(Q.org.etat.coeurs.length, 1, 'pas de cœur provisoire sous 30 cellules');
});

test('J3-40 (3) Quorum : à sa fonte, le trésor du cœur provisoire brûle (Pertes) au lieu de passer à l\'autre cœur ; sans l\'allèle, il passe ; matière à 1e-12', () => {
  // (acte 0 : les trésors n'ont pas de plafond ; à l'acte I, le cœur de départ plein, le trésor du provisoire irait au
  // trop-plein chez le sauvage aussi)
  const res = [false, true].map(quorum => {
    const s = sceneQuorum({ quorum, gisementDelie: true, acte: 0 }), m = s.monde, org = s.org, L = s.L;
    jouerMonde(m, 490);
    assert.equal(org.etat.coeurs.length, 2, 'un cœur provisoire (sur le gisement)');
    const P = org.etat.coeurs[1], R = org.etat.coeurs[0], t = P.tresor[0];
    assert.ok(t > 0, `le cœur provisoire a prélevé (${t})`);
    // les deux corps se rejoignent ; puis la fonte seule (étape coeursProvisoires, après composerCorps)
    for (let x = 10; x <= 19; x++) { const i = 6 * L + x; m.mur[i] = 0; if (m.proprio[i] === 0) { naitre(m, org, i, 1); m.phi[0][i] = 1; } }
    composerCorps(m);
    const M0 = matiere(m, 0), cu = org.etat.cumul, avant = [R.tresor[0], cu.pertes[0], m.brule[0], cu.tropPlein[0]];
    coeursProvisoires(m);
    assert.equal(org.etat.coeurs.length, 1, 'le cœur provisoire a fondu');
    assert.ok(Math.abs(matiere(m, 0) - M0) <= 1e-12 * M0, 'matière');
    return { t, d: [R.tresor[0] - avant[0], cu.pertes[0] - avant[1], m.brule[0] - avant[2], cu.tropPlein[0] - avant[3]] };
  });
  const [W, Q] = res;
  // sauvage : le trésor passe au cœur de départ (jusqu'à son plafond, l'excédent au Lobe gras ou au trop-plein)
  assert.equal(W.d[1], 0, 'sauvage : aucune perte');
  assert.ok(Math.abs(W.d[0] - W.t) <= 1e-12, `sauvage : le cœur de départ reçoit le trésor (${W.d[0]} sur ${W.t})`);
  // Quorum : tout le trésor brûle, aux Pertes ; le cœur de départ ne reçoit rien
  assert.equal(Q.d[0], 0, 'Quorum : le cœur de départ ne reçoit rien');
  assert.ok(Math.abs(Q.d[1] - Q.t) <= 1e-12 && Math.abs(Q.d[2] - Q.t) <= 1e-12, `Quorum : ${Q.d[1]} aux Pertes, ${Q.d[2]} brûlés, trésor ${Q.t}`);
  assert.equal(Q.d[3], 0, 'Quorum : rien au trop-plein');
});

test('J3-40 (4, 5) Quorum : matière à 1e-12 à chaque tic ; même empreinte à 3 000 tics, et l\'instantané pris pendant la vie du cœur provisoire redonne la même suite', () => {
  const A = sceneQuorum({ quorum: true }), B = sceneQuorum({ quorum: true });
  const M0 = matiere(A.monde, 0); let pire = 0;
  const suivre = () => { const e = Math.abs(matiere(A.monde, 0) - M0) / M0; if (e > pire) pire = e; };
  jouerMonde(A.monde, 400, suivre); jouerMonde(B.monde, 400);
  assert.equal(A.org.etat.coeurs.length, 2, 'le cœur provisoire du quorum');
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  jouerMonde(A.monde, 3000, suivre); jouerMonde(B.monde, 3000);
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'même empreinte à 3 000 tics');
  const C = sceneQuorum({ quorum: false });
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'état du tic 400');
  jouerMonde(C.monde, 3000);
  assert.equal(empreinteMonde(C.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
});

// ---------------------------------------------------------------- Trésor gonflé (greffe 2 ; lot E1b, décision 86 k)
//
// Partie 3 § 2.4 : « plafond du trésor × 1,5 ; Poussée jusqu'à 60 S » ; contrepartie : « 2 % du trésor brûlés par pouls
// (Pertes) ». Places `plafondTresor` (× 1,5), `poussee` (60 S) et `greffeTresor` (drapeau). Choix (lot-e1.md, seconde
// partie) : le plafond de chaque cœur (provisoire compris) est multiplié, lu au jeu de la cellule du cœur ; la Poussée
// prend au plus `poussee` du jeu de la cellule du cœur qui la paie (décision 182 a du J3 : en cellules, 15 × 60 / 40 = 22) ; « par pouls » : aux tics ≡ 59 (mod 60), comme la
// migration de faim (étape des cœurs), 2 % du trésor de chaque cœur, chaque nutriment, brûlent (monde.brule, cumul.pertes).
import { LIBRE } from '../src/logique/intention.js';

// le petit corps de tests/accus-flux.test.mjs : 25 cellules, cœur au centre, un trésor, une intention ; acte I
function scenePoussee(tresor, gonfle, acte = 1, x = 20) {
  const W = 40, monde = creerMonde({ largeur: W, hauteur: 30, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = acte;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  if (gonfle) a.greffes[0] = 2;
  for (let y = 13; y <= 17; y++) for (let x = 8; x <= 12; x++) naitre(monde, a, y * W + x, 1);
  placerCoeur(monde, a, 15 * W + 10);
  a.etat.coeurs[0].tresor[0] = tresor;
  monde.executeurs.appeler(monde, { type: 'appeler', org: 1, x, y: 15, typeAppel: 'etendue' });
  return { monde, a, n: a.etat.intentions[0].n };
}

test('J3-40 (3) Trésor gonflé : le plafond du trésor × 1,5 (acte I : 22,5 S ; acte II : 180 S et 90 P) ; sans la greffe, celui de l\'acte', () => {
  for (const [acte, sauvage] of [[1, [15, 0, 0]], [2, [120, 60, 0]], [3, [200, 80, 45]]]) {
    const W = scenePoussee(0, false, acte), T = scenePoussee(0, true, acte);
    assert.deepEqual([0, 1, 2].map(k => plafondCoeur(W.monde, W.a, k, 0)), sauvage, `acte ${acte}, sauvage`);
    assert.deepEqual([0, 1, 2].map(k => plafondCoeur(T.monde, T.a, k, 0)), sauvage.map(v => 1.5 * v), `acte ${acte}, Trésor gonflé`);
  }
  // hors d'un lieu (acte 0) : pas de plafond, avec ou sans la greffe
  assert.equal(plafondCoeur(scenePoussee(0, true, 0).monde, scenePoussee(0, true, 0).a, 0, 0), Infinity);
});

// (refondu, décision 182 a du J3, lot T2b-1a : la Poussée se paie cellule par cellule, 0,75 S chacune. Formes d'avant : l'épingle à (20, 15) ; `reste` 60 S pris
// d'avance avec la greffe, 40 sans ; un trésor de 50 parti en entier avec elle)
test('J3-40 (3) Trésor gonflé : la Poussée fait jusqu\'à 22 cellules en 88 tics (15 en 60 sans la greffe) ; un trésor plus petit en paie moins', () => {
  for (const [tresor, gonfle, n, fin] of [[80, false, 15, 60], [80, true, 22, 88], [7.6, true, 10, 88]]) {
    const s = scenePoussee(tresor, gonfle, 1, 38);
    s.a.etat.jetons[1].etat = LIBRE;
    s.monde.executeurs.pousser(s.monde, { type: 'pousser', org: 1, epingle: s.n });
    const p = s.monde.etatJ2.poussees.find(x => x.org === 1);
    assert.deepEqual([p.n, p.fin, p.reste], [n, fin, 0], `${tresor} S, ${gonfle ? 'Trésor gonflé' : 'sauvage'}`);
    assert.equal(s.a.etat.coeurs[0].tresor[0], tresor, 'rien n\'est pris d\'avance');
  }
});

// un tic joué étape par étape (comme avancer), avec une sonde autour de l'étape des cœurs
function ticSonde(monde, avant, apres) {
  const tic = monde.tic;
  for (const e of monde.etapes) {
    if (!(e.periode === 1 || tic % e.periode === e.phase)) continue;
    if (e.nom === 'coeurs') avant();
    e.fonction(monde);
    if (e.nom === 'coeurs') apres();
  }
  monde.tic = tic + 1;
}

test('J3-40 (3) Trésor gonflé : à chaque pouls (tics ≡ 59 mod 60), 2 % du trésor brûlent, aux Pertes ; sans la greffe, rien ; matière à 1e-12', () => {
  const mondes = [false, true].map(gonfle => {
    const s = sceneDisqueNourri({ cellules: 60 });
    if (gonfle) s.org.greffes[0] = 2;
    s.M0 = matiere(s.monde, 0); s.pire = 0; s.brules = 0;
    return s;
  });
  for (let t = 0; t < 1200; t++) for (const [g, s] of mondes.entries()) {
    const H = s.org.etat.coeurs[0], cu = s.org.etat.cumul, m = s.monde;
    let av = null;
    ticSonde(m, () => { av = [H.tresor[0], cu.pertes[0], m.brule[0]]; }, () => {
      const pouls = m.tic % 60 === 59, q = g === 1 && pouls ? 0.02 * av[0] : 0;
      assert.ok(Math.abs(H.tresor[0] - (av[0] - q)) <= 1e-12 * Math.max(1, av[0]), `tic ${m.tic} : trésor ${H.tresor[0]}, attendu ${av[0] - q}`);
      assert.ok(Math.abs(cu.pertes[0] - av[1] - q) <= 1e-12 && Math.abs(m.brule[0] - av[2] - q) <= 1e-12, `tic ${m.tic} : pertes et brûlé`);
      if (q > 0) s.brules++;
    });
    const e = Math.abs(matiere(m, 0) - s.M0) / s.M0; if (e > s.pire) s.pire = e;
  }
  assert.ok(mondes[1].brules >= 15, `des pouls où le trésor brûle (${mondes[1].brules})`);
  for (const s of mondes) assert.ok(s.pire <= 1e-12, `écart relatif ${s.pire}`);
  console.log(`J3-40 (3) Trésor gonflé, disqueNourri 60 cellules à 120 s : trésor ${mondes[0].org.etat.coeurs[0].tresor[0].toFixed(2)} S sauvage, ${mondes[1].org.etat.coeurs[0].tresor[0].toFixed(2)} S avec la greffe`);
});

test('J3-40 (4, 5) Trésor gonflé : matière à 1e-12 à chaque tic ; même empreinte à 3 000 tics, et l\'instantané pris pendant la vie de la greffe redonne la même suite', () => {
  const partie = () => { const s = sceneDisqueNourri({ cellules: 60 }); s.org.greffes[0] = 2; return s; };
  const A = partie(), B = partie(), M0 = matiere(A.monde, 0);
  let pire = 0; const suivre = () => { const e = Math.abs(matiere(A.monde, 0) - M0) / M0; if (e > pire) pire = e; };
  jouerMonde(A.monde, 1000, suivre); jouerMonde(B.monde, 1000);
  assert.ok(A.org.etat.coeurs[0].tresor[0] > 0, 'un trésor');
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  jouerMonde(A.monde, 3000, suivre); jouerMonde(B.monde, 3000);
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'même empreinte à 3 000 tics');
  const C = sceneDisqueNourri({ cellules: 60 });
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'état du tic 1 000, greffe comprise');
  jouerMonde(C.monde, 3000);
  assert.equal(empreinteMonde(C.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
});

// ---------------------------------------------------------------- Arborescence (greffe 1 ; lot E1b, décision 86 k)
//
// Partie 3 § 2.4 : « entretien des veines × 0,85 ; une pointe exclut une voisine qui touche une cellule de son corps à
// plus de 20 cellules d'elle dans le corps » ; contrepartie : « aucune Boucle ne se ferme ». Places `entretienVeine`
// (facteur, déjà écrit dans org.P par appliquerJeu au lot E1) et `greffeArbo` (drapeau). Choix (lot-e1.md, seconde
// partie) : la distance dans le corps est le nombre de pas d'une cellule à l'autre par les cellules de l'organisme (pas
// ouverts, diagonales comprises), cherché jusqu'à 20 ; « son corps » : le champ corps (composerCorps, une fois par
// seconde ; une cellule née depuis en est) ; l'exclusion joue dans les deux règles des pointes (la meilleure note ; le cap
// continu), et la croissance la revoit au tic de la naissance (la note a jusqu'à 3 tics).
import { evaluerPointes } from '../src/logique/pointes.js';
import { exprimerGenome } from '../src/logique/evolution/alleles.js';
import { sceneObstacle } from './aides-structures.mjs';
import { ouverte } from '../src/logique/monde.js';

// un anneau carré de côté s (4s cellules sur son pourtour, coin haut gauche en (10, 10)) moins une cellule j, au milieu du
// côté du haut ; i et k, ses deux voisines sur l'anneau, sont à 4s − 5 pas l'une de l'autre par l'anneau (trois coins se
// coupent en diagonale ; le coin haut gauche non, un mur posé près de i ferme sa diagonale). Murs autour de
// i, sauf j : j est la seule voisine admise de i. `cap` : le cap continu, le cap de i tourné vers j. `sansK` : k non plus.
function anneau(s, arbo, cap = false, sansK = false) {
  const L = 40, monde = creerMonde({ largeur: L, hauteur: 40, graine: 5 });
  installerRegles(monde, { structures: false });
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0, capContinu: cap ? 1 : 0 } });
  if (arbo) org.greffes[0] = 1;
  const x0 = 10, y0 = 10, m = 3, ix = (x, y) => y * L + x, j = ix(x0 + m, y0), i = ix(x0 + m - 1, y0), k = ix(x0 + m + 1, y0);
  for (let x = x0; x <= x0 + s; x++) for (const y of [y0, y0 + s]) if (ix(x, y) !== j && !(sansK && ix(x, y) === k)) naitre(monde, org, ix(x, y), 1);
  for (let y = y0 + 1; y < y0 + s; y++) for (const x of [x0, x0 + s]) naitre(monde, org, ix(x, y), 1);
  for (const y of [y0 - 1, y0 + 1]) for (let x = x0 + m - 2; x <= x0 + m; x++) monde.mur[ix(x, y)] = 1;
  placerCoeur(monde, org, ix(x0, y0 + s));
  composerCorps(monde);
  const E = [0, 1, 2, 3, 4, 5, 6, 7].find(d => monde.voisin[d] === 1);
  if (cap) { monde.capX[i] = 256; monde.capY[i] = 0; }
  return { monde, org, i, j, k, E, n: org.n };
}

test('J3-40 (3) Arborescence : une pointe n\'entre pas dans une voisine qui touche une cellule de son corps à plus de 20 pas (anneau de côté 7 : 23 pas) ; à 19 pas (côté 6), si ; sans la greffe, toujours', () => {
  for (const cap of [false, true]) {
    for (const [s, arbo, attendu] of [[7, false, 1], [7, true, 0], [6, false, 1], [6, true, 1]]) {
      const a = anneau(s, arbo, cap);
      assert.equal(a.n, 4 * s - 1, 'l\'anneau moins j');
      assert.equal(a.monde.corps[a.i], a.monde.corps[a.k], 'i et k dans le même corps');
      assert.equal(distanceCorps(a.monde, a.org.id, a.i, a.k), 4 * s - 5, 'pas de i à k par l\'anneau');
      assert.equal((a.monde.tic - a.monde.ne[a.i]) & 3, 0, 'i note à ce tic');
      evaluerPointes(a.monde);
      const nom = `${cap ? 'cap continu' : 'meilleure note'}, côté ${s}, ${arbo ? 'Arborescence' : 'sauvage'}`;
      assert.equal(a.monde.front[a.i], attendu, `${nom} : pointe`);
      if (attendu === 1) assert.equal(a.monde.bdir[a.i], a.E, `${nom} : vers j`);
    }
  }
});

test('J3-40 (3) Arborescence : entretien des veines × 0,85 dans org.P (appliquerJeu) ; × 0,9775 avec l\'Arythmie', () => {
  const base = creerCorps(creerMondeArbo(), {}).P.entretienVeine[0];
  const m = creerMondeArbo(), org = creerCorps(m, {});
  org.greffes[0] = 1; exprimerGenome(org);
  assert.ok(Math.abs(org.P.entretienVeine[0] - 0.85 * base) <= 1e-15, `${org.P.entretienVeine[0]} contre ${0.85 * base}`);
  const m2 = creerMondeArbo(), o2 = creerCorps(m2, {});
  o2.greffes[0] = 1; o2.genome[L_RYTHME] = 3; exprimerGenome(o2);
  assert.ok(Math.abs(o2.P.entretienVeine[0] - 0.9775 * base) <= 1e-15, `${o2.P.entretienVeine[0]} contre ${0.9775 * base}`);
});
function creerMondeArbo() { const m = creerMonde({ largeur: 20, hauteur: 20, graine: 1 }); installerRegles(m, { structures: false }); return m; }

// la distance de a à b dans le corps de l'organisme `id` (pas ouverts entre ses cellules, sans la cellule `sans`)
function distanceCorps(monde, id, a, b, sans = -1) {
  const D = new Map([[a, 0]]), F = [a];
  for (let h = 0; h < F.length; h++) {
    const c = F[h]; if (c === b) return D.get(c);
    for (let d = 0; d < 8; d++) { const v = c + monde.voisin[d]; if (v === sans || monde.proprio[v] !== id || D.has(v) || !ouverte(monde, c, d)) continue; D.set(v, D.get(c) + 1); F.push(v); }
  }
  return Infinity;
}

test('J3-40 (3, 4, 5) Arborescence, scène avec obstacle (graine 7, 600 s) : aucune naissance ne ferme une boucle de plus de 21 cellules (le sauvage en ferme) ; matière à 1e-12 à chaque tic ; même empreinte à 3 000 tics, et l\'instantané repris redonne la même suite', () => {
  // une naissance ferme une boucle de plus de 21 cellules quand, pour chacune de ses voisines a de l'organisme, une autre
  // voisine b est à plus de 20 pas de a dans le corps sans elle (mesuré juste après l'étape de croissance ; rejoindre un
  // autre corps de l'organisme n'en ferme pas)
  const partie = arbo => { const s = sceneObstacle({ graine: 7 }); if (arbo) { s.org.greffes[0] = 1; exprimerGenome(s.org); } return s; };
  const W = partie(false), A = partie(true), B = partie(true), M0 = matiere(A.monde, 0);
  let pire = 0;
  const fermetures = (s, avant) => {
    const m = s.monde, id = s.org.id; let f = 0;
    for (let j = 0; j < m.N; j++) {
      if (m.proprio[j] !== id || avant[j] === 1) continue;
      const nb = []; for (let d = 0; d < 8; d++) { const k = j + m.voisin[d]; if (m.proprio[k] === id && ouverte(m, j, d)) nb.push(k); }
      // (deux voisines que rien ne relie sans j sont de deux corps : les rejoindre ne ferme pas de boucle)
      const loin = (a, b) => { const x = distanceCorps(m, id, a, b, j); return x > 20 && x !== Infinity; };
      if (nb.length > 1 && nb.every(a => nb.some(b => loin(a, b)))) f++;
    }
    return f;
  };
  const jouer = (s, t, compter) => {
    const m = s.monde, avant = new Uint8Array(m.N); let f = 0;
    while (m.tic < t) {
      s.joueur.tic(); const tic = m.tic;
      if (compter) for (let i = 0; i < m.N; i++) avant[i] = m.proprio[i] === s.org.id ? 1 : 0;
      for (const e of m.etapes) {
        if (!(e.periode === 1 || tic % e.periode === e.phase)) continue;
        e.fonction(m);
        if (compter && e.nom === 'croissance') f += fermetures(s, avant);
      }
      m.tic = tic + 1;
      if (s === A) { const e = Math.abs(matiere(m, 0) - M0) / M0; if (e > pire) pire = e; }
    }
    return f;
  };
  let fW = jouer(W, 1500, true), fA = jouer(A, 1500, true); jouer(B, 1500, false);
  const texte = JSON.stringify(instantane(A.monde)), avant = empreinteMonde(A.monde);
  fA += jouer(A, 3000, true); jouer(B, 3000, false);
  assert.equal(empreinteMonde(A.monde), empreinteMonde(B.monde), 'même empreinte à 3 000 tics');
  const C = sceneObstacle({ graine: 99 });
  restaurer(C.monde, JSON.parse(texte));
  assert.equal(empreinteMonde(C.monde), avant, 'l\'instantané redonne l\'état du tic 1 500');
  const C2 = { monde: C.monde, org: C.monde.organismes[1], joueur: creerJoueurPrototype(C.monde, C.monde.organismes[1]) };
  jouer(C2, 3000, false);
  assert.equal(empreinteMonde(C2.monde), empreinteMonde(A.monde), 'même suite après l\'instantané');
  fW += jouer(W, 6000, true); fA += jouer(A, 6000, true);
  console.log(`J3-40 (3) Arborescence, obstacle graine 7, 600 s : ${fW} naissance(s) ferment une boucle de plus de 21 cellules sans la greffe, ${fA} avec`);
  assert.ok(fW > 0, 'le sauvage ferme des boucles');
  assert.equal(fA, 0, 'aucune boucle de plus de 21 cellules ne se ferme avec l\'Arborescence');
  assert.ok(pire <= 1e-12, `écart relatif ${pire}`);
});

// la borne de 20 pas, au pas près : un U dont le bras gauche part de la pointe i = (x, y0) et descend de h, le fond va à
// x + 2, le bras droit remonte jusqu'à y0 (« plein » : k = (x + 2, y0), à 2h pas de i) ou jusqu'à y0 + 1 (« court » : k =
// (x + 2, y0 + 1), à 2h − 1 pas, touché par j en diagonale) ; j = (x + 1, y0), libre, touche i et k.
import { arboExclue, ARBO_PAS } from '../src/logique/pointes.js';
function enU(h, court) {
  const L = 40, monde = creerMonde({ largeur: L, hauteur: 40, graine: 5 });
  installerRegles(monde, { structures: false });
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } }), x = 10, y0 = 5, ix = (a, b) => b * L + a;
  for (let y = y0; y <= y0 + h; y++) naitre(monde, org, ix(x, y), 1);
  naitre(monde, org, ix(x + 1, y0 + h), 1);
  for (let y = y0 + h; y >= (court ? y0 + 1 : y0); y--) naitre(monde, org, ix(x + 2, y), 1);
  placerCoeur(monde, org, ix(x, y0 + h)); composerCorps(monde);
  return { monde, org, i: ix(x, y0), j: ix(x + 1, y0), k: court ? ix(x + 2, y0 + 1) : ix(x + 2, y0) };
}

test('J3-40 (3) Arborescence : la borne au pas près — une cellule touchée à 20 pas n\'exclut pas la voisine, à 21 pas elle l\'exclut (arboExclue)', () => {
  assert.equal(ARBO_PAS, 20);
  for (const [h, court, pasAttendus, exclue] of [[10, false, 20, 0], [11, true, 21, 1], [10, true, 19, 0], [11, false, 22, 1]]) {
    const u = enU(h, court);
    assert.equal(distanceCorps(u.monde, u.org.id, u.i, u.k), pasAttendus, `U de ${h}${court ? ', court' : ''} : pas de i à k`);
    assert.equal(arboExclue(u.monde, u.org.id, u.i, u.j), exclue, `U de ${h}${court ? ', court' : ''} (${pasAttendus} pas)`);
  }
});

// la revue au tic de la naissance (croissance.js, phase 1) : la note a jusqu'à 3 tics, et une cellule du corps peut naître
// entre la note et la naissance. L'anneau de côté 7 sans j ni k : i note j (rien de loin ne touche j) ; puis k naît (à 23
// pas de i par l'anneau) ; quand le chantier de i est plein, la croissance revoit l'exclusion : j ne naît pas, la pointe
// s'éteint. Sans la greffe, j naît.
import { bourgeonner } from '../src/logique/croissance.js';
test('J3-40 (3) Arborescence : une cellule du corps née entre la note et la naissance (à 23 pas) exclut la voisine au tic de la naissance ; sans la greffe, elle naît', () => {
  for (const arbo of [false, true]) {
    const a = anneau(7, arbo, false, true), m = a.monde;
    assert.equal((m.tic - m.ne[a.i]) & 3, 0, 'i note à ce tic');
    evaluerPointes(m);
    assert.equal(m.front[a.i], 1, 'sans k, i est une pointe');
    assert.equal(m.bdir[a.i], a.E, 'vers j');
    naitre(m, a.org, a.k, 1);
    for (let n = 0; n < m.K; n++) m.chantier[n][a.i] = 1e3;
    bourgeonner(m);
    const nom = arbo ? 'Arborescence' : 'sauvage';
    assert.equal(m.proprio[a.j] === a.org.id ? 1 : 0, arbo ? 0 : 1, `${nom} : j née`);
    if (arbo) assert.equal(m.front[a.i], 0, 'la pointe s\'éteint');
  }
});
