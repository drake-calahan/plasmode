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
  const H = s => s.org.etatJ2.evolution.horloge;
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
    jouer(1);
  }
  assert.ok(pointesB > 0, 'le jumeau a des pointes');
  assert.equal(Z.monde.tic, 3060);
  // le tic 3 060 (prevu + 60), sans choc : un manque, prevu avance d'une période ; le gel de 120 tics (2 940 à 3 059) est fini
  assert.equal(H(A).manques, 0, 'pas de manque avant le tic prevu + 60');
  jouer(1);
  assert.deepEqual([H(A).manques, H(A).prevu], [1, 3600]);
  assert.equal(RP.horlogeGele(Z.monde, Z.org), 0, 'gel fini après 120 tics');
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
  const { monde, org } = sceneDisqueNourri({ cellules: 60 }), H = () => org.etatJ2.evolution.horloge;
  const e0 = empreinteMonde(monde);
  // sans Horloge interne : le choc n'est pas compté, l'état reste à sa valeur de chargement
  monde.tic = 100; RP.chocSubi(monde, 1, RP.CHOCS.coupe, 1, 1, 5, 5);
  monde.tic = 200; RP.chocSubi(monde, 1, RP.CHOCS.coupe, 1, 1, 5, 5);
  assert.equal(H().type, -1); assert.ok(org.etatJ2.evolution.chocs.every(v => v === -1));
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
  assert.deepEqual(org.etatJ2.evolution.chocs, [500, 560, -1, -1, -1, -1, -1, -1, -1, -1, 200, 430]);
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
