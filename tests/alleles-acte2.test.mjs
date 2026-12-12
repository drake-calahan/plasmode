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
  const m = sceneDisqueNourri({ cellules: 60 }), org = m.organismes[1];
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
  const m = sceneDisqueNourri({ cellules: 60 }), org = m.organismes[1];
  const s = instantane(m);
  const vieux = Array.from(SAUVAGE).slice(0, 16); vieux[0] = 0.75;   // Maillée, écrite par une sauvegarde du J2
  s.organismes[0].etatJ2.parametresExprimes = [vieux];
  restaurer(m, s);
  const L = org.etatJ2.parametresExprimes;
  assert.equal(L.length, 1); assert.equal(L[0].length, PC_TAILLE);
  assert.equal(L[0][0], 0.75);
  for (let c = 16; c < PC_TAILLE; c++) assert.equal(L[0][c], SAUVAGE[c], `place ${c}`);
});
